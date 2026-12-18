//! Notificações por canal/categoria (`/api/notification-overrides`,
//! notificationOverrideController.js + services/notificationPrefs.js),
//! iguais ao Node: silenciar (15 min, 1 h, 8 h, 24 h ou pra sempre) e o
//! nível (Todas / Só @menções / Nada / herdar). Sempre da própria pessoa.

use axum::body::Bytes;
use axum::extract::{Path, State};
use axum::http::StatusCode;
use axum::http::request::Parts;
use axum::response::Response;
use chrono::{DateTime, NaiveDateTime, Utc};
use serde_json::{Map, Value, json};

use crate::AppState;
use crate::db::{self, Db};
use crate::node::{self, Emit};
use crate::params;
use crate::perms;
use crate::routes::ctx::{err, finish, prelude_or_return, uid};
use crate::routes::users::reply;

const LEVELS: [&str; 3] = ["ALL", "MENTIONS", "NONE"];
const MUTE_MINUTES: [f64; 4] = [15.0, 60.0, 480.0, 1440.0];
const FIELDS: &str =
    "id, targetKey, channelId, categoryId, level, mutedUntil, muteForever, updatedAt";

fn normalize_level(v: Option<&Value>) -> Option<String> {
    let up = v?.as_str()?.to_uppercase();
    LEVELS.contains(&up.as_str()).then_some(up)
}

/// Uma sobrescrita "vazia" (sem nível e sem silêncio valendo) não guarda nada.
fn is_empty(
    level: Option<&Value>,
    muted_until: Option<&Value>,
    forever: bool,
    now: DateTime<Utc>,
) -> bool {
    let muted = forever
        || muted_until
            .and_then(Value::as_str)
            .and_then(|t| DateTime::parse_from_rfc3339(t).ok())
            .is_some_and(|t| t > now);
    normalize_level(level).is_none() && !muted
}

/// O que mudar: `level` e/ou `mute`. `Err` = mensagem de erro (400).
struct Patch {
    level: Option<Option<String>>,
    mute: Option<(Option<NaiveDateTime>, bool)>,
}

fn parse_body(body: &Value, now: DateTime<Utc>) -> Result<Patch, &'static str> {
    let Value::Object(b) = body else {
        return Err("Corpo inválido.");
    };
    let mut p = Patch {
        level: None,
        mute: None,
    };
    if let Some(v) = b.get("level") {
        if v.is_null() || v.as_str() == Some("DEFAULT") {
            p.level = Some(None);
        } else {
            p.level = Some(Some(
                normalize_level(Some(v)).ok_or("Nível de notificação inválido.")?,
            ));
        }
    }
    if let Some(m) = b.get("mute") {
        p.mute = Some(match m {
            Value::Null | Value::Bool(false) => (None, false),
            Value::Object(o) if o.get("forever") == Some(&Value::Bool(true)) => (None, true),
            Value::Object(o) => match o
                .get("minutes")
                .and_then(Value::as_f64)
                .filter(|n| MUTE_MINUTES.contains(n))
            {
                Some(n) => (
                    Some((now + chrono::Duration::minutes(n as i64)).naive_utc()),
                    false,
                ),
                None => return Err("Duração de silêncio inválida."),
            },
            _ => return Err("Duração de silêncio inválida."),
        });
    }
    if p.level.is_none() && p.mute.is_none() {
        return Err("Nada para alterar.");
    }
    Ok(p)
}

async fn select(db: &Db, user: &str, key: &str) -> db::DbResult<Option<Map<String, Value>>> {
    let row = crate::prisma_json::find_one(
        db,
        "NotificationOverride",
        "WHERE userId = ? AND targetKey = ?",
        params![user, key],
    )
    .await?;
    Ok(row.map(|r| {
        FIELDS
            .split(", ")
            .map(|k| (k.to_string(), r.get(k).cloned().unwrap_or(Value::Null)))
            .collect()
    }))
}

/// `GET /api/notification-overrides`: só as que ainda fazem efeito (as
/// vencidas sem mais nada são apagadas por baixo).
pub async fn list(State(state): State<AppState>, parts: Parts, body: Bytes) -> Response {
    let c = prelude_or_return!(state, parts, body, true, None);
    let out = async {
        let me = uid(&c).to_string();
        let rows = crate::prisma_json::find_many(
            &c.db,
            "NotificationOverride",
            "WHERE userId = ?",
            params![me.as_str()],
        )
        .await?;
        let now = Utc::now();
        let (mut alive, mut dead) = (Vec::new(), Vec::new());
        for r in rows {
            let forever = r
                .get("muteForever")
                .and_then(Value::as_bool)
                .unwrap_or(false);
            if is_empty(r.get("level"), r.get("mutedUntil"), forever, now) {
                dead.push(
                    r.get("id")
                        .and_then(Value::as_str)
                        .unwrap_or_default()
                        .to_string(),
                );
            } else {
                let m: Map<String, Value> = FIELDS
                    .split(", ")
                    .map(|k| (k.to_string(), r.get(k).cloned().unwrap_or(Value::Null)))
                    .collect();
                alive.push(Value::Object(m));
            }
        }
        if !dead.is_empty() {
            let db = c.db.clone();
            tokio::spawn(async move {
                for id in dead {
                    let _ = db::exec(
                        &db,
                        "DELETE FROM NotificationOverride WHERE id = ? AND userId = ?",
                        params![id.as_str(), me.as_str()],
                    )
                    .await;
                }
            });
        }
        Ok(reply(&c, json!({ "overrides": alive })))
    }
    .await;
    finish(out, c.counted)
}

/// `PUT /api/notification-overrides/{channel|category}/{id} { level?, mute? }`.
pub async fn update(
    State(state): State<AppState>,
    Path((kind, id)): Path<(String, String)>,
    parts: Parts,
    body: Bytes,
) -> Response {
    let c = prelude_or_return!(state, parts, body, true, None);
    let out = async {
        if !["channel", "category"].contains(&kind.as_str()) || id.encode_utf16().count() > 64 {
            return Ok(err(StatusCode::BAD_REQUEST, "Alvo inválido."));
        }
        let now = Utc::now();
        let patch = match parse_body(&c.body, now) {
            Ok(p) => p,
            Err(e) => return Ok(err(StatusCode::BAD_REQUEST, e)),
        };
        let me = uid(&c).to_string();
        let (key, channel_id, category_id) = if kind == "channel" {
            if db::first(&c.db, "SELECT id FROM Channel WHERE id = ?", params![id.as_str()]).await?.is_none()
                || !perms::has(perms::effective(&c.db, &me, Some(&id)).await?, perms::VIEW_CHANNEL)
            {
                return Ok(err(StatusCode::NOT_FOUND, "Canal não encontrado."));
            }
            (format!("ch:{id}"), Some(id.clone()), None)
        } else {
            if db::first(&c.db, "SELECT id FROM Category WHERE id = ?", params![id.as_str()]).await?.is_none() {
                return Ok(err(StatusCode::NOT_FOUND, "Categoria não encontrada."));
            }
            (format!("cat:{id}"), None, Some(id.clone()))
        };
        let existing = select(&c.db, &me, &key).await?;
        // `merged = { padrão, ...existente, ...mudança }`
        let cur_level = existing.as_ref().and_then(|e| e.get("level").cloned()).unwrap_or(Value::Null);
        let cur_until = existing.as_ref().and_then(|e| e.get("mutedUntil").cloned()).unwrap_or(Value::Null);
        let cur_forever = existing
            .as_ref()
            .and_then(|e| e.get("muteForever").and_then(Value::as_bool))
            .unwrap_or(false);
        let level = match &patch.level {
            Some(l) => json!(l),
            None => cur_level,
        };
        let (until, forever) = match &patch.mute {
            Some((u, f)) => (json!(u.map(db::iso)), *f),
            None => (cur_until, cur_forever),
        };
        let mut override_v = Value::Null;
        if is_empty(Some(&level), Some(&until), forever, now) {
            if existing.is_some() {
                db::exec(&c.db, "DELETE FROM NotificationOverride WHERE userId = ? AND targetKey = ?", params![me.as_str(), key.as_str()]).await?;
            }
        } else {
            let ts = db::now();
            let until_naive = until
                .as_str()
                .and_then(|t| DateTime::parse_from_rfc3339(t).ok())
                .map(|d| d.naive_utc());
            if existing.is_some() {
                // `update: parsed.data` — só o que mudou
                let mut sets: Vec<&str> = Vec::new();
                let mut p: Vec<db::Value> = Vec::new();
                if let Some(l) = &patch.level {
                    sets.push("level = ?");
                    p.push(l.clone().into());
                }
                if let Some((u, f)) = &patch.mute {
                    sets.push("mutedUntil = ?");
                    p.push((*u).into());
                    sets.push("muteForever = ?");
                    p.push((*f).into());
                }
                sets.push("updatedAt = ?");
                p.push(ts.into());
                p.push(me.as_str().into());
                p.push(key.as_str().into());
                db::exec(
                    &c.db,
                    &format!("UPDATE NotificationOverride SET {} WHERE userId = ? AND targetKey = ?", sets.join(", ")),
                    p,
                )
                .await?;
            } else {
                db::exec(
                    &c.db,
                    "INSERT INTO NotificationOverride (id, userId, targetKey, channelId, categoryId, level, mutedUntil, muteForever, createdAt, updatedAt) \
                     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
                    params![
                        db::new_id(),
                        me.as_str(),
                        key.as_str(),
                        channel_id,
                        category_id,
                        level.as_str().map(str::to_string),
                        until_naive,
                        forever,
                        ts,
                        ts
                    ],
                )
                .await?;
            }
            override_v = select(&c.db, &me, &key).await?.map(Value::Object).unwrap_or(Value::Null);
        }
        let payload = json!({ "targetKey": key, "override": override_v });
        let room = format!("user:{me}");
        node::realtime(&state, vec![Emit::to(&[room.as_str()], "notification-override:update", payload.clone())], None);
        Ok(reply(&c, payload))
    }
    .await;
    finish(out, c.counted)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn corpo_como_no_node() {
        let now = Utc::now();
        assert_eq!(
            parse_body(&json!({}), now).err(),
            Some("Nada para alterar.")
        );
        assert_eq!(
            parse_body(&json!({ "level": "todas" }), now).err(),
            Some("Nível de notificação inválido.")
        );
        assert_eq!(
            parse_body(&json!({ "mute": { "minutes": 7 } }), now).err(),
            Some("Duração de silêncio inválida.")
        );
        assert_eq!(
            parse_body(&json!({ "mute": true }), now).err(),
            Some("Duração de silêncio inválida.")
        );
        let p = parse_body(
            &json!({ "level": "mentions", "mute": { "minutes": 60 } }),
            now,
        )
        .unwrap();
        assert_eq!(p.level, Some(Some("MENTIONS".into())));
        assert!(p.mute.unwrap().0.is_some());
        assert_eq!(
            parse_body(&json!({ "level": "DEFAULT" }), now)
                .unwrap()
                .level,
            Some(None)
        );
        assert!(
            parse_body(&json!({ "mute": { "forever": true } }), now)
                .unwrap()
                .mute
                .unwrap()
                .1
        );
    }
}
