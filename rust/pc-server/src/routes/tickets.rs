//! Suporte por tickets (`/api/tickets`, ticketsController.js), igual ao Node:
//! a pessoa abre e conversa nos dela; a staff vê todos, assume e fecha.

use axum::body::Bytes;
use axum::extract::{Path, State};
use axum::http::StatusCode;
use axum::http::request::Parts;
use axum::response::Response;
use serde_json::{Map, Value, json};
use std::collections::HashMap;

use crate::AppState;
use crate::db::{self, Db};
use crate::node::{self, Emit};
use crate::params;
use crate::prisma_json::{find_many, find_one};
use crate::routes::ctx::{
    err, finish, js_slice, js_to_string, js_trim, prelude_or_return, require_platform_admin, uid,
};
use crate::routes::users::{query_one, reply};

const AUTHOR: [&str; 6] = [
    "id",
    "displayName",
    "avatarUrl",
    "avatarDecoration",
    "profileColor",
    "platformRole",
];

fn is_staff(c: &crate::routes::ctx::Ctx) -> bool {
    c.user.as_ref().is_some_and(|u| u.is_staff())
}

async fn authors(db: &Db, ids: &[String]) -> db::DbResult<HashMap<String, Value>> {
    let mut out = HashMap::new();
    let mut ids: Vec<&String> = ids.iter().collect();
    ids.sort();
    ids.dedup();
    if ids.is_empty() {
        return Ok(out);
    }
    let marks = vec!["?"; ids.len()].join(", ");
    let p: Vec<db::Value> = ids.iter().map(|s| s.as_str().into()).collect();
    for r in find_many(db, "User", &format!("WHERE id IN ({marks})"), p).await? {
        let id = r
            .get("id")
            .and_then(Value::as_str)
            .unwrap_or_default()
            .to_string();
        let m: Map<String, Value> = AUTHOR
            .iter()
            .map(|k| (k.to_string(), r.get(*k).cloned().unwrap_or(Value::Null)))
            .collect();
        out.insert(id, Value::Object(m));
    }
    Ok(out)
}

fn sid(r: &Map<String, Value>, k: &str) -> Option<String> {
    r.get(k).and_then(Value::as_str).map(str::to_string)
}

/// Linha do ticket + `author` (+ `claimedBy` se pedido).
async fn shape(
    db: &Db,
    rows: Vec<Map<String, Value>>,
    claimed: bool,
) -> db::DbResult<Vec<Map<String, Value>>> {
    let ids: Vec<String> = rows
        .iter()
        .flat_map(|r| [sid(r, "authorId"), sid(r, "claimedById")])
        .flatten()
        .collect();
    let by = authors(db, &ids).await?;
    let get = |id: Option<String>| id.and_then(|i| by.get(&i).cloned()).unwrap_or(Value::Null);
    Ok(rows
        .into_iter()
        .map(|mut r| {
            r.insert("author".into(), get(sid(&r, "authorId")));
            if claimed {
                r.insert("claimedBy".into(), get(sid(&r, "claimedById")));
            }
            r
        })
        .collect())
}

/// Mensagens com `author`.
async fn messages(db: &Db, where_sql: &str, p: Vec<db::Value>) -> db::DbResult<Vec<Value>> {
    let rows = find_many(db, "TicketMessage", where_sql, p).await?;
    let ids: Vec<String> = rows.iter().filter_map(|r| sid(r, "authorId")).collect();
    let by = authors(db, &ids).await?;
    Ok(rows
        .into_iter()
        .map(|mut r| {
            let a = sid(&r, "authorId")
                .and_then(|i| by.get(&i).cloned())
                .unwrap_or(Value::Null);
            r.insert("author".into(), a);
            Value::Object(r)
        })
        .collect())
}

/// Lista (minha ou da staff): prévia da última mensagem + total.
async fn listing(db: &Db, where_sql: &str, p: Vec<db::Value>) -> db::DbResult<Vec<Value>> {
    let rows = find_many(
        db,
        "Ticket",
        &format!("{where_sql} ORDER BY updatedAt DESC"),
        p,
    )
    .await?;
    let mut out = Vec::new();
    for mut t in shape(db, rows, true).await? {
        let id = sid(&t, "id").unwrap_or_default();
        let last = db::first(
            db,
            "SELECT content, createdAt, authorId FROM TicketMessage WHERE ticketId = ? ORDER BY createdAt DESC, id ASC LIMIT 1",
            params![id.as_str()],
        )
        .await?;
        let preview: Vec<Value> = match last {
            Some(r) => vec![json!({
                "content": db::get::<String>(&r, "content")?,
                "createdAt": db::iso(db::get(&r, "createdAt")?),
                "authorId": db::get::<String>(&r, "authorId")?,
            })],
            None => vec![],
        };
        let n = db::scalar::<i64>(
            db,
            "SELECT COUNT(*) FROM TicketMessage WHERE ticketId = ?",
            params![id.as_str()],
        )
        .await?
        .unwrap_or(0);
        t.insert("messages".into(), Value::Array(preview));
        t.insert("_count".into(), json!({ "messages": n }));
        out.push(Value::Object(t));
    }
    Ok(out)
}

/// `x?.trim()`: `Ok(None)` se nulo/ausente; `Err` se não é texto (500 no Node).
fn text(body: &Value, key: &str) -> anyhow::Result<Option<String>> {
    match body.get(key) {
        None | Some(Value::Null) => Ok(None),
        Some(Value::String(s)) => Ok(Some(js_trim(s).to_string()).filter(|s| !s.is_empty())),
        Some(_) => anyhow::bail!("{key}.trim is not a function"),
    }
}

fn created(c: &crate::routes::ctx::Ctx, v: Value) -> Response {
    let mut r = reply(c, v);
    *r.status_mut() = StatusCode::CREATED;
    r
}

/// `GET /api/tickets/mine`
pub async fn mine(State(state): State<AppState>, parts: Parts, b: Bytes) -> Response {
    let c = prelude_or_return!(state, parts, b, true, None);
    let out = async {
        let tickets = listing(&c.db, "WHERE authorId = ?", params![uid(&c)]).await?;
        Ok(reply(&c, json!({ "tickets": tickets })))
    }
    .await;
    finish(out, c.counted)
}

/// `GET /api/tickets/admin/all?status=` (admin)
pub async fn admin_all(State(state): State<AppState>, parts: Parts, b: Bytes) -> Response {
    let status = query_one(parts.uri.query(), "status");
    let c = prelude_or_return!(state, parts, b, true, None);
    let out = async {
        if let Some(r) = require_platform_admin(&c.db, uid(&c)).await? {
            return Ok(r);
        }
        let tickets = match status.filter(|s| !(s.is_null() || s.as_str() == Some(""))) {
            Some(Value::String(s)) => {
                listing(&c.db, "WHERE status = ?", params![s.as_str()]).await?
            }
            Some(other) => anyhow::bail!("status inválido: {}", js_to_string(&other)),
            None => listing(&c.db, "", vec![]).await?,
        };
        Ok(reply(&c, json!({ "tickets": tickets })))
    }
    .await;
    finish(out, c.counted)
}

/// `POST /api/tickets { subject, content }`
pub async fn create(State(state): State<AppState>, parts: Parts, b: Bytes) -> Response {
    let c = prelude_or_return!(state, parts, b, true, None);
    let out = async {
        let Some(subject) = text(&c.body, "subject")? else {
            return Ok(err(StatusCode::BAD_REQUEST, "Escreva um assunto."));
        };
        let Some(content) = text(&c.body, "content")? else {
            return Ok(err(StatusCode::BAD_REQUEST, "Escreva sua mensagem."));
        };
        let me = uid(&c);
        let (id, mid, now) = (db::new_id(), db::new_id(), db::now());
        db::transaction(
            &c.db,
            vec![
                (
                    "INSERT INTO Ticket (id, authorId, subject, status, createdAt, updatedAt) VALUES (?, ?, ?, 'OPEN', ?, ?)",
                    params![id.as_str(), me, js_slice(&subject, 120), now, now],
                ),
                (
                    "INSERT INTO TicketMessage (id, ticketId, authorId, content, createdAt) VALUES (?, ?, ?, ?, ?)",
                    params![mid.as_str(), id.as_str(), me, js_slice(&content, 2000), now],
                ),
            ],
        )
        .await?;
        let row = find_one(&c.db, "Ticket", "WHERE id = ?", params![id.as_str()]).await?.unwrap_or_default();
        let mut t = shape(&c.db, vec![row], false).await?.remove(0);
        t.insert("messages".into(), Value::Array(messages(&c.db, "WHERE ticketId = ?", params![id.as_str()]).await?));
        node::realtime(&state, vec![Emit::to(&["staff"], "ticket:new", json!({ "id": id }))], None);
        Ok(created(&c, json!({ "ticket": t })))
    }
    .await;
    finish(out, c.counted)
}

/// `GET /api/tickets/{id}`: dono ou staff.
pub async fn get_one(
    State(state): State<AppState>,
    Path(id): Path<String>,
    parts: Parts,
    b: Bytes,
) -> Response {
    let c = prelude_or_return!(state, parts, b, true, None);
    let out = async {
        let Some(row) = find_one(&c.db, "Ticket", "WHERE id = ?", params![id.as_str()]).await?
        else {
            return Ok(err(StatusCode::NOT_FOUND, "Ticket não encontrado."));
        };
        if sid(&row, "authorId").as_deref() != Some(uid(&c)) && !is_staff(&c) {
            return Ok(err(StatusCode::FORBIDDEN, "Sem permissão."));
        }
        let mut t = shape(&c.db, vec![row], true).await?.remove(0);
        let msgs = messages(
            &c.db,
            "WHERE ticketId = ? ORDER BY createdAt ASC, id ASC",
            params![id.as_str()],
        )
        .await?;
        t.insert("messages".into(), Value::Array(msgs));
        Ok(reply(&c, json!({ "ticket": t })))
    }
    .await;
    finish(out, c.counted)
}

/// `POST /api/tickets/{id}/messages { content }`
pub async fn add_message(
    State(state): State<AppState>,
    Path(id): Path<String>,
    parts: Parts,
    b: Bytes,
) -> Response {
    let c = prelude_or_return!(state, parts, b, true, None);
    let out = async {
        let Some(content) = text(&c.body, "content")? else {
            return Ok(err(StatusCode::BAD_REQUEST, "Escreva uma mensagem."));
        };
        let Some(t) = find_one(&c.db, "Ticket", "WHERE id = ?", params![id.as_str()]).await? else {
            return Ok(err(StatusCode::NOT_FOUND, "Ticket não encontrado."));
        };
        let author = sid(&t, "authorId").unwrap_or_default();
        if author != uid(&c) && !is_staff(&c) {
            return Ok(err(StatusCode::FORBIDDEN, "Sem permissão."));
        }
        if t.get("status").and_then(Value::as_str) == Some("CLOSED") {
            return Ok(err(StatusCode::BAD_REQUEST, "Este ticket já foi fechado."));
        }
        let mid = db::new_id();
        db::exec(
            &c.db,
            "INSERT INTO TicketMessage (id, ticketId, authorId, content, createdAt) VALUES (?, ?, ?, ?, ?)",
            params![mid.as_str(), id.as_str(), uid(&c), js_slice(&content, 2000), db::now()],
        )
        .await?;
        db::exec(&c.db, "UPDATE Ticket SET updatedAt = ? WHERE id = ?", params![db::now(), id.as_str()]).await?;
        let message = messages(&c.db, "WHERE id = ?", params![mid.as_str()]).await?.remove(0);
        let upd = json!({ "ticketId": id });
        let room = format!("ticket:{id}");
        let author_room = format!("user:{author}");
        let mut emits = vec![
            Emit::to(&[room.as_str()], "ticket:message", json!({ "ticketId": id, "message": message })),
            Emit::to(&[author_room.as_str()], "ticket:update", upd.clone()),
        ];
        if let Some(cl) = sid(&t, "claimedById") {
            let r = format!("user:{cl}");
            emits.push(Emit::to(&[r.as_str()], "ticket:update", upd.clone()));
        }
        emits.push(Emit::to(&["staff"], "ticket:update", upd));
        node::realtime(&state, emits, None);
        Ok(created(&c, json!({ "message": message })))
    }
    .await;
    finish(out, c.counted)
}

/// `POST /api/tickets/{id}/claim` (admin)
pub async fn claim(
    State(state): State<AppState>,
    Path(id): Path<String>,
    parts: Parts,
    b: Bytes,
) -> Response {
    let c = prelude_or_return!(state, parts, b, true, None);
    let out = async {
        if let Some(r) = require_platform_admin(&c.db, uid(&c)).await? {
            return Ok(r);
        }
        let n = db::exec(
            &c.db,
            "UPDATE Ticket SET claimedById = ?, updatedAt = ? WHERE id = ?",
            params![uid(&c), db::now(), id.as_str()],
        )
        .await?;
        if n == 0 {
            anyhow::bail!("ticket não existe (P2025)");
        }
        let row = find_one(&c.db, "Ticket", "WHERE id = ?", params![id.as_str()])
            .await?
            .unwrap_or_default();
        let t = shape(&c.db, vec![row], true).await?.remove(0);
        node::realtime(
            &state,
            vec![Emit::to(
                &["staff"],
                "ticket:update",
                json!({ "ticketId": id }),
            )],
            None,
        );
        Ok(reply(&c, json!({ "ticket": t })))
    }
    .await;
    finish(out, c.counted)
}

/// `POST /api/tickets/{id}/close` (admin)
pub async fn close(
    State(state): State<AppState>,
    Path(id): Path<String>,
    parts: Parts,
    b: Bytes,
) -> Response {
    let c = prelude_or_return!(state, parts, b, true, None);
    let out = async {
        if let Some(r) = require_platform_admin(&c.db, uid(&c)).await? {
            return Ok(r);
        }
        let now = db::now();
        let n = db::exec(
            &c.db,
            "UPDATE Ticket SET status = 'CLOSED', closedAt = ?, updatedAt = ? WHERE id = ?",
            params![now, now, id.as_str()],
        )
        .await?;
        if n == 0 {
            anyhow::bail!("ticket não existe (P2025)");
        }
        let row = find_one(&c.db, "Ticket", "WHERE id = ?", params![id.as_str()])
            .await?
            .unwrap_or_default();
        let t = shape(&c.db, vec![row], false).await?.remove(0);
        let author_room = format!("user:{}", sid(&t, "authorId").unwrap_or_default());
        node::realtime(
            &state,
            vec![
                Emit::to(
                    &[author_room.as_str()],
                    "ticket:update",
                    json!({ "ticketId": id }),
                ),
                Emit::to(&["staff"], "ticket:update", json!({ "ticketId": id })),
            ],
            None,
        );
        Ok(reply(&c, json!({ "ticket": t })))
    }
    .await;
    finish(out, c.counted)
}
