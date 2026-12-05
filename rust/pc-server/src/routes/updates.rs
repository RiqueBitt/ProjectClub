//! Registro de atualizações (`/api/updates`, updatesController.js), igual ao
//! Node: todo mundo logado lê as 100 últimas; a staff publica, edita (só os
//! campos enviados) e apaga, avisando o app (`update:new|edit|delete`).

use axum::body::Bytes;
use axum::extract::{Path, State};
use axum::http::StatusCode;
use axum::http::request::Parts;
use axum::response::Response;
use serde_json::{Map, Value, json};

use crate::AppState;
use crate::db::{self, Db};
use crate::node::{self, Emit};
use crate::params;
use crate::prisma_json::{find_many, find_one};
use crate::routes::ctx::{err, finish, js_slice, js_trim, prelude_or_return, uid};
use crate::routes::users::reply;

const AUTHOR: &str = "id, displayName, avatarUrl, avatarDecoration, profileColor";

fn is_staff(c: &crate::routes::ctx::Ctx) -> bool {
    c.user.as_ref().is_some_and(|u| u.is_staff())
}

/// `include: { createdBy: { select: AUTHOR_FIELDS } }`
async fn with_authors(db: &Db, rows: Vec<Map<String, Value>>) -> db::DbResult<Vec<Value>> {
    let mut ids: Vec<String> = rows
        .iter()
        .filter_map(|r| {
            r.get("createdById")
                .and_then(Value::as_str)
                .map(str::to_string)
        })
        .collect();
    ids.sort();
    ids.dedup();
    let mut authors = std::collections::HashMap::new();
    if !ids.is_empty() {
        let marks = vec!["?"; ids.len()].join(", ");
        let p: Vec<db::Value> = ids.iter().map(|s| s.as_str().into()).collect();
        for a in find_many(db, "User", &format!("WHERE id IN ({marks})"), p).await? {
            let id = a
                .get("id")
                .and_then(Value::as_str)
                .unwrap_or_default()
                .to_string();
            let m: Map<String, Value> = AUTHOR
                .split(", ")
                .map(|k| (k.to_string(), a.get(k).cloned().unwrap_or(Value::Null)))
                .collect();
            authors.insert(id, Value::Object(m));
        }
    }
    Ok(rows
        .into_iter()
        .map(|mut r| {
            let a = r
                .get("createdById")
                .and_then(Value::as_str)
                .and_then(|id| authors.get(id).cloned())
                .unwrap_or(Value::Null);
            r.insert("createdBy".into(), a);
            Value::Object(r)
        })
        .collect())
}

async fn one(db: &Db, id: &str) -> anyhow::Result<Value> {
    let row = find_one(db, "UpdateLogEntry", "WHERE id = ?", params![id])
        .await?
        .ok_or_else(|| anyhow::anyhow!("atualização sumiu (P2025)"))?;
    Ok(with_authors(db, vec![row]).await?.remove(0))
}

/// `x?.trim()` de um campo do corpo: `Ok(None)` se nulo/ausente, `Err` se
/// não é texto (no Node dá TypeError → 500).
fn opt_text(body: &Value, key: &str) -> anyhow::Result<Option<String>> {
    match body.get(key) {
        None | Some(Value::Null) => Ok(None),
        Some(Value::String(s)) => Ok(Some(js_trim(s).to_string())),
        Some(_) => anyhow::bail!("{key}.trim is not a function"),
    }
}

/// `GET /api/updates`
pub async fn list(State(state): State<AppState>, parts: Parts, b: Bytes) -> Response {
    let c = prelude_or_return!(state, parts, b, true, None);
    let out = async {
        let rows = find_many(
            &c.db,
            "UpdateLogEntry",
            "ORDER BY createdAt DESC LIMIT 100",
            vec![],
        )
        .await?;
        let updates = with_authors(&c.db, rows).await?;
        Ok(reply(&c, json!({ "updates": updates })))
    }
    .await;
    finish(out, c.counted)
}

/// `POST /api/updates { title, description, version? }` (staff)
pub async fn create(State(state): State<AppState>, parts: Parts, b: Bytes) -> Response {
    let c = prelude_or_return!(state, parts, b, true, None);
    let out = async {
        if !is_staff(&c) {
            return Ok(err(StatusCode::FORBIDDEN, "Só a staff pode publicar atualizações."));
        }
        let Some(title) = opt_text(&c.body, "title")?.filter(|t| !t.is_empty()) else {
            return Ok(err(StatusCode::BAD_REQUEST, "Escreva um título."));
        };
        let Some(desc) = opt_text(&c.body, "description")?.filter(|t| !t.is_empty()) else {
            return Ok(err(StatusCode::BAD_REQUEST, "Escreva uma descrição."));
        };
        let version = opt_text(&c.body, "version")?.map(|v| js_slice(&v, 30)).filter(|v| !v.is_empty());
        let id = db::new_id();
        let now = db::now();
        db::exec(
            &c.db,
            "INSERT INTO UpdateLogEntry (id, title, description, version, createdById, createdAt, updatedAt) VALUES (?, ?, ?, ?, ?, ?, ?)",
            params![id.as_str(), js_slice(&title, 150), js_slice(&desc, 5000), version, uid(&c), now, now],
        )
        .await?;
        let entry = one(&c.db, &id).await?;
        node::realtime(&state, vec![Emit::to(&["community"], "update:new", entry.clone())], None);
        let mut r = reply(&c, json!({ "update": entry }));
        *r.status_mut() = StatusCode::CREATED;
        Ok(r)
    }
    .await;
    finish(out, c.counted)
}

/// `PATCH /api/updates/{id}`: só o que veio no corpo muda.
pub async fn update(
    State(state): State<AppState>,
    Path(id): Path<String>,
    parts: Parts,
    b: Bytes,
) -> Response {
    let c = prelude_or_return!(state, parts, b, true, None);
    let out = async {
        if !is_staff(&c) {
            return Ok(err(
                StatusCode::FORBIDDEN,
                "Só a staff pode editar atualizações.",
            ));
        }
        let mut sets: Vec<&str> = Vec::new();
        let mut p: Vec<db::Value> = Vec::new();
        if c.body.get("title").is_some() {
            match opt_text(&c.body, "title")? {
                Some(t) if !t.is_empty() => {
                    sets.push("title = ?");
                    p.push(js_slice(&t, 150).into());
                }
                Some(_) => return Ok(err(StatusCode::BAD_REQUEST, "Escreva um título.")),
                None => anyhow::bail!("title.trim is not a function"),
            }
        }
        if c.body.get("description").is_some() {
            match opt_text(&c.body, "description")? {
                Some(t) if !t.is_empty() => {
                    sets.push("description = ?");
                    p.push(js_slice(&t, 5000).into());
                }
                Some(_) => return Ok(err(StatusCode::BAD_REQUEST, "Escreva uma descrição.")),
                None => anyhow::bail!("description.trim is not a function"),
            }
        }
        if c.body.get("version").is_some() {
            let v = opt_text(&c.body, "version")?
                .map(|v| js_slice(&v, 30))
                .filter(|v| !v.is_empty());
            sets.push("version = ?");
            p.push(v.into());
        }
        sets.push("updatedAt = ?");
        p.push(db::now().into());
        p.push(id.as_str().into());
        let n = db::exec(
            &c.db,
            &format!("UPDATE UpdateLogEntry SET {} WHERE id = ?", sets.join(", ")),
            p,
        )
        .await?;
        if n == 0 {
            anyhow::bail!("atualização não existe (P2025)");
        }
        let entry = one(&c.db, &id).await?;
        node::realtime(
            &state,
            vec![Emit::to(&["community"], "update:edit", entry.clone())],
            None,
        );
        Ok(reply(&c, json!({ "update": entry })))
    }
    .await;
    finish(out, c.counted)
}

/// `DELETE /api/updates/{id}`
pub async fn remove(
    State(state): State<AppState>,
    Path(id): Path<String>,
    parts: Parts,
    b: Bytes,
) -> Response {
    let c = prelude_or_return!(state, parts, b, true, None);
    let out = async {
        if !is_staff(&c) {
            return Ok(err(
                StatusCode::FORBIDDEN,
                "Só a staff pode excluir atualizações.",
            ));
        }
        let n = db::exec(
            &c.db,
            "DELETE FROM UpdateLogEntry WHERE id = ?",
            params![id.as_str()],
        )
        .await?;
        if n == 0 {
            anyhow::bail!("atualização não existe (P2025)");
        }
        node::realtime(
            &state,
            vec![Emit::to(
                &["community"],
                "update:delete",
                json!({ "id": id }),
            )],
            None,
        );
        Ok(reply(&c, json!({ "deleted": true })))
    }
    .await;
    finish(out, c.counted)
}
