//! Exclusivos de assinante do perfil (userController.js), iguais ao Node:
//!
//! - `PATCH /api/users/me/call-tile`: o quadradinho da call (fundo, nome
//!   estilizado, moldura, escurecer, cor ao falar e cor da moldura).
//! - Armário (`/api/users/me/wardrobe`): até 6 gavetas com uma cópia da
//!   aparência do perfil; "vestir" copia de volta, conferindo se a pessoa
//!   ainda tem os itens da Loja.
//!
//! O envio da imagem do quadradinho (`POST /me/call-tile/image`) continua
//! no Node (upload de arquivo).

use axum::body::Bytes;
use axum::extract::{Path, State};
use axum::http::StatusCode;
use axum::http::request::Parts;
use axum::response::Response;
use serde_json::{Map, Value, json};

use crate::AppState;
use crate::db::{self, Db};
use crate::js;
use crate::node;
use crate::params;
use crate::prisma_json::find_one;
use crate::routes::ctx::{
    err, finish, js_slice, js_to_number, js_to_string, prelude_or_return, server_error, uid,
};
use crate::routes::users::{reply, update_self_data, user_update_emits};

/// `requireVip`: só Assinante e Super Assinante.
async fn require_vip(db: &Db, user: &str) -> db::DbResult<Option<Response>> {
    let tier: Option<String> = db::scalar(
        db,
        "SELECT supporterTier FROM `User` WHERE id = ?",
        params![user],
    )
    .await?;
    Ok(match tier.as_deref() {
        Some("SUBSCRIBER" | "SUPER") => None,
        _ => Some(err(
            StatusCode::FORBIDDEN,
            "Isso é exclusivo para assinantes.",
        )),
    })
}

/// Verdadeiro/falso do JavaScript pra um valor de JSON.
fn truthy(v: &Value) -> bool {
    match v {
        Value::Null => false,
        Value::Bool(b) => *b,
        Value::Number(n) => n.as_f64().is_some_and(|f| f != 0.0 && !f.is_nan()),
        Value::String(s) => !s.is_empty(),
        _ => true,
    }
}

// ------------------------------------------------------------ quadradinho

const CALL_TILE_BG: [&str; 4] = ["banner", "image", "color", "plain"];
const CALL_TILE_FRAMES: [&str; 4] = ["none", "glow", "neon", "gold"];

/// `readCallTile`: aceita o formato curto `{b,n,f,r,d,w,c}` e o antigo `{bg,name}`.
fn read_call_tile(raw: Option<&str>) -> Map<String, Value> {
    let v = js::parse(raw.filter(|r| !r.is_empty()).unwrap_or("{}"))
        .filter(Value::is_object)
        .unwrap_or_else(|| json!({}));
    let pick = |a: &str, b: Option<&str>| {
        v.get(a)
            .filter(|x| !x.is_null())
            .or_else(|| b.and_then(|b| v.get(b)))
            .cloned()
    };
    let mut out = Map::new();
    for (k, val) in [
        ("bg", pick("b", Some("bg"))),
        ("name", pick("n", Some("name"))),
        ("frame", pick("f", None)),
        ("ring", pick("r", None)),
        ("dim", pick("d", None)),
        ("wave", pick("w", None)),
        ("frameColor", pick("c", None)),
    ] {
        if let Some(val) = val {
            out.insert(k.into(), val);
        }
    }
    out
}

/// `hex(v)`: só `#rrggbb`.
fn hex(v: Option<&Value>) -> Option<String> {
    let s = v?.as_str()?;
    let ok = s.len() == 7 && s.starts_with('#') && s[1..].bytes().all(|b| b.is_ascii_hexdigit());
    ok.then(|| s.to_string())
}

/// O texto curto que vai em `callTileStyle` (só o que foge do padrão).
fn call_tile_json(cur: Option<&str>, patch: &Map<String, Value>) -> String {
    let mut p = read_call_tile(cur);
    for (k, v) in patch {
        p.insert(k.clone(), v.clone());
    }
    let mut out = Map::new();
    let bg = p
        .get("bg")
        .and_then(Value::as_str)
        .filter(|b| CALL_TILE_BG.contains(b))
        .unwrap_or("banner");
    if bg != "banner" {
        out.insert("b".into(), json!(bg));
    }
    if matches!(p.get("name"), Some(Value::Bool(false)))
        || p.get("name").and_then(Value::as_f64) == Some(0.0)
    {
        out.insert("n".into(), json!(0));
    }
    let frame = p
        .get("frame")
        .and_then(Value::as_str)
        .filter(|f| CALL_TILE_FRAMES.contains(f))
        .unwrap_or("none");
    if frame != "none" {
        out.insert("f".into(), json!(frame));
    }
    if p.get("dim").is_some_and(truthy) {
        out.insert("d".into(), json!(1));
    }
    let wave = if patch.contains_key("wave") {
        hex(p.get("wave"))
    } else {
        hex(p.get("wave")).or_else(|| hex(p.get("ring")))
    };
    if let Some(w) = wave {
        out.insert("w".into(), json!(w));
    }
    if let Some(c) = hex(p.get("frameColor")) {
        out.insert("c".into(), json!(c));
    }
    Value::Object(out).to_string()
}

/// `PATCH /api/users/me/call-tile`.
pub async fn set_call_tile(State(state): State<AppState>, parts: Parts, body: Bytes) -> Response {
    let c = prelude_or_return!(state, parts, body, true, None);
    let out = async {
        let me = uid(&c).to_string();
        if let Some(r) = require_vip(&c.db, &me).await? {
            return Ok(r);
        }
        let mut patch = Map::new();
        if let Value::Object(b) = &c.body {
            for k in ["bg", "name", "frame", "ring", "dim", "wave", "frameColor"] {
                if let Some(v) = b.get(k) {
                    patch.insert(k.into(), v.clone());
                }
            }
        }
        let cur: Option<Option<String>> = db::scalar(
            &c.db,
            "SELECT callTileStyle FROM `User` WHERE id = ?",
            params![me.as_str()],
        )
        .await?;
        let style = call_tile_json(cur.flatten().as_deref(), &patch);
        let user =
            update_self_data(&c.db, &me, vec![("callTileStyle".into(), style.into())]).await?;
        node::realtime(&state, user_update_emits(&user), None);
        Ok(reply(&c, json!({ "user": user })))
    }
    .await;
    finish(out, c.counted)
}

// ------------------------------------------------------------------- armário

const WARDROBE_SLOTS: i64 = 6;
const WARDROBE_FIELDS: [&str; 26] = [
    "avatarUrl",
    "bannerUrl",
    "miniProfileBannerUrl",
    "bannerFraming",
    "miniProfileBannerFraming",
    "bio",
    "pronouns",
    "profileColor",
    "miniProfileColor",
    "statusBubbleColor",
    "profileNameFont",
    "profileNameEffect",
    "profileNameColor",
    "profileNameColor2",
    "profileNameColors",
    "profileFont",
    "profileStyle",
    "avatarDecoration",
    "profileEffect",
    "profileSectionOrder",
    "selectedPendantId",
    "customPendantUrl",
    "idCardUrl",
    "idCardFraming",
    "callTileStyle",
    "callTileImage",
];

/// `wardrobeSlot`: `Number(slot)` inteiro de 1 a 6.
fn slot_of(raw: &str) -> Option<i64> {
    let n = js_to_number(Some(&Value::String(raw.to_string())));
    (n.fract() == 0.0 && (1.0..=WARDROBE_SLOTS as f64).contains(&n)).then_some(n as i64)
}

/// `String(x || '').replace(/\s+/g, ' ').trim().slice(0, 40)`.
fn clean_name(v: Option<&Value>) -> String {
    let raw = match v {
        Some(x) if truthy(x) => js_to_string(x),
        _ => String::new(),
    };
    let is_space = |c: char| c.is_whitespace() || c == '\u{feff}';
    let mut out = String::with_capacity(raw.len());
    let mut in_space = false;
    for ch in raw.chars() {
        if is_space(ch) {
            if !in_space {
                out.push(' ');
            }
            in_space = true;
        } else {
            out.push(ch);
            in_space = false;
        }
    }
    js_slice(out.trim_matches(' '), 40)
}

/// `wardrobeView`: a gaveta com só o que a prévia precisa.
fn wardrobe_view(row: &Map<String, Value>) -> Value {
    let d = row
        .get("data")
        .and_then(Value::as_str)
        .and_then(js::parse)
        .filter(Value::is_object)
        .unwrap_or_else(|| json!({}));
    let or_null = |k: &str| {
        d.get(k)
            .filter(|v| truthy(v))
            .cloned()
            .unwrap_or(Value::Null)
    };
    let mut preview = Map::new();
    for k in ["avatarUrl", "bannerUrl", "profileColor", "profileStyle"] {
        preview.insert(k.into(), or_null(k));
    }
    for k in [
        "profileNameFont",
        "profileNameEffect",
        "profileNameColor",
        "profileNameColor2",
        "profileNameColors",
    ] {
        if let Some(v) = d.get(k) {
            preview.insert(k.into(), v.clone());
        }
    }
    preview.insert("profileFont".into(), or_null("profileFont"));
    preview.insert("avatarDecoration".into(), or_null("avatarDecoration"));
    json!({
        "slot": row.get("slot").cloned().unwrap_or(Value::Null),
        "name": row.get("name").cloned().unwrap_or(Value::Null),
        "updatedAt": row.get("updatedAt").cloned().unwrap_or(Value::Null),
        "preview": preview,
    })
}

async fn slot_row(db: &Db, user: &str, slot: i64) -> db::DbResult<Option<Map<String, Value>>> {
    find_one(
        db,
        "ProfileWardrobe",
        "WHERE userId = ? AND slot = ?",
        params![user, slot],
    )
    .await
}

/// Começo comum das rotas da gaveta: assinante e gaveta válida.
async fn guard(db: &Db, me: &str, slot: &str) -> db::DbResult<Result<i64, Response>> {
    if let Some(r) = require_vip(db, me).await? {
        return Ok(Err(r));
    }
    Ok(slot_of(slot).ok_or_else(|| err(StatusCode::BAD_REQUEST, "Gaveta inválida.")))
}

/// `GET /api/users/me/wardrobe`.
pub async fn list(State(state): State<AppState>, parts: Parts, body: Bytes) -> Response {
    let c = prelude_or_return!(state, parts, body, true, None);
    let out = async {
        let me = uid(&c);
        if let Some(r) = require_vip(&c.db, me).await? {
            return Ok(r);
        }
        let rows = crate::prisma_json::find_many(
            &c.db,
            "ProfileWardrobe",
            "WHERE userId = ? ORDER BY slot ASC",
            params![me],
        )
        .await?;
        let items: Vec<Value> = rows.iter().map(wardrobe_view).collect();
        Ok(reply(
            &c,
            json!({ "slots": WARDROBE_SLOTS, "items": items }),
        ))
    }
    .await;
    finish(out, c.counted)
}

/// `PUT /api/users/me/wardrobe/{slot} { name? }`: guarda a aparência atual.
pub async fn save(
    State(state): State<AppState>,
    Path(slot): Path<String>,
    parts: Parts,
    body: Bytes,
) -> Response {
    let c = prelude_or_return!(state, parts, body, true, None);
    let out = async {
        let me = uid(&c).to_string();
        let slot = match guard(&c.db, &me, &slot).await? {
            Ok(s) => s,
            Err(r) => return Ok(r),
        };
        let Some(row) = find_one(&c.db, "User", "WHERE id = ?", params![me.as_str()]).await? else {
            return Ok(server_error());
        };
        let mut snap = Map::new();
        for f in WARDROBE_FIELDS {
            snap.insert(f.into(), row.get(f).cloned().unwrap_or(Value::Null));
        }
        let mut name = clean_name(c.body.get("name"));
        if name.is_empty() {
            name = format!("Visual {slot}");
        }
        let data = Value::Object(snap).to_string();
        let now = db::now();
        db::exec(
            &c.db,
            "INSERT INTO ProfileWardrobe (id, userId, slot, name, data, updatedAt, createdAt) VALUES (?, ?, ?, ?, ?, ?, ?) \
             ON DUPLICATE KEY UPDATE name = VALUES(name), data = VALUES(data), updatedAt = VALUES(updatedAt)",
            params![db::new_id(), me.as_str(), slot, name.as_str(), data.as_str(), now, now],
        )
        .await?;
        let row = slot_row(&c.db, &me, slot).await?.unwrap_or_default();
        Ok(reply(&c, json!({ "item": wardrobe_view(&row) })))
    }
    .await;
    finish(out, c.counted)
}

/// `PATCH /api/users/me/wardrobe/{slot} { name }`.
pub async fn rename(
    State(state): State<AppState>,
    Path(slot): Path<String>,
    parts: Parts,
    body: Bytes,
) -> Response {
    let c = prelude_or_return!(state, parts, body, true, None);
    let out = async {
        let me = uid(&c).to_string();
        let slot = match guard(&c.db, &me, &slot).await? {
            Ok(s) => s,
            Err(r) => return Ok(r),
        };
        let name = clean_name(c.body.get("name"));
        if name.is_empty() {
            return Ok(err(StatusCode::BAD_REQUEST, "Dê um nome."));
        }
        if slot_row(&c.db, &me, slot).await?.is_none() {
            return Ok(err(StatusCode::NOT_FOUND, "Gaveta vazia."));
        }
        db::exec(
            &c.db,
            "UPDATE ProfileWardrobe SET name = ?, updatedAt = ? WHERE userId = ? AND slot = ?",
            params![name.as_str(), db::now(), me.as_str(), slot],
        )
        .await?;
        Ok(reply(&c, json!({ "ok": true, "name": name })))
    }
    .await;
    finish(out, c.counted)
}

/// `DELETE /api/users/me/wardrobe/{slot}`.
pub async fn clear(
    State(state): State<AppState>,
    Path(slot): Path<String>,
    parts: Parts,
    body: Bytes,
) -> Response {
    let c = prelude_or_return!(state, parts, body, true, None);
    let out = async {
        let me = uid(&c).to_string();
        let slot = match guard(&c.db, &me, &slot).await? {
            Ok(s) => s,
            Err(r) => return Ok(r),
        };
        db::exec(
            &c.db,
            "DELETE FROM ProfileWardrobe WHERE userId = ? AND slot = ?",
            params![me.as_str(), slot],
        )
        .await?;
        Ok(reply(&c, json!({ "ok": true })))
    }
    .await;
    finish(out, c.counted)
}

/// `JSON.parse(raw || 'null')?.id || null`.
fn json_id(v: Option<&Value>) -> Option<String> {
    let raw = v.and_then(Value::as_str).filter(|s| !s.is_empty())?;
    js::parse(raw)?
        .get("id")
        .filter(|x| truthy(x))
        .map(js_to_string)
}

/// "Ainda vale": sem validade ou com validade no futuro.
const VALID: &str = "(expiresAt IS NULL OR expiresAt > UTC_TIMESTAMP(3))";

async fn exists(db: &Db, sql: &str, p: Vec<db::Value>) -> db::DbResult<bool> {
    Ok(db::first(db, sql, p).await?.is_some())
}

/// `POST /api/users/me/wardrobe/{slot}/apply`: "vestir" a gaveta.
pub async fn apply(
    State(state): State<AppState>,
    Path(slot): Path<String>,
    parts: Parts,
    body: Bytes,
) -> Response {
    let c = prelude_or_return!(state, parts, body, true, None);
    let out = async {
        let me = uid(&c).to_string();
        let slot = match guard(&c.db, &me, &slot).await? {
            Ok(s) => s,
            Err(r) => return Ok(r),
        };
        let Some(row) = slot_row(&c.db, &me, slot).await? else {
            return Ok(err(StatusCode::NOT_FOUND, "Gaveta vazia."));
        };
        let d = row
            .get("data")
            .and_then(Value::as_str)
            .and_then(js::parse)
            .filter(Value::is_object)
            .unwrap_or_else(|| json!({}));
        let mut data: Vec<(String, Value)> = WARDROBE_FIELDS
            .iter()
            .filter_map(|f| d.get(*f).map(|v| (f.to_string(), v.clone())))
            .collect();
        let get = |data: &Vec<(String, Value)>, k: &str| data.iter().find(|(f, _)| f == k).map(|(_, v)| v.clone());
        let db = &c.db;
        let mut skipped: Vec<&str> = Vec::new();
        let mut skip = |data: &mut Vec<(String, Value)>, f: &str, label: &'static str| {
            data.retain(|(k, _)| k != f);
            skipped.push(label);
        };
        let owns_shop = |cond: &'static str, v: String| {
            let me = me.clone();
            async move {
                exists(
                    db,
                    &format!(
                        "SELECT u.id FROM UserShopItem u JOIN ShopItem i ON i.id = u.itemId WHERE u.userId = ? AND (u.expiresAt IS NULL OR u.expiresAt > UTC_TIMESTAMP(3)) AND i.{cond} = ? LIMIT 1"
                    ),
                    params![me.as_str(), v.as_str()],
                )
                .await
            }
        };

        if let Some(font) = get(&data, "profileFont").filter(truthy) {
            let ok = match json_id(Some(&font)) {
                Some(id) => owns_shop("id", id).await?,
                None => false,
            };
            if !ok {
                skip(&mut data, "profileFont", "fonte");
            }
        }
        if let Some(style) = get(&data, "profileStyle").filter(truthy) {
            let key = format!("style:{}", js_to_string(&style));
            let item: Option<String> = db::scalar(
                db,
                "SELECT id FROM ShopItem WHERE kind = 'STYLE' AND `key` = ? LIMIT 1",
                params![key.as_str()],
            )
            .await?;
            if let Some(item) = item
                && !owns_shop("id", item).await?
            {
                skip(&mut data, "profileStyle", "estilo de perfil");
            }
        }
        let effect = get(&data, "profileNameEffect").filter(truthy).map(|v| js_to_string(&v));
        if let Some(fx) = effect.filter(|e| e.starts_with("FX_")) {
            let key = format!("textfx:{}", fx[3..].to_lowercase());
            if !owns_shop("`key`", key).await? {
                skip(&mut data, "profileNameEffect", "efeito de texto");
            }
        }
        if let Some(deco) = get(&data, "avatarDecoration").filter(truthy) {
            let ok = match json_id(Some(&deco)) {
                Some(id) => {
                    exists(
                        db,
                        &format!("SELECT id FROM UserAvatarDecoration WHERE userId = ? AND decorationId = ? AND {VALID} LIMIT 1"),
                        params![me.as_str(), id.as_str()],
                    )
                    .await?
                }
                None => false,
            };
            if !ok {
                skip(&mut data, "avatarDecoration", "decoração");
            }
        }
        if let Some(fx) = get(&data, "profileEffect").filter(truthy) {
            let ok = match json_id(Some(&fx)) {
                Some(id) => {
                    exists(
                        db,
                        &format!("SELECT id FROM UserProfileEffect WHERE userId = ? AND effectId = ? AND {VALID} LIMIT 1"),
                        params![me.as_str(), id.as_str()],
                    )
                    .await?
                }
                None => false,
            };
            if !ok {
                skip(&mut data, "profileEffect", "efeito de perfil");
            }
        }
        if let Some(p) = get(&data, "selectedPendantId").filter(truthy) {
            let id = js_to_string(&p);
            if !exists(db, "SELECT id FROM Pendant WHERE id = ?", params![id.as_str()]).await? {
                skip(&mut data, "selectedPendantId", "pingente");
            }
        }

        // O Prisma recusa (500) campo de texto com outro tipo.
        let mut sets: Vec<(String, db::Value)> = Vec::with_capacity(data.len());
        for (k, v) in data {
            match v {
                Value::String(s) => sets.push((k, s.into())),
                Value::Null => sets.push((k, db::Value::NULL)),
                _ => return Ok(server_error()),
            }
        }
        let user = update_self_data(db, &me, sets).await?;
        node::realtime(&state, user_update_emits(&user), None);
        Ok(reply(&c, json!({ "user": user, "skipped": skipped })))
    }
    .await;
    finish(out, c.counted)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn quadradinho_curto_como_no_node() {
        let p = |v: Value| v.as_object().unwrap().clone();
        assert_eq!(call_tile_json(None, &p(json!({}))), "{}");
        assert_eq!(
            call_tile_json(
                None,
                &p(
                    json!({ "bg": "image", "name": false, "frame": "neon", "dim": 1, "wave": "#AABBCC", "frameColor": "#112233" })
                )
            ),
            r##"{"b":"image","n":0,"f":"neon","d":1,"w":"#AABBCC","c":"#112233"}"##
        );
        // formato antigo e "r" (contorno antigo) vira "w"
        assert_eq!(
            call_tile_json(Some(r##"{"bg":"plain","r":"#000000"}"##), &p(json!({}))),
            r##"{"b":"plain","w":"#000000"}"##
        );
        // mandar "wave" vazio apaga a cor, mesmo com "r" antigo
        assert_eq!(
            call_tile_json(Some(r##"{"r":"#000000"}"##), &p(json!({ "wave": "" }))),
            "{}"
        );
        assert_eq!(
            call_tile_json(
                None,
                &p(json!({ "bg": "xx", "frame": "rainbow", "wave": "red" }))
            ),
            "{}"
        );
    }

    #[test]
    fn gaveta_e_nome() {
        assert_eq!(slot_of("1"), Some(1));
        assert_eq!(slot_of(" 6 "), Some(6));
        assert_eq!(slot_of("2.0"), Some(2));
        assert_eq!(slot_of("7"), None);
        assert_eq!(slot_of("0"), None);
        assert_eq!(slot_of("1.5"), None);
        assert_eq!(slot_of("abc"), None);
        assert_eq!(
            clean_name(Some(&json!("  Meu   visual \n de festa "))),
            "Meu visual de festa"
        );
        assert_eq!(clean_name(Some(&json!(5))), "5");
        assert_eq!(clean_name(None), "");
        assert_eq!(json_id(Some(&json!(r#"{"id":"abc"}"#))), Some("abc".into()));
        assert_eq!(json_id(Some(&json!("quebrado"))), None);
    }
}
