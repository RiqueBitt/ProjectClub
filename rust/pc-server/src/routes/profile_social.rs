//! Partes "sociais" do perfil (estilo Orkut), iguais ao Node:
//!
//! - `/api/fans` (fanController): "sou fã" — liga/desliga e conta.
//! - `/api/traits` (traitController): Confiável / Legal / Sexy.
//! - `/api/profile-polls` (profilePollController): enquetes do perfil
//!   (até 2 por pessoa, 2 a 10 opções, um voto por pessoa).
//! - `/api/profile-visits` (profileVisitController): quem visitou (só o dono vê).
//!
//! As gravações que o Node faz com `safeUpsert`/`createIgnoreDuplicate`
//! (SELECT → INSERT/UPDATE, refazendo se perder a corrida) aqui são um
//! `INSERT ... ON DUPLICATE KEY UPDATE` / `INSERT IGNORE`: mesmo resultado
//! final, sem a corrida.

use std::collections::HashMap;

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
use crate::routes::ctx::{err, finish, js_slice, js_trim, prelude_or_return, server_error, uid};
use crate::routes::users::reply;
use crate::users;

fn str_of<'a>(m: &'a Map<String, Value>, k: &str) -> &'a str {
    m.get(k).and_then(Value::as_str).unwrap_or_default()
}

fn created(mut res: Response) -> Response {
    *res.status_mut() = StatusCode::CREATED;
    res
}

async fn user_exists(db: &Db, id: &str) -> db::DbResult<bool> {
    Ok(
        db::first(db, "SELECT id FROM `User` WHERE id = ?", params![id])
            .await?
            .is_some(),
    )
}

async fn count(db: &Db, sql: &str, p: Vec<db::Value>) -> db::DbResult<i64> {
    Ok(db::scalar::<i64>(db, sql, p).await?.unwrap_or(0))
}

// --------------------------------------------------------------------- fãs

/// `getStatus` do fanController: quantos fãs e se eu sou um.
async fn fan_body(db: &Db, me: &str, target: &str) -> db::DbResult<Value> {
    let n = count(
        db,
        "SELECT COUNT(*) FROM Fan WHERE targetId = ?",
        params![target],
    )
    .await?;
    let mine = count(
        db,
        "SELECT COUNT(*) FROM Fan WHERE fanId = ? AND targetId = ?",
        params![me, target],
    )
    .await?;
    Ok(json!({ "count": n, "isFan": mine > 0 }))
}

/// `GET /api/fans/{targetId}`.
pub async fn fan_status(
    State(state): State<AppState>,
    Path(target): Path<String>,
    parts: Parts,
    body: Bytes,
) -> Response {
    let c = prelude_or_return!(state, parts, body, true, None);
    let out = async { Ok(reply(&c, fan_body(&c.db, uid(&c), &target).await?)) }.await;
    finish(out, c.counted)
}

/// `POST /api/fans/{targetId}/toggle`.
pub async fn fan_toggle(
    State(state): State<AppState>,
    Path(target): Path<String>,
    parts: Parts,
    body: Bytes,
) -> Response {
    let c = prelude_or_return!(state, parts, body, true, None);
    let out = async {
        let me = uid(&c).to_string();
        if target == me {
            return Ok(err(
                StatusCode::BAD_REQUEST,
                "Você não pode ser fã de si mesmo.",
            ));
        }
        if !user_exists(&c.db, &target).await? {
            return Ok(err(StatusCode::NOT_FOUND, "Usuário não encontrado."));
        }
        let existing = find_one(
            &c.db,
            "Fan",
            "WHERE fanId = ? AND targetId = ?",
            params![me.as_str(), target.as_str()],
        )
        .await?;
        if let Some(f) = &existing {
            db::exec(
                &c.db,
                "DELETE FROM Fan WHERE id = ?",
                params![str_of(f, "id")],
            )
            .await?;
        } else {
            let added = db::exec(
                &c.db,
                "INSERT IGNORE INTO Fan (id, fanId, targetId, createdAt) VALUES (?, ?, ?, ?)",
                params![db::new_id(), me.as_str(), target.as_str(), db::now()],
            )
            .await?;
            if added > 0 {
                let name: Option<String> = db::scalar(
                    &c.db,
                    "SELECT displayName FROM `User` WHERE id = ?",
                    params![me.as_str()],
                )
                .await?;
                let room = format!("user:{target}");
                node::realtime(
                    &state,
                    vec![Emit::to(
                        &[room.as_str()],
                        "fan:new",
                        json!({ "fanId": me, "fanName": name }),
                    )],
                    None,
                );
            }
        }
        let n = count(
            &c.db,
            "SELECT COUNT(*) FROM Fan WHERE targetId = ?",
            params![target.as_str()],
        )
        .await?;
        Ok(reply(
            &c,
            json!({ "isFan": existing.is_none(), "count": n }),
        ))
    }
    .await;
    finish(out, c.counted)
}

// ------------------------------------------------------------------ traços

const TRAITS: [&str; 3] = ["TRUSTWORTHY", "COOL", "SEXY"];

/// `computeStatus`: pra cada traço, quantos votos e se eu votei.
async fn trait_status(db: &Db, voter: &str, target: &str) -> db::DbResult<Value> {
    let mut out = Map::new();
    for t in TRAITS {
        let n = count(
            db,
            "SELECT COUNT(*) FROM TraitVote WHERE targetId = ? AND trait = ?",
            params![target, t],
        )
        .await?;
        let mine = count(
            db,
            "SELECT COUNT(*) FROM TraitVote WHERE voterId = ? AND targetId = ? AND trait = ?",
            params![voter, target, t],
        )
        .await?;
        out.insert(t.into(), json!({ "count": n, "voted": mine > 0 }));
    }
    Ok(Value::Object(out))
}

/// `GET /api/traits/{targetId}`.
pub async fn trait_get(
    State(state): State<AppState>,
    Path(target): Path<String>,
    parts: Parts,
    body: Bytes,
) -> Response {
    let c = prelude_or_return!(state, parts, body, true, None);
    let out = async { Ok(reply(&c, trait_status(&c.db, uid(&c), &target).await?)) }.await;
    finish(out, c.counted)
}

/// `POST /api/traits/{targetId}/toggle { trait }`.
pub async fn trait_toggle(
    State(state): State<AppState>,
    Path(target): Path<String>,
    parts: Parts,
    body: Bytes,
) -> Response {
    let c = prelude_or_return!(state, parts, body, true, None);
    let out = async {
        let Some(t) = c
            .body
            .get("trait")
            .and_then(Value::as_str)
            .filter(|t| TRAITS.contains(t))
            .map(str::to_string)
        else {
            return Ok(err(StatusCode::BAD_REQUEST, "Traço inválido."));
        };
        let me = uid(&c).to_string();
        if target == me {
            return Ok(err(StatusCode::BAD_REQUEST, "Você não pode votar em si mesmo."));
        }
        if !user_exists(&c.db, &target).await? {
            return Ok(err(StatusCode::NOT_FOUND, "Usuário não encontrado."));
        }
        let existing = find_one(
            &c.db,
            "TraitVote",
            "WHERE voterId = ? AND targetId = ? AND trait = ?",
            params![me.as_str(), target.as_str(), t.as_str()],
        )
        .await?;
        if let Some(v) = existing {
            db::exec(&c.db, "DELETE FROM TraitVote WHERE id = ?", params![str_of(&v, "id")]).await?;
        } else {
            db::exec(
                &c.db,
                "INSERT IGNORE INTO TraitVote (id, voterId, targetId, trait, createdAt) VALUES (?, ?, ?, ?, ?)",
                params![db::new_id(), me.as_str(), target.as_str(), t.as_str(), db::now()],
            )
            .await?;
        }
        Ok(reply(&c, trait_status(&c.db, &me, &target).await?))
    }
    .await;
    finish(out, c.counted)
}

// ---------------------------------------------------------------- enquetes

/// `!x || !x.trim()`: `Ok(Some)` segue, `Ok(None)` = vazio (400),
/// `Err` = o Node quebrava (texto verdadeiro que não é texto: 500).
fn js_text(v: Option<&Value>) -> Result<Option<String>, ()> {
    match v {
        None | Some(Value::Null) | Some(Value::Bool(false)) => Ok(None),
        Some(Value::Number(n)) if n.as_f64() == Some(0.0) => Ok(None),
        Some(Value::String(s)) => {
            let t = js_trim(s);
            Ok((!t.is_empty()).then(|| t.to_string()))
        }
        Some(_) => Err(()),
    }
}

/// `(options || []).map((o) => o?.trim()).filter(Boolean)`. `Err` = 500
/// no Node (`options` que não é lista, ou item que não é texto nem nulo).
fn clean_options(v: Option<&Value>) -> Result<Vec<String>, ()> {
    let list = match v {
        None | Some(Value::Null) | Some(Value::Bool(false)) => return Ok(vec![]),
        Some(Value::Number(n)) if n.as_f64() == Some(0.0) => return Ok(vec![]),
        Some(Value::String(s)) if s.is_empty() => return Ok(vec![]),
        Some(Value::Array(a)) => a,
        Some(_) => return Err(()),
    };
    let mut out = Vec::new();
    for o in list {
        match o {
            Value::Null => {}
            Value::String(s) => {
                let t = js_trim(s);
                if !t.is_empty() {
                    out.push(t.to_string());
                }
            }
            _ => return Err(()),
        }
    }
    Ok(out)
}

/// `Math.round(x)` do JavaScript (meio arredonda pra cima).
fn js_round(x: f64) -> i64 {
    (x + 0.5).floor() as i64
}

/// `shapePoll(poll, myVote)` pra várias enquetes (com o autor e os votos).
async fn shape_polls(
    db: &Db,
    polls: Vec<Map<String, Value>>,
    my_votes: &HashMap<String, String>,
) -> db::DbResult<Vec<Value>> {
    if polls.is_empty() {
        return Ok(vec![]);
    }
    let ids: Vec<String> = polls.iter().map(|p| str_of(p, "id").to_string()).collect();
    let marks = vec!["?"; ids.len()].join(", ");
    let mut p: Vec<db::Value> = Vec::new();
    for id in &ids {
        p.push(id.as_str().into());
    }
    let options = find_many(
        db,
        "ProfilePollOption",
        &format!("WHERE pollId IN ({marks}) ORDER BY id"),
        p.clone(),
    )
    .await?;
    let counts = db::all(
        db,
        &format!("SELECT optionId, COUNT(*) AS n FROM ProfilePollVote WHERE pollId IN ({marks}) GROUP BY optionId"),
        p,
    )
    .await?;
    let mut votes: HashMap<String, i64> = HashMap::new();
    for r in &counts {
        votes.insert(db::get(r, "optionId")?, db::get(r, "n")?);
    }
    let authors: Vec<String> = polls
        .iter()
        .map(|p| str_of(p, "authorId").to_string())
        .collect();
    let people = users::public_by_ids(db, &authors).await?;
    Ok(polls
        .iter()
        .map(|poll| {
            let pid = str_of(poll, "id");
            let opts: Vec<(&Map<String, Value>, i64)> = options
                .iter()
                .filter(|o| str_of(o, "pollId") == pid)
                .map(|o| (o, *votes.get(str_of(o, "id")).unwrap_or(&0)))
                .collect();
            let total: i64 = opts.iter().map(|(_, n)| n).sum();
            let shaped: Vec<Value> = opts
                .iter()
                .map(|(o, n)| {
                    json!({
                        "id": o["id"],
                        "text": o["text"],
                        "votes": n,
                        "percent": if total > 0 { js_round(*n as f64 / total as f64 * 100.0) } else { 0 },
                    })
                })
                .collect();
            json!({
                "id": pid,
                "question": poll["question"],
                "author": people.get(str_of(poll, "authorId")).cloned().map(Value::Object).unwrap_or(Value::Null),
                "createdAt": poll["createdAt"],
                "totalVotes": total,
                "myVoteOptionId": my_votes.get(pid).filter(|v| !v.is_empty()).cloned(),
                "options": shaped,
            })
        })
        .collect())
}

/// `POST /api/profile-polls { question, options[] }`.
pub async fn poll_create(State(state): State<AppState>, parts: Parts, body: Bytes) -> Response {
    let c = prelude_or_return!(state, parts, body, true, None);
    let out = async {
        let Ok(question) = js_text(c.body.get("question")) else {
            return Ok(server_error());
        };
        let Some(question) = question else {
            return Ok(err(StatusCode::BAD_REQUEST, "Escreva uma pergunta."));
        };
        let Ok(options) = clean_options(c.body.get("options")) else {
            return Ok(server_error());
        };
        if options.len() < 2 {
            return Ok(err(
                StatusCode::BAD_REQUEST,
                "Adicione pelo menos 2 opções.",
            ));
        }
        if options.len() > 10 {
            return Ok(err(StatusCode::BAD_REQUEST, "No máximo 10 opções."));
        }
        let me = uid(&c).to_string();
        let mine = count(
            &c.db,
            "SELECT COUNT(*) FROM ProfilePoll WHERE authorId = ? AND postId IS NULL",
            params![me.as_str()],
        )
        .await?;
        if mine >= 2 {
            return Ok(err(
                StatusCode::CONFLICT,
                "Você já tem 2 enquetes no seu perfil — apague uma antes de criar outra.",
            ));
        }
        let id = db::new_id();
        let q = js_slice(&question, 200);
        let mut steps: Vec<(&str, Vec<db::Value>)> = vec![(
            "INSERT INTO ProfilePoll (id, authorId, question, createdAt) VALUES (?, ?, ?, ?)",
            params![id.as_str(), me.as_str(), q.as_str(), db::now()],
        )];
        for (i, text) in options.iter().enumerate() {
            steps.push((
                "INSERT INTO ProfilePollOption (id, pollId, text, `order`) VALUES (?, ?, ?, ?)",
                params![db::new_id(), id.as_str(), js_slice(text, 100), i as i64],
            ));
        }
        db::transaction(&c.db, steps).await?;
        let poll = find_one(&c.db, "ProfilePoll", "WHERE id = ?", params![id.as_str()])
            .await?
            .unwrap_or_default();
        let shaped = shape_polls(&c.db, vec![poll], &HashMap::new())
            .await?
            .pop()
            .unwrap_or(Value::Null);
        Ok(created(reply(&c, json!({ "poll": shaped }))))
    }
    .await;
    finish(out, c.counted)
}

/// `listByAuthor`: as enquetes do perfil (até 20), com o meu voto.
async fn polls_body(db: &Db, me: &str, author: &str) -> db::DbResult<Value> {
    let polls = find_many(
        db,
        "ProfilePoll",
        "WHERE authorId = ? AND postId IS NULL ORDER BY createdAt DESC LIMIT 20",
        params![author],
    )
    .await?;
    let mut mine = HashMap::new();
    if !polls.is_empty() {
        let marks = vec!["?"; polls.len()].join(", ");
        let mut p: Vec<db::Value> = polls.iter().map(|x| str_of(x, "id").into()).collect();
        p.push(me.into());
        let rows = db::all(
            db,
            &format!("SELECT pollId, optionId FROM ProfilePollVote WHERE pollId IN ({marks}) AND voterId = ?"),
            p,
        )
        .await?;
        for r in &rows {
            mine.insert(
                db::get::<String>(r, "pollId")?,
                db::get::<String>(r, "optionId")?,
            );
        }
    }
    Ok(json!({ "polls": shape_polls(db, polls, &mine).await? }))
}

/// `GET /api/profile-polls/author/{authorId}`: as do perfil (até 20).
pub async fn poll_list(
    State(state): State<AppState>,
    Path(author): Path<String>,
    parts: Parts,
    body: Bytes,
) -> Response {
    let c = prelude_or_return!(state, parts, body, true, None);
    let out = async { Ok(reply(&c, polls_body(&c.db, uid(&c), &author).await?)) }.await;
    finish(out, c.counted)
}

/// `POST /api/profile-polls/{id}/vote { optionId }`: trocar de opção substitui.
pub async fn poll_vote(
    State(state): State<AppState>,
    Path(id): Path<String>,
    parts: Parts,
    body: Bytes,
) -> Response {
    let c = prelude_or_return!(state, parts, body, true, None);
    let out = async {
        // `findUnique({ where: { id: optionId } })` sem texto: o Prisma recusa (500)
        let Some(option_id) = c.body.get("optionId").and_then(Value::as_str).map(str::to_string) else {
            return Ok(server_error());
        };
        let option = find_one(&c.db, "ProfilePollOption", "WHERE id = ?", params![option_id.as_str()]).await?;
        if !option.is_some_and(|o| str_of(&o, "pollId") == id) {
            return Ok(err(StatusCode::NOT_FOUND, "Opção não encontrada."));
        }
        let me = uid(&c).to_string();
        db::exec(
            &c.db,
            "INSERT INTO ProfilePollVote (id, pollId, optionId, voterId, createdAt) VALUES (?, ?, ?, ?, ?) \
             ON DUPLICATE KEY UPDATE optionId = VALUES(optionId)",
            params![db::new_id(), id.as_str(), option_id.as_str(), me.as_str(), db::now()],
        )
        .await?;
        let Some(poll) = find_one(&c.db, "ProfilePoll", "WHERE id = ?", params![id.as_str()]).await? else {
            return Ok(server_error());
        };
        let mine = HashMap::from([(id.clone(), option_id)]);
        let shaped = shape_polls(&c.db, vec![poll], &mine).await?.pop().unwrap_or(Value::Null);
        Ok(reply(&c, json!({ "poll": shaped })))
    }
    .await;
    finish(out, c.counted)
}

/// `DELETE /api/profile-polls/{id}`: só quem criou.
pub async fn poll_remove(
    State(state): State<AppState>,
    Path(id): Path<String>,
    parts: Parts,
    body: Bytes,
) -> Response {
    let c = prelude_or_return!(state, parts, body, true, None);
    let out = async {
        let poll = find_one(&c.db, "ProfilePoll", "WHERE id = ?", params![id.as_str()]).await?;
        if !poll.is_some_and(|p| str_of(&p, "authorId") == uid(&c)) {
            return Ok(err(StatusCode::NOT_FOUND, "Enquete não encontrada."));
        }
        db::exec(
            &c.db,
            "DELETE FROM ProfilePoll WHERE id = ?",
            params![id.as_str()],
        )
        .await?;
        Ok(reply(&c, json!({ "ok": true })))
    }
    .await;
    finish(out, c.counted)
}

// ------------------------------------------------------------------ visitas

/// `POST /api/profile-visits/{targetId}`: conta a visita (o próprio perfil não conta).
pub async fn visit_register(
    State(state): State<AppState>,
    Path(target): Path<String>,
    parts: Parts,
    body: Bytes,
) -> Response {
    let c = prelude_or_return!(state, parts, body, true, None);
    let out = async {
        let me = uid(&c).to_string();
        if target != me {
            let now = db::now();
            db::exec(
                &c.db,
                "INSERT INTO ProfileVisit (id, visitorId, targetId, visitCount, lastVisitAt) VALUES (?, ?, ?, 1, ?) \
                 ON DUPLICATE KEY UPDATE visitCount = visitCount + 1, lastVisitAt = VALUES(lastVisitAt)",
                params![db::new_id(), me.as_str(), target.as_str(), now],
            )
            .await?;
        }
        Ok(reply(&c, json!({ "ok": true })))
    }
    .await;
    finish(out, c.counted)
}

/// `listVisitors` (quem chama já conferiu que é o dono): últimos 50 e o total.
async fn visits_body(db: &Db, target: &str) -> db::DbResult<Value> {
    let rows = find_many(
        db,
        "ProfileVisit",
        "WHERE targetId = ? ORDER BY lastVisitAt DESC LIMIT 50",
        params![target],
    )
    .await?;
    let ids: Vec<String> = rows
        .iter()
        .map(|r| str_of(r, "visitorId").to_string())
        .collect();
    let people = users::public_by_ids(db, &ids).await?;
    let visits: Vec<Value> = rows
        .into_iter()
        .map(|mut r| {
            let v = people
                .get(str_of(&r, "visitorId"))
                .cloned()
                .map(Value::Object)
                .unwrap_or(Value::Null);
            r.insert("visitor".into(), v);
            Value::Object(r)
        })
        .collect();
    let total = count(
        db,
        "SELECT CAST(COALESCE(SUM(visitCount), 0) AS SIGNED) FROM ProfileVisit WHERE targetId = ?",
        params![target],
    )
    .await?;
    Ok(json!({ "visits": visits, "totalVisits": total }))
}

/// `GET /api/profile-visits/{targetId}`: só o dono vê (últimos 50 e o total).
pub async fn visit_list(
    State(state): State<AppState>,
    Path(target): Path<String>,
    parts: Parts,
    body: Bytes,
) -> Response {
    let c = prelude_or_return!(state, parts, body, true, None);
    let out = async {
        if target != uid(&c) {
            return Ok(err(
                StatusCode::FORBIDDEN,
                "Só você pode ver quem visitou seu perfil.",
            ));
        }
        Ok(reply(&c, visits_body(&c.db, &target).await?))
    }
    .await;
    finish(out, c.counted)
}

// ------------------------------------------------------------------ resumo

/// `GET /api/users/{id}/summary` (profileSummaryController): o perfil
/// (mesmo corpo de `GET /api/users/{id}`) + fã + traços + enquetes +
/// visitantes (só no próprio perfil), numa requisição só. Parte que der
/// erro some da resposta (no Node ficava `undefined`), igual ao Node.
pub async fn profile_summary(
    State(state): State<AppState>,
    Path(id): Path<String>,
    parts: Parts,
    body: Bytes,
) -> Response {
    let c = prelude_or_return!(state, parts, body, true, None);
    let out = async {
        let me = uid(&c).to_string();
        let db = &c.db;
        let profile =
            match crate::routes::profile::user_body(&state, db, me.clone(), id.clone()).await? {
                Ok(v) => v,
                Err(r) => return Ok(r),
            };
        let (fan, traits, polls) = tokio::join!(
            fan_body(db, &me, &id),
            trait_status(db, &me, &id),
            polls_body(db, &me, &id)
        );
        let mut outv = Map::new();
        outv.insert("profile".into(), profile);
        let mut put = |k: &str, v: db::DbResult<Value>| match v {
            Ok(v) => {
                outv.insert(k.into(), v);
            }
            Err(e) => tracing::warn!("[resumo do perfil] {k}: {e}"),
        };
        put("fan", fan);
        put("traits", traits);
        put("polls", polls);
        if id == me {
            put("visitors", visits_body(db, &id).await);
        }
        let mut res = reply(&c, Value::Object(outv));
        res.headers_mut().insert(
            axum::http::header::CACHE_CONTROL,
            axum::http::HeaderValue::from_static("private, no-cache"),
        );
        Ok(res)
    }
    .await;
    finish(out, c.counted)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn opcoes_como_no_node() {
        assert_eq!(clean_options(None), Ok(vec![]));
        assert_eq!(
            clean_options(Some(&json!([" a ", "", null, "b"]))),
            Ok(vec!["a".to_string(), "b".to_string()])
        );
        assert_eq!(clean_options(Some(&json!(["a", 2]))), Err(()));
        assert_eq!(clean_options(Some(&json!(["a", false]))), Err(()));
        assert_eq!(clean_options(Some(&json!("ab"))), Err(()));
        assert_eq!(clean_options(Some(&json!({}))), Err(()));
    }

    #[test]
    fn arredonda_como_o_js() {
        assert_eq!(js_round(2.5), 3);
        assert_eq!(js_round(33.333), 33);
        assert_eq!(js_round(66.666), 67);
    }
}
