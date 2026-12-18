//! Meta de doações (`/api/donation-goal`, donationGoalController.js), igual
//! ao Node: a barrinha que todo mundo vê e, pra administradores, mudar a
//! meta, lançar e desfazer doações. Valores em centavos.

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
use crate::routes::ctx::{
    err, finish, js_slice, js_to_number, js_trim, prelude_or_return, require_platform_admin, uid,
};
use crate::routes::users::reply;

const ID: &str = "singleton";
const MAX_CENTS: f64 = 100_000_000.0;

fn truthy(v: &Value) -> bool {
    match v {
        Value::Null => false,
        Value::Bool(b) => *b,
        Value::Number(n) => n.as_f64().is_some_and(|f| f != 0.0 && !f.is_nan()),
        Value::String(s) => !s.is_empty(),
        _ => true,
    }
}

/// `Math.round(Number(v) * 100)` (NaN quando não é número).
fn to_cents(v: Option<&Value>) -> f64 {
    let n = js_to_number(v) * 100.0;
    if n.is_finite() {
        (n + 0.5).floor()
    } else {
        f64::NAN
    }
}

/// `cleanText`: texto aparado e cortado, ou null.
fn clean_text(v: Option<&Value>, max: usize) -> Option<String> {
    v.and_then(Value::as_str)
        .map(|s| js_slice(js_trim(s), max))
        .filter(|s| !s.is_empty())
}

/// `getGoal`: a linha, ou o padrão quando ainda não existe.
async fn goal(db: &Db) -> db::DbResult<Map<String, Value>> {
    Ok(find_one(db, "DonationGoal", "WHERE id = ?", params![ID]).await?.unwrap_or_else(|| {
        json!({ "id": ID, "enabled": false, "title": "Meta do mês", "description": null, "target": 0, "raised": 0, "showDonors": true, "updatedAt": null })
            .as_object()
            .cloned()
            .unwrap_or_default()
    }))
}

/// `publicShape`: o que todo mundo vê (com os 3 últimos doadores, se ligado).
async fn public_shape(db: &Db) -> db::DbResult<Value> {
    let g = goal(db).await?;
    let f = |k: &str| g.get(k).cloned().unwrap_or(Value::Null);
    let show = g.get("showDonors").is_some_and(truthy);
    let recent: Vec<Value> = if show {
        find_many(
            db,
            "DonationEntry",
            "WHERE amount > 0 AND donorName IS NOT NULL ORDER BY createdAt DESC LIMIT 3",
            vec![],
        )
        .await?
        .into_iter()
        .map(|e| json!({ "amount": e["amount"], "donorName": e["donorName"], "createdAt": e["createdAt"] }))
        .collect()
    } else {
        vec![]
    };
    let raised = g.get("raised").and_then(Value::as_i64).unwrap_or(0).max(0);
    Ok(json!({
        "enabled": f("enabled"), "title": f("title"), "description": f("description"),
        "target": f("target"), "raised": raised, "showDonors": f("showDonors"), "recent": recent, "updatedAt": f("updatedAt"),
    }))
}

async fn broadcast(state: &AppState, db: &Db) -> db::DbResult<Value> {
    let data = public_shape(db).await?;
    node::realtime(
        state,
        vec![Emit::to(&[], "donation-goal:update", data.clone())],
        None,
    );
    Ok(data)
}

/// `GET /api/donation-goal`.
pub async fn get_public(State(state): State<AppState>, parts: Parts, body: Bytes) -> Response {
    let c = prelude_or_return!(state, parts, body, true, None);
    let out = async { Ok(reply(&c, public_shape(&c.db).await?)) }.await;
    finish(out, c.counted)
}

/// `PUT /api/donation-goal` (admin).
pub async fn update(State(state): State<AppState>, parts: Parts, body: Bytes) -> Response {
    let c = prelude_or_return!(state, parts, body, true, None);
    let out = async {
        if let Some(r) = require_platform_admin(&c.db, uid(&c)).await? {
            return Ok(r);
        }
        let b = &c.body;
        let mut data: Vec<(&str, db::Value)> = Vec::new();
        if let Some(v) = b.get("enabled") {
            data.push(("enabled", truthy(v).into()));
        }
        if let Some(v) = b.get("showDonors") {
            data.push(("showDonors", truthy(v).into()));
        }
        if let Some(v) = b.get("title") {
            data.push(("title", clean_text(Some(v), 80).unwrap_or_else(|| "Meta do mês".into()).into()));
        }
        if let Some(v) = b.get("description") {
            data.push(("description", clean_text(Some(v), 200).into()));
        }
        if let Some(v) = b.get("target") {
            let t = to_cents(Some(v));
            if !(t > 0.0 && t <= MAX_CENTS) {
                return Ok(err(StatusCode::BAD_REQUEST, "Valor da meta inválido."));
            }
            data.push(("target", (t as i64).into()));
        }
        if b.get("resetRaised").is_some_and(truthy) {
            data.push(("raised", 0_i64.into()));
        }
        let now = db::now();
        if data.is_empty() {
            db::exec(
                &c.db,
                "INSERT IGNORE INTO DonationGoal (id, updatedAt) VALUES (?, ?)",
                params![ID, now],
            )
            .await?;
        } else {
            let cols: Vec<String> = data.iter().map(|(k, _)| format!("`{k}`")).collect();
            let sets: Vec<String> = data.iter().map(|(k, _)| format!("`{k}` = VALUES(`{k}`)")).collect();
            let mut p: Vec<db::Value> = vec![ID.into()];
            p.extend(data.into_iter().map(|(_, v)| v));
            p.push(now.into());
            db::exec(
                &c.db,
                &format!(
                    "INSERT INTO DonationGoal (id, {}, updatedAt) VALUES (?, {}, ?) ON DUPLICATE KEY UPDATE {}, updatedAt = VALUES(updatedAt)",
                    cols.join(", "),
                    vec!["?"; cols.len()].join(", "),
                    sets.join(", ")
                ),
                p,
            )
            .await?;
        }
        Ok(reply(&c, broadcast(&state, &c.db).await?))
    }
    .await;
    finish(out, c.counted)
}

/// `POST /api/donation-goal/entries { amount, donorName?, note? }` (admin).
pub async fn add_entry(State(state): State<AppState>, parts: Parts, body: Bytes) -> Response {
    let c = prelude_or_return!(state, parts, body, true, None);
    let out = async {
        let me = uid(&c).to_string();
        if let Some(r) = require_platform_admin(&c.db, &me).await? {
            return Ok(r);
        }
        let amount = to_cents(c.body.get("amount"));
        if amount.is_nan() || amount == 0.0 || amount.abs() > MAX_CENTS {
            return Ok(err(StatusCode::BAD_REQUEST, "Valor inválido."));
        }
        let amount = amount as i64;
        let donor = clean_text(c.body.get("donorName"), 60);
        let note = clean_text(c.body.get("note"), 200);
        let now = db::now();
        db::transaction(
            &c.db,
            vec![
                (
                    "INSERT INTO DonationEntry (id, amount, donorName, note, actorId, createdAt) VALUES (?, ?, ?, ?, ?, ?)",
                    params![db::new_id(), amount, donor, note, me.as_str(), now],
                ),
                (
                    "INSERT INTO DonationGoal (id, raised, updatedAt) VALUES (?, ?, ?) \
                     ON DUPLICATE KEY UPDATE raised = raised + ?, updatedAt = VALUES(updatedAt)",
                    params![ID, amount.max(0), now, amount],
                ),
            ],
        )
        .await?;
        Ok(reply(&c, broadcast(&state, &c.db).await?))
    }
    .await;
    finish(out, c.counted)
}

/// `GET /api/donation-goal/entries` (admin): os últimos 100, com quem lançou.
pub async fn list_entries(State(state): State<AppState>, parts: Parts, body: Bytes) -> Response {
    let c = prelude_or_return!(state, parts, body, true, None);
    let out = async {
        if let Some(r) = require_platform_admin(&c.db, uid(&c)).await? {
            return Ok(r);
        }
        let rows = find_many(
            &c.db,
            "DonationEntry",
            "ORDER BY createdAt DESC LIMIT 100",
            vec![],
        )
        .await?;
        let mut names = std::collections::HashMap::new();
        for r in &rows {
            let id = r
                .get("actorId")
                .and_then(Value::as_str)
                .unwrap_or_default()
                .to_string();
            if names.contains_key(&id) {
                continue;
            }
            let n: Option<Option<String>> = db::scalar(
                &c.db,
                "SELECT displayName FROM `User` WHERE id = ?",
                params![id.as_str()],
            )
            .await?;
            names.insert(id, n.flatten());
        }
        let entries: Vec<Value> = rows
            .into_iter()
            .map(|mut e| {
                let id = e
                    .get("actorId")
                    .and_then(Value::as_str)
                    .unwrap_or_default()
                    .to_string();
                e.insert("actorName".into(), json!(names.get(&id).cloned().flatten()));
                Value::Object(e)
            })
            .collect();
        Ok(reply(&c, json!({ "entries": entries })))
    }
    .await;
    finish(out, c.counted)
}

/// `DELETE /api/donation-goal/entries/{id}` (admin): desfaz um lançamento.
pub async fn remove_entry(
    State(state): State<AppState>,
    Path(id): Path<String>,
    parts: Parts,
    body: Bytes,
) -> Response {
    let c = prelude_or_return!(state, parts, body, true, None);
    let out = async {
        if let Some(r) = require_platform_admin(&c.db, uid(&c)).await? {
            return Ok(r);
        }
        let Some(e) =
            find_one(&c.db, "DonationEntry", "WHERE id = ?", params![id.as_str()]).await?
        else {
            return Ok(err(StatusCode::NOT_FOUND, "Lançamento não encontrado."));
        };
        let amount = e.get("amount").and_then(Value::as_i64).unwrap_or(0);
        db::transaction(
            &c.db,
            vec![
                (
                    "DELETE FROM DonationEntry WHERE id = ?",
                    params![id.as_str()],
                ),
                (
                    "UPDATE DonationGoal SET raised = raised - ?, updatedAt = ? WHERE id = ?",
                    params![amount, db::now(), ID],
                ),
            ],
        )
        .await?;
        Ok(reply(&c, broadcast(&state, &c.db).await?))
    }
    .await;
    finish(out, c.counted)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn centavos_como_no_node() {
        assert_eq!(to_cents(Some(&json!(10.5))), 1050.0);
        assert_eq!(to_cents(Some(&json!("2.345"))), 235.0);
        assert_eq!(to_cents(Some(&json!(null))), 0.0);
        assert!(to_cents(None).is_nan());
        assert!(to_cents(Some(&json!("abc"))).is_nan());
        assert_eq!(
            clean_text(Some(&json!("  oi  ")), 80).as_deref(),
            Some("oi")
        );
        assert_eq!(clean_text(Some(&json!("   ")), 80), None);
        assert_eq!(clean_text(Some(&json!(5)), 80), None);
    }
}
