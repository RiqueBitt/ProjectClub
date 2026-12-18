//! Gerenciamento de Apoio, parte de leitura (`/api/supporters/admin/users` e
//! `/history`, supportersController.js), igual ao Node. Mudar a categoria
//! (`POST /admin/{id}`: selos, desequipar exclusivos) continua no Node.

use axum::body::Bytes;
use axum::extract::State;
use axum::http::request::Parts;
use axum::response::Response;
use serde_json::{Map, Value, json};

use crate::AppState;
use crate::db::{self, Db};
use crate::params;
use crate::prisma_json::find_many;
use crate::routes::ctx::{
    finish, js_slice, js_to_string, js_trim, prelude_or_return, require_platform_admin, uid,
};
use crate::routes::users::{js_date, query_one, reply};

const PICK: [&str; 7] = [
    "id",
    "publicId",
    "username",
    "displayName",
    "avatarUrl",
    "supporterTier",
    "createdAt",
];
const PEOPLE: [&str; 4] = ["id", "username", "displayName", "avatarUrl"];

fn pick(row: &Map<String, Value>, keys: &[&str]) -> Map<String, Value> {
    keys.iter()
        .map(|k| (k.to_string(), row.get(*k).cloned().unwrap_or(Value::Null)))
        .collect()
}

fn normalize_tier(t: Option<&str>) -> &'static str {
    match t {
        Some("SUBSCRIBER") => "SUBSCRIBER",
        Some("SUPER") => "SUPER",
        _ => "NONE",
    }
}

/// `String(req.query.x || '')`
fn q(parts: &Parts, key: &str) -> String {
    match query_one(parts.uri.query(), key) {
        Some(Value::String(s)) if s.is_empty() => String::new(),
        Some(Value::Null) | None => String::new(),
        Some(v) => js_to_string(&v),
    }
}

/// `GET /api/supporters/admin/users?q=` (admin): busca por nome, @ ou ID;
/// sem busca, quem tem alguma categoria (Super primeiro).
pub async fn search(State(state): State<AppState>, parts: Parts, b: Bytes) -> Response {
    let query = q(&parts, "q");
    let c = prelude_or_return!(state, parts, b, true, None);
    let out = async {
        if let Some(r) = require_platform_admin(&c.db, uid(&c)).await? {
            return Ok(r);
        }
        let text = js_slice(js_trim(&query), 64);
        let order = "ORDER BY supporterTier DESC, displayName ASC LIMIT 40";
        let rows = if text.is_empty() {
            find_many(&c.db, "User", &format!("WHERE supporterTier IN ('SUBSCRIBER', 'SUPER') {order}"), vec![]).await?
        } else {
            let handle = text.strip_prefix('@').unwrap_or(&text);
            find_many(
                &c.db,
                "User",
                &format!("WHERE (id = ? OR publicId = ? OR username LIKE ? OR displayName LIKE ?) {order}"),
                params![text.as_str(), text.as_str(), format!("%{handle}%"), format!("%{text}%")],
            )
            .await?
        };
        let users: Vec<Value> = rows
            .iter()
            .map(|r| {
                let mut m = pick(r, &PICK);
                m.insert("supporterTier".into(), json!(normalize_tier(r.get("supporterTier").and_then(Value::as_str))));
                Value::Object(m)
            })
            .collect();
        let counts = db::all(
            &c.db,
            "SELECT supporterTier, COUNT(*) AS n FROM User WHERE supporterTier IN ('SUBSCRIBER', 'SUPER') GROUP BY supporterTier",
            vec![],
        )
        .await
        .unwrap_or_default();
        let (mut sub, mut sup) = (0i64, 0i64);
        for r in &counts {
            let tier: String = db::get(r, "supporterTier").unwrap_or_default();
            let n: i64 = db::get(r, "n").unwrap_or(0);
            match tier.as_str() {
                "SUBSCRIBER" => sub = n,
                "SUPER" => sup = n,
                _ => {}
            }
        }
        Ok(reply(&c, json!({ "users": users, "totals": { "SUBSCRIBER": sub, "SUPER": sup } })))
    }
    .await;
    finish(out, c.counted)
}

async fn people(db: &Db, ids: &[String]) -> db::DbResult<std::collections::HashMap<String, Value>> {
    let mut out = std::collections::HashMap::new();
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
        out.insert(id, Value::Object(pick(&r, &PEOPLE)));
    }
    Ok(out)
}

/// `GET /api/supporters/admin/history?userId=&before=` (admin), 40 por vez.
pub async fn history(State(state): State<AppState>, parts: Parts, b: Bytes) -> Response {
    let user_q = q(&parts, "userId");
    let before_q = q(&parts, "before");
    let c = prelude_or_return!(state, parts, b, true, None);
    let out = async {
        if let Some(r) = require_platform_admin(&c.db, uid(&c)).await? {
            return Ok(r);
        }
        let mut wh: Vec<&str> = Vec::new();
        let mut p: Vec<db::Value> = Vec::new();
        if !user_q.is_empty() {
            wh.push("userId = ?");
            p.push(user_q.as_str().into());
        }
        if !before_q.is_empty()
            && let Some(d) = js_date(&Value::String(before_q.clone()))
        {
            wh.push("createdAt < ?");
            p.push(d.naive_utc().into());
        }
        let wsql = if wh.is_empty() {
            String::new()
        } else {
            format!("WHERE {}", wh.join(" AND "))
        };
        let rows = find_many(
            &c.db,
            "SupporterAuditLog",
            &format!("{wsql} ORDER BY createdAt DESC LIMIT 40"),
            p,
        )
        .await?;
        let mut ids: Vec<String> = Vec::new();
        for r in &rows {
            for k in ["userId", "actorId"] {
                if let Some(id) = r.get(k).and_then(Value::as_str)
                    && !ids.iter().any(|x| x == id)
                {
                    ids.push(id.to_string());
                }
            }
        }
        let by_id = people(&c.db, &ids).await?;
        let has_more = rows.len() == 40;
        let entries: Vec<Value> = rows
            .into_iter()
            .map(|mut r| {
                let u = r
                    .get("userId")
                    .and_then(Value::as_str)
                    .and_then(|i| by_id.get(i).cloned())
                    .unwrap_or(Value::Null);
                let a = r
                    .get("actorId")
                    .and_then(Value::as_str)
                    .and_then(|i| by_id.get(i).cloned())
                    .unwrap_or(Value::Null);
                r.insert("user".into(), u);
                r.insert("actor".into(), a);
                Value::Object(r)
            })
            .collect();
        Ok(reply(
            &c,
            json!({ "entries": entries, "hasMore": has_more }),
        ))
    }
    .await;
    finish(out, c.counted)
}
