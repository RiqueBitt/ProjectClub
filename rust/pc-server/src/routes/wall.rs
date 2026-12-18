//! Recados e depoimentos do perfil (estilo Orkut):
//! `/api/scraps` (routes/scraps.js + controllers/scrapController.js) e
//! `/api/testimonials` (routes/testimonials.js + controllers/testimonialController.js).
//!
//! - Recado: público na hora, até 300 letras; quem escreveu ou o dono do
//!   mural apagam.
//! - Depoimento: fica pendente até quem recebeu aprovar; um por pessoa;
//!   até 1000 letras; quem escreveu ou quem recebeu apagam.

use axum::body::Bytes;
use axum::extract::{Path, RawQuery, State};
use axum::http::StatusCode;
use axum::http::request::Parts;
use axum::response::Response;
use serde_json::{Map, Value, json};

use crate::AppState;
use crate::db::{self, Db};
use crate::node::{self, Emit};
use crate::params;
use crate::prisma_json::{find_many, find_one};
use crate::routes::ctx::{
    err, finish, js_parse_int, js_slice, js_trim, prelude_or_return, server_error, uid,
};
use crate::routes::users::{query_one, reply};
use crate::users;

const PAGE_SIZE: i64 = 100;

fn str_of<'a>(m: &'a Map<String, Value>, k: &str) -> &'a str {
    m.get(k).and_then(Value::as_str).unwrap_or_default()
}

fn created(mut res: Response) -> Response {
    *res.status_mut() = StatusCode::CREATED;
    res
}

/// `if (!text || !text.trim())` do Node. `Ok(Some(texto))` = segue;
/// `Ok(None)` = 400 "Escreva algo"; `Err` = o Node quebrava (500): `text`
/// verdadeiro que não é texto (número, lista, objeto, true) não tem `.trim()`.
fn text_of(body: &Value) -> Result<Option<String>, ()> {
    match body.get("text") {
        None | Some(Value::Null) | Some(Value::Bool(false)) => Ok(None),
        Some(Value::Number(n)) if n.as_f64() == Some(0.0) => Ok(None),
        Some(Value::String(s)) => {
            let t = js_trim(s);
            Ok((!t.is_empty()).then(|| t.to_string()))
        }
        Some(_) => Err(()),
    }
}

/// `Math.max(1, parseInt(req.query.page, 10) || 1)`.
fn page_of(query: Option<&str>) -> i64 {
    let n = js_parse_int(query_one(query, "page").as_ref());
    if n.is_nan() || n == 0.0 {
        return 1;
    }
    n.clamp(1.0, 1e15) as i64
}

async fn user_exists(db: &Db, id: &str) -> db::DbResult<bool> {
    Ok(
        db::first(db, "SELECT id FROM `User` WHERE id = ?", params![id])
            .await?
            .is_some(),
    )
}

/// `include: { author: { select: PUBLIC_USER_FIELDS } }` numa lista.
async fn with_authors(db: &Db, rows: Vec<Map<String, Value>>) -> db::DbResult<Vec<Value>> {
    let ids: Vec<String> = rows
        .iter()
        .map(|r| str_of(r, "authorId").to_string())
        .collect();
    let people = users::public_by_ids(db, &ids).await?;
    Ok(rows
        .into_iter()
        .map(|mut r| {
            let author = people
                .get(str_of(&r, "authorId"))
                .cloned()
                .map(Value::Object)
                .unwrap_or(Value::Null);
            r.insert("author".into(), author);
            Value::Object(r)
        })
        .collect())
}

async fn one_with_author(db: &Db, model: &str, id: &str) -> db::DbResult<Value> {
    let row = find_one(db, model, "WHERE id = ?", params![id])
        .await?
        .unwrap_or_default();
    Ok(with_authors(db, vec![row])
        .await?
        .pop()
        .unwrap_or(Value::Null))
}

/// Lista paginada (100 por página) de um mural: recados ou depoimentos aprovados.
async fn paged(
    db: &Db,
    model: &str,
    filter: &str,
    target: &str,
    page: i64,
) -> db::DbResult<(Vec<Value>, i64)> {
    let skip = (page - 1).saturating_mul(PAGE_SIZE);
    let rows = find_many(
        db,
        model,
        &format!("WHERE {filter} ORDER BY createdAt DESC LIMIT {PAGE_SIZE} OFFSET {skip}"),
        params![target],
    )
    .await?;
    let total: i64 = db::scalar(
        db,
        &format!("SELECT COUNT(*) FROM `{model}` WHERE {filter}"),
        params![target],
    )
    .await?
    .unwrap_or(0);
    Ok((with_authors(db, rows).await?, total))
}

fn total_pages(total: i64) -> i64 {
    ((total + PAGE_SIZE - 1) / PAGE_SIZE).max(1)
}

fn notify(state: &AppState, user: &str, event: &str, payload: Value) {
    let room = format!("user:{user}");
    node::realtime(
        state,
        vec![Emit::to(&[room.as_str()], event, payload)],
        None,
    );
}

// ---------------------------------------------------------------- recados

/// `POST /api/scraps/{targetId} { text }`.
pub async fn scrap_write(
    State(state): State<AppState>,
    Path(target): Path<String>,
    parts: Parts,
    body: Bytes,
) -> Response {
    let c = prelude_or_return!(state, parts, body, true, None);
    let out =
        async {
            let Ok(text) = text_of(&c.body) else {
                return Ok(server_error());
            };
            let Some(text) = text else {
                return Ok(err(
                    StatusCode::BAD_REQUEST,
                    "Escreva algo antes de enviar.",
                ));
            };
            if !user_exists(&c.db, &target).await? {
                return Ok(err(StatusCode::NOT_FOUND, "Usuário não encontrado."));
            }
            let me = uid(&c).to_string();
            let id = db::new_id();
            db::exec(
            &c.db,
            "INSERT INTO Scrap (id, authorId, targetId, text, createdAt) VALUES (?, ?, ?, ?, ?)",
            params![id.as_str(), me.as_str(), target.as_str(), js_slice(&text, 300), db::now()],
        )
        .await?;
            let scrap = one_with_author(&c.db, "Scrap", &id).await?;
            if target != me {
                notify(&state, &target, "scrap:new", json!({ "scrap": scrap }));
            }
            Ok(created(reply(&c, json!({ "scrap": scrap }))))
        }
        .await;
    finish(out, c.counted)
}

/// `GET /api/scraps/{targetId}?page=`.
pub async fn scrap_list(
    State(state): State<AppState>,
    Path(target): Path<String>,
    RawQuery(query): RawQuery,
    parts: Parts,
    body: Bytes,
) -> Response {
    let c = prelude_or_return!(state, parts, body, true, None);
    let out = async {
        let page = page_of(query.as_deref());
        let (scraps, total) = paged(&c.db, "Scrap", "targetId = ?", &target, page).await?;
        Ok(reply(&c, json!({ "scraps": scraps, "total": total, "page": page, "totalPages": total_pages(total) })))
    }
    .await;
    finish(out, c.counted)
}

/// `DELETE /api/scraps/{id}`: quem escreveu ou o dono do mural.
pub async fn scrap_remove(
    State(state): State<AppState>,
    Path(id): Path<String>,
    parts: Parts,
    body: Bytes,
) -> Response {
    let c = prelude_or_return!(state, parts, body, true, None);
    let out = async {
        let me = uid(&c);
        let found = find_one(&c.db, "Scrap", "WHERE id = ?", params![id.as_str()]).await?;
        if !found.is_some_and(|s| str_of(&s, "authorId") == me || str_of(&s, "targetId") == me) {
            return Ok(err(StatusCode::NOT_FOUND, "Recado não encontrado."));
        }
        db::exec(
            &c.db,
            "DELETE FROM Scrap WHERE id = ?",
            params![id.as_str()],
        )
        .await?;
        Ok(reply(&c, json!({ "ok": true })))
    }
    .await;
    finish(out, c.counted)
}

// ------------------------------------------------------------ depoimentos

/// `POST /api/testimonials/{targetId} { text }`: fica pendente.
pub async fn testimonial_write(
    State(state): State<AppState>,
    Path(target): Path<String>,
    parts: Parts,
    body: Bytes,
) -> Response {
    let c = prelude_or_return!(state, parts, body, true, None);
    let out = async {
        let Ok(text) = text_of(&c.body) else { return Ok(server_error()) };
        let Some(text) = text else {
            return Ok(err(StatusCode::BAD_REQUEST, "Escreva algo antes de enviar."));
        };
        let me = uid(&c).to_string();
        if target == me {
            return Ok(err(StatusCode::BAD_REQUEST, "Você não pode escrever um depoimento pra si mesmo."));
        }
        if !user_exists(&c.db, &target).await? {
            return Ok(err(StatusCode::NOT_FOUND, "Usuário não encontrado."));
        }
        let existing = find_one(
            &c.db,
            "Testimonial",
            "WHERE authorId = ? AND targetId = ?",
            params![me.as_str(), target.as_str()],
        )
        .await?;
        if existing.is_some() {
            return Ok(err(StatusCode::CONFLICT, "Você já escreveu um depoimento pra essa pessoa."));
        }
        let id = db::new_id();
        db::exec(
            &c.db,
            "INSERT INTO Testimonial (id, authorId, targetId, text, status, createdAt) VALUES (?, ?, ?, ?, 'PENDING', ?)",
            params![id.as_str(), me.as_str(), target.as_str(), js_slice(&text, 1000), db::now()],
        )
        .await?;
        let testimonial = one_with_author(&c.db, "Testimonial", &id).await?;
        notify(&state, &target, "testimonial:new-pending", json!({ "testimonial": testimonial }));
        Ok(created(reply(&c, json!({ "testimonial": testimonial }))))
    }
    .await;
    finish(out, c.counted)
}

/// `GET /api/testimonials/{targetId}?page=`: só os aprovados.
pub async fn testimonial_list(
    State(state): State<AppState>,
    Path(target): Path<String>,
    RawQuery(query): RawQuery,
    parts: Parts,
    body: Bytes,
) -> Response {
    let c = prelude_or_return!(state, parts, body, true, None);
    let out = async {
        let page = page_of(query.as_deref());
        let (testimonials, total) =
            paged(&c.db, "Testimonial", "targetId = ? AND status = 'APPROVED'", &target, page).await?;
        Ok(reply(
            &c,
            json!({ "testimonials": testimonials, "total": total, "page": page, "totalPages": total_pages(total) }),
        ))
    }
    .await;
    finish(out, c.counted)
}

/// `GET /api/testimonials/pending/mine`: os que eu recebi e não decidi.
pub async fn testimonial_pending(
    State(state): State<AppState>,
    parts: Parts,
    body: Bytes,
) -> Response {
    let c = prelude_or_return!(state, parts, body, true, None);
    let out = async {
        let rows = find_many(
            &c.db,
            "Testimonial",
            "WHERE targetId = ? AND status = 'PENDING' ORDER BY createdAt DESC",
            params![uid(&c)],
        )
        .await?;
        let testimonials = with_authors(&c.db, rows).await?;
        Ok(reply(&c, json!({ "testimonials": testimonials })))
    }
    .await;
    finish(out, c.counted)
}

/// `POST /api/testimonials/{id}/respond { action: approve | decline }`.
pub async fn testimonial_respond(
    State(state): State<AppState>,
    Path(id): Path<String>,
    parts: Parts,
    body: Bytes,
) -> Response {
    let c = prelude_or_return!(state, parts, body, true, None);
    let out = async {
        let me = uid(&c).to_string();
        let Some(t) = find_one(&c.db, "Testimonial", "WHERE id = ?", params![id.as_str()])
            .await?
            .filter(|t| str_of(t, "targetId") == me)
        else {
            return Ok(err(StatusCode::NOT_FOUND, "Depoimento não encontrado."));
        };
        match c.body.get("action").and_then(Value::as_str) {
            Some("decline") => {
                db::exec(
                    &c.db,
                    "DELETE FROM Testimonial WHERE id = ?",
                    params![id.as_str()],
                )
                .await?;
                Ok(reply(&c, json!({ "ok": true })))
            }
            Some("approve") => {
                db::exec(
                    &c.db,
                    "UPDATE Testimonial SET status = 'APPROVED' WHERE id = ?",
                    params![id.as_str()],
                )
                .await?;
                let updated = one_with_author(&c.db, "Testimonial", &id).await?;
                notify(
                    &state,
                    str_of(&t, "authorId"),
                    "testimonial:approved",
                    json!({ "testimonial": updated }),
                );
                Ok(reply(&c, json!({ "testimonial": updated })))
            }
            _ => Ok(err(StatusCode::BAD_REQUEST, "Ação inválida.")),
        }
    }
    .await;
    finish(out, c.counted)
}

/// `DELETE /api/testimonials/{id}`: quem escreveu ou quem recebeu.
pub async fn testimonial_remove(
    State(state): State<AppState>,
    Path(id): Path<String>,
    parts: Parts,
    body: Bytes,
) -> Response {
    let c = prelude_or_return!(state, parts, body, true, None);
    let out = async {
        let me = uid(&c);
        let found = find_one(&c.db, "Testimonial", "WHERE id = ?", params![id.as_str()]).await?;
        if !found.is_some_and(|t| str_of(&t, "authorId") == me || str_of(&t, "targetId") == me) {
            return Ok(err(StatusCode::NOT_FOUND, "Depoimento não encontrado."));
        }
        db::exec(
            &c.db,
            "DELETE FROM Testimonial WHERE id = ?",
            params![id.as_str()],
        )
        .await?;
        Ok(reply(&c, json!({ "ok": true })))
    }
    .await;
    finish(out, c.counted)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn texto_como_no_node() {
        assert_eq!(text_of(&json!({})), Ok(None));
        assert_eq!(text_of(&json!({ "text": "" })), Ok(None));
        assert_eq!(text_of(&json!({ "text": "   " })), Ok(None));
        assert_eq!(text_of(&json!({ "text": 0 })), Ok(None));
        assert_eq!(text_of(&json!({ "text": false })), Ok(None));
        assert_eq!(text_of(&json!({ "text": "  oi  " })), Ok(Some("oi".into())));
        assert_eq!(text_of(&json!({ "text": 5 })), Err(()));
        assert_eq!(text_of(&json!({ "text": ["a"] })), Err(()));
        assert_eq!(text_of(&json!([])), Ok(None));
    }

    #[test]
    fn pagina_como_no_node() {
        assert_eq!(page_of(None), 1);
        assert_eq!(page_of(Some("page=0")), 1);
        assert_eq!(page_of(Some("page=-3")), 1);
        assert_eq!(page_of(Some("page=abc")), 1);
        assert_eq!(page_of(Some("page=3x")), 3);
        assert_eq!(page_of(Some("page=2&page=5")), 2);
        assert_eq!(total_pages(0), 1);
        assert_eq!(total_pages(100), 1);
        assert_eq!(total_pages(101), 2);
    }
}
