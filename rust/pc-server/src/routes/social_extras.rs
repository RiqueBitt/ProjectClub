//! Mais rotas pequenas do perfil e da conta, iguais ao Node:
//!
//! - `/api/notices` (noticesController): avisos salvos (Central de avisos).
//! - `/api/rankings` (rankingController): Top 5 entre os amigos por categoria.
//! - `/api/relationships` (relationshipController): "namorando com…",
//!   confirmado pelos dois lados.
//!
//! Diferença de propósito: o aviso `relationship:request` leva só os campos
//! públicos de quem pediu (o Node mandava a linha inteira do `User`, com
//! e-mail e hash da senha) — igual ao que já foi feito no pedido de amizade.

use axum::body::Bytes;
use axum::extract::{Path, State};
use axum::http::StatusCode;
use axum::http::request::Parts;
use axum::response::Response;
use serde_json::{Map, Value, json};

use crate::AppState;
use crate::db::{self, Db};
use crate::js;
use crate::node::{self, Emit};
use crate::params;
use crate::prisma_json::{find_many, find_one};
use crate::routes::ctx::{err, finish, prelude_or_return, server_error, uid};
use crate::routes::profile::friend_ids;
use crate::routes::users::reply;
use crate::users;

fn str_of<'a>(m: &'a Map<String, Value>, k: &str) -> &'a str {
    m.get(k).and_then(Value::as_str).unwrap_or_default()
}

fn notify(state: &AppState, user: &str, event: &str, payload: Value) {
    let room = format!("user:{user}");
    node::realtime(
        state,
        vec![Emit::to(&[room.as_str()], event, payload)],
        None,
    );
}

// ------------------------------------------------------------------ avisos

/// `shapeNotice`: `data` vem como texto JSON (quebrado = null).
fn shape_notice(n: &Map<String, Value>) -> Value {
    let data = n
        .get("data")
        .and_then(Value::as_str)
        .filter(|s| !s.is_empty())
        .and_then(js::parse)
        .unwrap_or(Value::Null);
    let f = |k: &str| n.get(k).cloned().unwrap_or(Value::Null);
    json!({
        "id": f("id"), "kind": f("kind"), "title": f("title"), "body": f("body"),
        "link": f("link"), "data": data, "readAt": f("readAt"), "createdAt": f("createdAt"),
    })
}

/// `GET /api/notices`: os últimos 50 e quantos não lidos.
pub async fn notices_list(State(state): State<AppState>, parts: Parts, body: Bytes) -> Response {
    let c = prelude_or_return!(state, parts, body, true, None);
    let out = async {
        let me = uid(&c);
        let rows = find_many(
            &c.db,
            "UserNotice",
            "WHERE userId = ? ORDER BY createdAt DESC LIMIT 50",
            params![me],
        )
        .await?;
        let unread: i64 = db::scalar(
            &c.db,
            "SELECT COUNT(*) FROM UserNotice WHERE userId = ? AND readAt IS NULL",
            params![me],
        )
        .await?
        .unwrap_or(0);
        let notices: Vec<Value> = rows.iter().map(shape_notice).collect();
        Ok(reply(&c, json!({ "notices": notices, "unread": unread })))
    }
    .await;
    finish(out, c.counted)
}

/// `POST /api/notices/read-all`.
pub async fn notices_read_all(
    State(state): State<AppState>,
    parts: Parts,
    body: Bytes,
) -> Response {
    let c = prelude_or_return!(state, parts, body, true, None);
    let out = async {
        db::exec(
            &c.db,
            "UPDATE UserNotice SET readAt = ? WHERE userId = ? AND readAt IS NULL",
            params![db::now(), uid(&c)],
        )
        .await?;
        Ok(reply(&c, json!({ "ok": true })))
    }
    .await;
    finish(out, c.counted)
}

/// `POST /api/notices/{id}/read`.
pub async fn notices_read_one(
    State(state): State<AppState>,
    Path(id): Path<String>,
    parts: Parts,
    body: Bytes,
) -> Response {
    let c = prelude_or_return!(state, parts, body, true, None);
    let out = async {
        db::exec(
            &c.db,
            "UPDATE UserNotice SET readAt = ? WHERE id = ? AND userId = ? AND readAt IS NULL",
            params![db::now(), id.as_str(), uid(&c)],
        )
        .await?;
        Ok(reply(&c, json!({ "ok": true })))
    }
    .await;
    finish(out, c.counted)
}

/// `DELETE /api/notices/{id}`.
pub async fn notices_remove(
    State(state): State<AppState>,
    Path(id): Path<String>,
    parts: Parts,
    body: Bytes,
) -> Response {
    let c = prelude_or_return!(state, parts, body, true, None);
    let out = async {
        db::exec(
            &c.db,
            "DELETE FROM UserNotice WHERE id = ? AND userId = ?",
            params![id.as_str(), uid(&c)],
        )
        .await?;
        Ok(reply(&c, json!({ "ok": true })))
    }
    .await;
    finish(out, c.counted)
}

// ---------------------------------------------------------------- rankings

const CATEGORIES: [&str; 4] = ["FUNNY", "TRUSTWORTHY", "CREATIVE", "COOL"];

async fn user_exists(db: &Db, id: &str) -> db::DbResult<bool> {
    Ok(
        db::first(db, "SELECT id FROM `User` WHERE id = ?", params![id])
            .await?
            .is_some(),
    )
}

/// `POST /api/rankings/{targetId} { category }`: um voto por categoria (trocável).
pub async fn ranking_vote(
    State(state): State<AppState>,
    Path(target): Path<String>,
    parts: Parts,
    body: Bytes,
) -> Response {
    let c = prelude_or_return!(state, parts, body, true, None);
    let out = async {
        let Some(category) = c
            .body
            .get("category")
            .and_then(Value::as_str)
            .filter(|k| CATEGORIES.contains(k))
            .map(str::to_string)
        else {
            return Ok(err(StatusCode::BAD_REQUEST, "Categoria inválida."));
        };
        let me = uid(&c).to_string();
        if target == me {
            return Ok(err(StatusCode::BAD_REQUEST, "Você não pode votar em si mesmo."));
        }
        if !user_exists(&c.db, &target).await? {
            return Ok(err(StatusCode::NOT_FOUND, "Usuário não encontrado."));
        }
        db::exec(
            &c.db,
            "INSERT INTO RankingVote (id, voterId, targetId, category, createdAt) VALUES (?, ?, ?, ?, ?) \
             ON DUPLICATE KEY UPDATE targetId = VALUES(targetId)",
            params![db::new_id(), me.as_str(), target.as_str(), category.as_str(), db::now()],
        )
        .await?;
        Ok(reply(&c, json!({ "ok": true })))
    }
    .await;
    finish(out, c.counted)
}

/// `GET /api/rankings/mine`: os meus votos, com a pessoa votada.
pub async fn ranking_mine(State(state): State<AppState>, parts: Parts, body: Bytes) -> Response {
    let c = prelude_or_return!(state, parts, body, true, None);
    let out = async {
        let rows = find_many(
            &c.db,
            "RankingVote",
            "WHERE voterId = ? ORDER BY id",
            params![uid(&c)],
        )
        .await?;
        let ids: Vec<String> = rows
            .iter()
            .map(|r| str_of(r, "targetId").to_string())
            .collect();
        let people = users::public_by_ids(&c.db, &ids).await?;
        let votes: Vec<Value> = rows
            .into_iter()
            .map(|mut r| {
                let t = people
                    .get(str_of(&r, "targetId"))
                    .cloned()
                    .map(Value::Object)
                    .unwrap_or(Value::Null);
                r.insert("target".into(), t);
                Value::Object(r)
            })
            .collect();
        Ok(reply(&c, json!({ "votes": votes })))
    }
    .await;
    finish(out, c.counted)
}

/// `GET /api/rankings/top-among-friends`: Top 5 de cada categoria entre os meus amigos.
pub async fn ranking_top(State(state): State<AppState>, parts: Parts, body: Bytes) -> Response {
    let c = prelude_or_return!(state, parts, body, true, None);
    let out = async {
        let friends = friend_ids(&c.db, uid(&c)).await?;
        let mut rankings = Map::new();
        if friends.is_empty() {
            for k in CATEGORIES {
                rankings.insert(k.into(), json!([]));
            }
            return Ok(reply(&c, json!({ "rankings": rankings })));
        }
        let marks = vec!["?"; friends.len()].join(", ");
        for k in CATEGORIES {
            let mut p: Vec<db::Value> = vec![k.into()];
            p.extend(friends.iter().map(|f| db::Value::from(f.as_str())));
            let grouped = db::all(
                &c.db,
                &format!(
                    "SELECT targetId, COUNT(targetId) AS n FROM RankingVote WHERE category = ? AND targetId IN ({marks}) \
                     GROUP BY targetId ORDER BY COUNT(targetId) DESC LIMIT 5"
                ),
                p,
            )
            .await?;
            let mut list = Vec::new();
            let mut ids = Vec::new();
            for g in &grouped {
                ids.push(db::get::<String>(g, "targetId")?);
            }
            let people = users::public_by_ids(&c.db, &ids).await?;
            for (g, id) in grouped.iter().zip(&ids) {
                if let Some(u) = people.get(id) {
                    list.push(json!({ "user": u, "votes": db::get::<i64>(g, "n")? }));
                }
            }
            rankings.insert(k.into(), Value::Array(list));
        }
        Ok(reply(&c, json!({ "rankings": rankings })))
    }
    .await;
    finish(out, c.counted)
}

// ---------------------------------------------------------- relacionamentos

/// `POST /api/relationships/request { partnerId }`.
pub async fn relationship_request(
    State(state): State<AppState>,
    parts: Parts,
    body: Bytes,
) -> Response {
    let c = prelude_or_return!(state, parts, body, true, None);
    let out = async {
        let me = uid(&c).to_string();
        // `findUnique({ where: { id: partnerId } })` sem texto: o Prisma recusa (500)
        let Some(partner) = c.body.get("partnerId").and_then(Value::as_str).map(str::to_string) else {
            return Ok(server_error());
        };
        if partner == me {
            return Ok(err(StatusCode::BAD_REQUEST, "Você não pode namorar consigo mesmo."));
        }
        if !user_exists(&c.db, &partner).await? {
            return Ok(err(StatusCode::NOT_FOUND, "Usuário não encontrado."));
        }
        let existing = find_one(
            &c.db,
            "RelationshipRequest",
            "WHERE status = 'PENDING' AND ((requesterId = ? AND partnerId = ?) OR (requesterId = ? AND partnerId = ?))",
            params![me.as_str(), partner.as_str(), partner.as_str(), me.as_str()],
        )
        .await?;
        if existing.is_some() {
            return Ok(err(StatusCode::CONFLICT, "Já existe um pedido pendente entre vocês."));
        }
        let id = db::new_id();
        let now = db::now();
        db::exec(
            &c.db,
            "INSERT INTO RelationshipRequest (id, requesterId, partnerId, status, createdAt, updatedAt) VALUES (?, ?, ?, 'PENDING', ?, ?)",
            params![id.as_str(), me.as_str(), partner.as_str(), now, now],
        )
        .await?;
        let request = find_one(&c.db, "RelationshipRequest", "WHERE id = ?", params![id.as_str()])
            .await?
            .unwrap_or_default();
        let from = users::public_by_ids(&c.db, std::slice::from_ref(&me))
            .await?
            .remove(&me)
            .map(Value::Object)
            .unwrap_or(Value::Null);
        notify(&state, &partner, "relationship:request", json!({ "request": request, "from": from }));
        let mut res = reply(&c, json!({ "request": request }));
        *res.status_mut() = StatusCode::CREATED;
        Ok(res)
    }
    .await;
    finish(out, c.counted)
}

/// `POST /api/relationships/{id}/respond { action: accept | decline }`.
pub async fn relationship_respond(
    State(state): State<AppState>,
    Path(id): Path<String>,
    parts: Parts,
    body: Bytes,
) -> Response {
    let c = prelude_or_return!(state, parts, body, true, None);
    let out = async {
        let me = uid(&c).to_string();
        let Some(req) = find_one(&c.db, "RelationshipRequest", "WHERE id = ?", params![id.as_str()])
            .await?
            .filter(|r| str_of(r, "partnerId") == me && str_of(r, "status") == "PENDING")
        else {
            return Ok(err(StatusCode::NOT_FOUND, "Pedido não encontrado."));
        };
        let requester = str_of(&req, "requesterId").to_string();
        let now = db::now();
        match c.body.get("action").and_then(Value::as_str) {
            Some("decline") => {
                db::exec(
                    &c.db,
                    "UPDATE RelationshipRequest SET status = 'DECLINED', updatedAt = ? WHERE id = ?",
                    params![now, id.as_str()],
                )
                .await?;
                notify(&state, &requester, "relationship:declined", json!({}));
                Ok(reply(&c, json!({ "ok": true })))
            }
            Some("accept") => {
                db::transaction(
                    &c.db,
                    vec![
                        (
                            "UPDATE RelationshipRequest SET status = 'ACCEPTED', updatedAt = ? WHERE id = ?",
                            params![now, id.as_str()],
                        ),
                        (
                            "UPDATE `User` SET relationshipPartnerId = ?, updatedAt = ? WHERE id = ?",
                            params![me.as_str(), now, requester.as_str()],
                        ),
                        (
                            "UPDATE `User` SET relationshipPartnerId = ?, updatedAt = ? WHERE id = ?",
                            params![requester.as_str(), now, me.as_str()],
                        ),
                    ],
                )
                .await?;
                notify(&state, &requester, "relationship:accepted", json!({ "partnerId": me }));
                Ok(reply(&c, json!({ "ok": true })))
            }
            _ => Ok(err(StatusCode::BAD_REQUEST, "Ação inválida.")),
        }
    }
    .await;
    finish(out, c.counted)
}

/// `POST /api/relationships/end`: qualquer um dos dois termina.
pub async fn relationship_end(
    State(state): State<AppState>,
    parts: Parts,
    body: Bytes,
) -> Response {
    let c = prelude_or_return!(state, parts, body, true, None);
    let out = async {
        let me = uid(&c).to_string();
        let partner: Option<Option<String>> = db::scalar(
            &c.db,
            "SELECT relationshipPartnerId FROM `User` WHERE id = ?",
            params![me.as_str()],
        )
        .await?;
        let Some(partner) = partner.flatten().filter(|p| !p.is_empty()) else {
            return Ok(err(
                StatusCode::BAD_REQUEST,
                "Você não está em um relacionamento confirmado.",
            ));
        };
        let now = db::now();
        db::transaction(
            &c.db,
            vec![
                (
                    "UPDATE `User` SET relationshipPartnerId = NULL, updatedAt = ? WHERE id = ?",
                    params![now, me.as_str()],
                ),
                (
                    "UPDATE `User` SET relationshipPartnerId = NULL, updatedAt = ? WHERE id = ?",
                    params![now, partner.as_str()],
                ),
            ],
        )
        .await?;
        notify(&state, &partner, "relationship:ended", json!({}));
        Ok(reply(&c, json!({ "ok": true })))
    }
    .await;
    finish(out, c.counted)
}

/// `GET /api/relationships/pending/mine`.
pub async fn relationship_pending(
    State(state): State<AppState>,
    parts: Parts,
    body: Bytes,
) -> Response {
    let c = prelude_or_return!(state, parts, body, true, None);
    let out = async {
        let rows = find_many(
            &c.db,
            "RelationshipRequest",
            "WHERE partnerId = ? AND status = 'PENDING' ORDER BY createdAt DESC",
            params![uid(&c)],
        )
        .await?;
        let ids: Vec<String> = rows
            .iter()
            .map(|r| str_of(r, "requesterId").to_string())
            .collect();
        let people = users::public_by_ids(&c.db, &ids).await?;
        let requests: Vec<Value> = rows
            .into_iter()
            .map(|mut r| {
                let u = people
                    .get(str_of(&r, "requesterId"))
                    .cloned()
                    .map(Value::Object)
                    .unwrap_or(Value::Null);
                r.insert("requester".into(), u);
                Value::Object(r)
            })
            .collect();
        Ok(reply(&c, json!({ "requests": requests })))
    }
    .await;
    finish(out, c.counted)
}
