//! Conquistas (`/api/achievements`, achievementsController.js +
//! services/achievements.js `getProgressByType`), iguais ao Node: o
//! catálogo com o progresso de cada uma (secretas bloqueadas viram "???")
//! e a gestão pela staff (listar, criar, editar, apagar). O envio do ícone
//! (`POST /admin/:id/icon`) continua no Node (upload de arquivo).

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
use crate::routes::ctx::{
    err, finish, js_parse_int, js_slice, js_trim, prelude_or_return, server_error, uid,
};
use crate::routes::users::reply;

const RARITIES: [&str; 4] = ["COMMON", "RARE", "EPIC", "LEGENDARY"];
const PROGRESS_TYPES: [&str; 19] = [
    "POSTS_CREATED",
    "POST_UPS_RECEIVED",
    "COMMENTS_CREATED",
    "COMMENT_UPS_RECEIVED",
    "PROFILE_UPS_RECEIVED",
    "FRIENDS_COUNT",
    "ACCOUNT_LEVEL",
    "CARDS_WINS",
    "CARDS_PVP_WINS",
    "CARDS_PACKS",
    "CARDS_COLLECTION",
    "CARDS_FOILS",
    "CARDS_CAMPAIGN",
    "CARDS_FLAWLESS",
    "CARDS_CLUTCH",
    "CARDS_DUO_WINS",
    "CARDS_DRAFT_BEST",
    "CARDS_BOSS_DAMAGE",
    "CARDS_GOLDEN",
];

async fn count(db: &Db, sql: &str, user: &str) -> db::DbResult<i64> {
    Ok(db::scalar::<i64>(db, sql, params![user])
        .await?
        .unwrap_or(0))
}

/// Um número da linha do jogador de cartas (sem linha = 0).
async fn card_player(db: &Db, user: &str, expr: &str) -> db::DbResult<i64> {
    count(
        db,
        &format!("SELECT CAST({expr} AS SIGNED) FROM CardPlayer WHERE userId = ?"),
        user,
    )
    .await
}

/// `getProgressByType(userId, progressType)`.
pub async fn progress_by_type(db: &Db, user: &str, kind: &str) -> db::DbResult<i64> {
    let user_col = |col: &'static str, default: i64| async move {
        let v: Option<Option<i64>> = db::scalar(
            db,
            &format!("SELECT CAST({col} AS SIGNED) FROM `User` WHERE id = ?"),
            params![user],
        )
        .await?;
        // `u?.campo || padrão`: zero (ou sem conta) vira o padrão
        Ok::<i64, db::DbError>(v.flatten().filter(|n| *n != 0).unwrap_or(default))
    };
    match kind {
        "HOUSES_OWNED" => count(db, "SELECT COUNT(*) FROM UserHouse WHERE userId = ?", user).await,
        "FURNITURE_PLACED" => {
            count(db, "SELECT COUNT(*) FROM PlacedFurniture f JOIN UserHouse h ON h.id = f.userHouseId WHERE h.userId = ?", user).await
        }
        "HOUSE_LIKES_RECEIVED" => {
            count(db, "SELECT COUNT(*) FROM HouseLike l JOIN UserHouse h ON h.id = l.userHouseId WHERE h.userId = ?", user).await
        }
        "HOUSE_COMMENTS_RECEIVED" => {
            count(db, "SELECT COUNT(*) FROM HouseComment c JOIN UserHouse h ON h.id = c.userHouseId WHERE h.userId = ?", user).await
        }
        "HOUSE_COMMENTS_GIVEN" => count(db, "SELECT COUNT(*) FROM HouseComment WHERE authorId = ?", user).await,
        "COINS" => user_col("coins", 0).await,
        "GEMS" => user_col("gems", 0).await,
        "POSTS_CREATED" => count(db, "SELECT COUNT(*) FROM Post WHERE authorId = ?", user).await,
        "POST_UPS_RECEIVED" => {
            count(db, "SELECT COUNT(*) FROM PostVote v JOIN Post p ON p.id = v.postId WHERE v.value = 1 AND p.authorId = ?", user).await
        }
        "COMMENTS_CREATED" => count(db, "SELECT COUNT(*) FROM PostComment WHERE authorId = ?", user).await,
        "COMMENT_UPS_RECEIVED" => {
            count(
                db,
                "SELECT COUNT(*) FROM PostCommentVote v JOIN PostComment c ON c.id = v.commentId WHERE v.value = 1 AND c.authorId = ?",
                user,
            )
            .await
        }
        "PROFILE_UPS_RECEIVED" => count(db, "SELECT COUNT(*) FROM ProfileVote WHERE toUserId = ? AND value = 1", user).await,
        "FRIENDS_COUNT" => {
            Ok(db::scalar::<i64>(
                db,
                "SELECT COUNT(*) FROM Friendship WHERE status = 'ACCEPTED' AND (requesterId = ? OR addresseeId = ?)",
                params![user, user],
            )
            .await?
            .unwrap_or(0))
        }
        "ACCOUNT_LEVEL" => user_col("accountLevel", 1).await,
        "DAILY_STREAK" => user_col("dailyStreak", 0).await,
        "TESTIMONIALS_RECEIVED" => {
            count(db, "SELECT COUNT(*) FROM Testimonial WHERE targetId = ? AND status = 'APPROVED'", user).await
        }
        "SCRAPS_RECEIVED" => count(db, "SELECT COUNT(*) FROM Scrap WHERE targetId = ?", user).await,
        "FANS_COUNT" => count(db, "SELECT COUNT(*) FROM Fan WHERE targetId = ?", user).await,
        "PHOTOS_UPLOADED" => count(db, "SELECT COUNT(*) FROM Photo WHERE ownerId = ?", user).await,
        "EMOJIS_CREATED" => count(db, "SELECT COUNT(*) FROM Emoji WHERE createdById = ?", user).await,
        "MESSAGES_SENT" => count(db, "SELECT COUNT(*) FROM Message WHERE authorId = ?", user).await,
        "REACTIONS_GIVEN" => count(db, "SELECT COUNT(*) FROM Reaction WHERE userId = ?", user).await,
        "CARDS_WINS" => card_player(db, user, "wins + pvpWins").await,
        "CARDS_PVP_WINS" => card_player(db, user, "pvpWins").await,
        "CARDS_PACKS" => card_player(db, user, "packsOpened").await,
        "CARDS_COLLECTION" => count(db, "SELECT COUNT(*) FROM UserCard WHERE userId = ? AND quantity > 0", user).await,
        "CARDS_FOILS" => count(db, "SELECT COUNT(*) FROM UserCard WHERE userId = ? AND foil > 0", user).await,
        "CARDS_CAMPAIGN" => card_player(db, user, "campaignStage").await,
        "CARDS_FLAWLESS" => card_player(db, user, "flawlessWins").await,
        "CARDS_CLUTCH" => card_player(db, user, "clutchWins").await,
        "CARDS_DUO_WINS" => card_player(db, user, "duoWins").await,
        "CARDS_DRAFT_BEST" => card_player(db, user, "draftBest").await,
        "CARDS_BOSS_DAMAGE" => card_player(db, user, "bossDamage").await,
        "CARDS_GOLDEN" => count(db, "SELECT COUNT(*) FROM UserCard WHERE userId = ? AND golden > 0", user).await,
        _ => Ok(0),
    }
}

/// Secreta ainda bloqueada: só "???".
fn mask_secret(def: &Map<String, Value>) -> Value {
    let id = def.get("id").and_then(Value::as_str).unwrap_or_default();
    let short: String = id.chars().take(8).collect();
    json!({
        "id": id, "key": format!("secreta_{short}"), "name": "???",
        "description": "Conquista secreta. Continue explorando o Project Club…",
        "iconUrl": null, "rarity": def.get("rarity").cloned().unwrap_or(Value::Null), "progressType": "SECRET",
        "target": 1, "position": def.get("position").cloned().unwrap_or(Value::Null), "enabled": true,
        "hidden": true, "unlocked": false, "unlockedAt": null, "progress": 0,
    })
}

/// `GET /api/achievements`: o catálogo (só as ligadas) com o meu progresso.
pub async fn list(State(state): State<AppState>, parts: Parts, body: Bytes) -> Response {
    let c = prelude_or_return!(state, parts, body, true, None);
    let out = async {
        let me = uid(&c);
        let defs = find_many(
            &c.db,
            "Achievement",
            "WHERE enabled = true ORDER BY position ASC",
            vec![],
        )
        .await?;
        let rows = find_many(&c.db, "UserAchievement", "WHERE userId = ?", params![me]).await?;
        let unlocked: HashMap<String, Value> = rows
            .into_iter()
            .map(|r| {
                let k = r
                    .get("achievementId")
                    .and_then(Value::as_str)
                    .unwrap_or_default()
                    .to_string();
                (k, r.get("unlockedAt").cloned().unwrap_or(Value::Null))
            })
            .collect();
        let mut out = Vec::with_capacity(defs.len());
        for mut def in defs {
            let key = def
                .get("key")
                .and_then(Value::as_str)
                .unwrap_or_default()
                .to_string();
            let at = unlocked.get(&key).filter(|v| !v.is_null()).cloned();
            let hidden = def.get("hidden").and_then(Value::as_bool).unwrap_or(false);
            if hidden && at.is_none() {
                out.push(mask_secret(&def));
                continue;
            }
            let target = def.get("target").and_then(Value::as_i64).unwrap_or(0);
            let progress = if at.is_some() {
                target
            } else {
                let kind = def
                    .get("progressType")
                    .and_then(Value::as_str)
                    .unwrap_or_default()
                    .to_string();
                progress_by_type(&c.db, me, &kind).await?
            };
            def.insert("unlocked".into(), json!(at.is_some()));
            def.insert("unlockedAt".into(), at.unwrap_or(Value::Null));
            def.insert("progress".into(), json!(progress.min(target)));
            out.push(Value::Object(def));
        }
        Ok(reply(&c, json!({ "achievements": out })))
    }
    .await;
    finish(out, c.counted)
}

fn is_staff(c: &crate::routes::ctx::Ctx) -> bool {
    c.user.as_ref().is_some_and(|u| u.is_staff())
}

fn catalog_changed(state: &AppState) {
    node::realtime(
        state,
        vec![Emit::bare(&["community"], "achievement:catalog-update")],
        None,
    );
}

/// `GET /api/achievements/admin` (staff).
pub async fn admin_list(State(state): State<AppState>, parts: Parts, body: Bytes) -> Response {
    let c = prelude_or_return!(state, parts, body, true, None);
    let out = async {
        if !is_staff(&c) {
            return Ok(err(StatusCode::FORBIDDEN, "Sem permissão."));
        }
        let all = find_many(&c.db, "Achievement", "ORDER BY position ASC", vec![]).await?;
        Ok(reply(
            &c,
            json!({ "achievements": all, "progressTypes": PROGRESS_TYPES, "rarities": RARITIES }),
        ))
    }
    .await;
    finish(out, c.counted)
}

/// `x?.trim()` com o x da requisição: `Ok(None)` = vazio/ausente,
/// `Err` = o Node quebrava (não é texto).
fn trimmed(v: Option<&Value>) -> Result<Option<String>, ()> {
    match v {
        None | Some(Value::Null) => Ok(None),
        Some(Value::String(s)) => Ok(Some(js_trim(s).to_string())),
        Some(_) => Err(()),
    }
}

/// `key.trim().toLowerCase().replace(/[^a-z0-9_]/g, '_').slice(0, 40)`
/// (cada unidade UTF-16 fora do permitido vira um `_`).
fn clean_key(k: &str) -> String {
    let lower = k.to_lowercase();
    let mut out = String::new();
    for u in lower.encode_utf16() {
        let ok = matches!(u, 0x61..=0x7a | 0x30..=0x39 | 0x5f);
        out.push(if ok { char::from(u as u8) } else { '_' });
        if out.len() == 40 {
            break;
        }
    }
    out
}

/// `POST /api/achievements/admin` (staff).
pub async fn admin_create(State(state): State<AppState>, parts: Parts, body: Bytes) -> Response {
    let c = prelude_or_return!(state, parts, body, true, None);
    let out = async {
        if !is_staff(&c) {
            return Ok(err(StatusCode::FORBIDDEN, "Sem permissão."));
        }
        let b = &c.body;
        let (Ok(key), Ok(name), Ok(desc)) = (trimmed(b.get("key")), trimmed(b.get("name")), trimmed(b.get("description"))) else {
            return Ok(server_error());
        };
        let (Some(key), Some(name), Some(desc)) = (
            key.filter(|s| !s.is_empty()),
            name.filter(|s| !s.is_empty()),
            desc.filter(|s| !s.is_empty()),
        ) else {
            return Ok(err(StatusCode::BAD_REQUEST, "Preencha chave, nome e descrição."));
        };
        let key = clean_key(&key);
        let Some(kind) = b.get("progressType").and_then(Value::as_str).filter(|k| PROGRESS_TYPES.contains(k)) else {
            return Ok(err(StatusCode::BAD_REQUEST, "Tipo de progresso inválido."));
        };
        let target = js_parse_int(b.get("target"));
        if !target.is_finite() || target < 1.0 {
            return Ok(err(StatusCode::BAD_REQUEST, "Meta inválida."));
        }
        if find_one(&c.db, "Achievement", "WHERE `key` = ?", params![key.as_str()]).await?.is_some() {
            return Ok(err(StatusCode::CONFLICT, "Já existe uma conquista com essa chave."));
        }
        let position: i64 = db::scalar(&c.db, "SELECT COUNT(*) FROM Achievement", vec![]).await?.unwrap_or(0);
        let rarity = b
            .get("rarity")
            .and_then(Value::as_str)
            .filter(|r| RARITIES.contains(r))
            .unwrap_or("COMMON");
        let id = db::new_id();
        db::exec(
            &c.db,
            "INSERT INTO Achievement (id, `key`, name, description, rarity, progressType, target, position, createdAt) \
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)",
            params![
                id.as_str(),
                key.as_str(),
                js_slice(&name, 80),
                js_slice(&desc, 500),
                rarity,
                kind,
                target as i64,
                position,
                db::now()
            ],
        )
        .await?;
        let row = find_one(&c.db, "Achievement", "WHERE id = ?", params![id.as_str()]).await?.unwrap_or_default();
        catalog_changed(&state);
        let mut res = reply(&c, json!({ "achievement": row }));
        *res.status_mut() = StatusCode::CREATED;
        Ok(res)
    }
    .await;
    finish(out, c.counted)
}

fn truthy(v: &Value) -> bool {
    match v {
        Value::Null => false,
        Value::Bool(b) => *b,
        Value::Number(n) => n.as_f64().is_some_and(|f| f != 0.0 && !f.is_nan()),
        Value::String(s) => !s.is_empty(),
        _ => true,
    }
}

/// `PATCH /api/achievements/admin/{id}` (staff).
pub async fn admin_update(
    State(state): State<AppState>,
    Path(id): Path<String>,
    parts: Parts,
    body: Bytes,
) -> Response {
    let c = prelude_or_return!(state, parts, body, true, None);
    let out = async {
        if !is_staff(&c) {
            return Ok(err(StatusCode::FORBIDDEN, "Sem permissão."));
        }
        if find_one(&c.db, "Achievement", "WHERE id = ?", params![id.as_str()])
            .await?
            .is_none()
        {
            return Ok(err(StatusCode::NOT_FOUND, "Conquista não encontrada."));
        }
        let b = &c.body;
        let mut data: Vec<(&str, db::Value)> = Vec::new();
        for (k, max) in [("name", 80), ("description", 500)] {
            if let Some(v) = b.get(k) {
                // `req.body.name.trim()`: não-texto quebra no Node
                let Some(s) = v.as_str() else {
                    return Ok(server_error());
                };
                data.push((k, js_slice(js_trim(s), max).into()));
            }
        }
        if let Some(r) = b
            .get("rarity")
            .and_then(Value::as_str)
            .filter(|r| RARITIES.contains(r))
        {
            data.push(("rarity", r.into()));
        }
        if let Some(p) = b
            .get("progressType")
            .and_then(Value::as_str)
            .filter(|p| PROGRESS_TYPES.contains(p))
        {
            data.push(("progressType", p.into()));
        }
        if b.get("target").is_some() {
            let t = js_parse_int(b.get("target"));
            if t.is_finite() && t >= 1.0 {
                data.push(("target", (t as i64).into()));
            }
        }
        for k in ["enabled", "hidden"] {
            if let Some(v) = b.get(k) {
                data.push((k, truthy(v).into()));
            }
        }
        if matches!(b.get("iconUrl"), Some(Value::Null)) {
            data.push(("iconUrl", db::Value::NULL));
        }
        if !data.is_empty() {
            let sets: Vec<String> = data.iter().map(|(k, _)| format!("`{k}` = ?")).collect();
            let mut p: Vec<db::Value> = data.into_iter().map(|(_, v)| v).collect();
            p.push(id.as_str().into());
            db::exec(
                &c.db,
                &format!("UPDATE Achievement SET {} WHERE id = ?", sets.join(", ")),
                p,
            )
            .await?;
        }
        let row = find_one(&c.db, "Achievement", "WHERE id = ?", params![id.as_str()])
            .await?
            .unwrap_or_default();
        catalog_changed(&state);
        Ok(reply(&c, json!({ "achievement": row })))
    }
    .await;
    finish(out, c.counted)
}

/// `DELETE /api/achievements/admin/{id}` (staff). Quem já desbloqueou
/// continua com o registro (histórico).
pub async fn admin_delete(
    State(state): State<AppState>,
    Path(id): Path<String>,
    parts: Parts,
    body: Bytes,
) -> Response {
    let c = prelude_or_return!(state, parts, body, true, None);
    let out = async {
        if !is_staff(&c) {
            return Ok(err(StatusCode::FORBIDDEN, "Sem permissão."));
        }
        if find_one(&c.db, "Achievement", "WHERE id = ?", params![id.as_str()])
            .await?
            .is_none()
        {
            return Ok(err(StatusCode::NOT_FOUND, "Conquista não encontrada."));
        }
        db::exec(
            &c.db,
            "DELETE FROM Achievement WHERE id = ?",
            params![id.as_str()],
        )
        .await?;
        catalog_changed(&state);
        Ok(reply(&c, json!({ "deleted": true })))
    }
    .await;
    finish(out, c.counted)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn chave_como_no_node() {
        assert_eq!(clean_key("Primeira Vitória!"), "primeira_vit_ria_");
        assert_eq!(clean_key("ok_123"), "ok_123");
        assert_eq!(clean_key("🔥x"), "__x");
        assert_eq!(clean_key(&"a".repeat(50)).len(), 40);
    }
}
