//! Mascote pinguim do perfil (`/api/pets`, routes/pets.js + services/pet.js),
//! igual ao Node: estágios (filhote → lendário, nunca "desevolui"), cuidado
//! uma vez por dia (dia de Brasília) com sequência, acessórios comprados com
//! moedas (um por espaço) e o pinguim dos outros só pra ver.

use axum::body::Bytes;
use axum::extract::{Path, State};
use axum::http::StatusCode;
use axum::http::request::Parts;
use axum::response::Response;
use chrono::{DateTime, Utc};
use serde_json::{Map, Value, json};
use std::sync::LazyLock;

use crate::AppState;
use crate::auth::error;
use crate::db::{self, Db};
use crate::node;
use crate::params;
use crate::prisma_json::find_one;
use crate::routes::ctx::{finish, js_slice, js_trim, prelude_or_return, uid};
use crate::routes::users::reply;

struct Stage {
    key: &'static str,
    label: &'static str,
    min: i64,
}
const STAGES: [Stage; 4] = [
    Stage {
        key: "filhote",
        label: "Filhote",
        min: 0,
    },
    Stage {
        key: "jovem",
        label: "Jovem",
        min: 150,
    },
    Stage {
        key: "adulto",
        label: "Adulto",
        min: 500,
    },
    Stage {
        key: "lendario",
        label: "Lendário",
        min: 1200,
    },
];
const LEVEL_WEIGHT: i64 = 20;
const CARE_PET_XP: i64 = 15;
const CARE_STREAK_BONUS: i64 = 3;
const CARE_STREAK_CAP: i64 = 7;
const CARE_ACCOUNT_XP: i64 = 10;
const COLORS: [&str; 8] = [
    "blue", "red", "green", "yellow", "pink", "purple", "orange", "black",
];
const SLOTS: [&str; 4] = ["cabeca", "rosto", "pescoco", "mao"];

struct Acc {
    id: &'static str,
    name: &'static str,
    slot: &'static str,
    price: i64,
    min_stage: usize,
}
const ACCESSORIES: [Acc; 11] = [
    Acc {
        id: "gorro",
        name: "Gorro de lã",
        slot: "cabeca",
        price: 60,
        min_stage: 0,
    },
    Acc {
        id: "laco",
        name: "Laço",
        slot: "cabeca",
        price: 50,
        min_stage: 0,
    },
    Acc {
        id: "fone",
        name: "Fone de ouvido",
        slot: "cabeca",
        price: 140,
        min_stage: 1,
    },
    Acc {
        id: "cartola",
        name: "Cartola",
        slot: "cabeca",
        price: 220,
        min_stage: 2,
    },
    Acc {
        id: "coroa",
        name: "Coroa",
        slot: "cabeca",
        price: 600,
        min_stage: 3,
    },
    Acc {
        id: "oculos",
        name: "Óculos redondos",
        slot: "rosto",
        price: 80,
        min_stage: 0,
    },
    Acc {
        id: "oculos-sol",
        name: "Óculos escuros",
        slot: "rosto",
        price: 120,
        min_stage: 1,
    },
    Acc {
        id: "cachecol",
        name: "Cachecol",
        slot: "pescoco",
        price: 70,
        min_stage: 0,
    },
    Acc {
        id: "gravata",
        name: "Gravata-borboleta",
        slot: "pescoco",
        price: 90,
        min_stage: 1,
    },
    Acc {
        id: "peixe",
        name: "Peixinho",
        slot: "mao",
        price: 40,
        min_stage: 0,
    },
    Acc {
        id: "balao",
        name: "Balão",
        slot: "mao",
        price: 100,
        min_stage: 1,
    },
];

fn acc(id: &str) -> Option<&'static Acc> {
    ACCESSORIES.iter().find(|a| a.id == id)
}

fn fail(status: u16, msg: &str, code: &str) -> Response {
    error(
        StatusCode::from_u16(status).unwrap_or(StatusCode::BAD_REQUEST),
        json!({ "error": msg, "code": code }),
    )
}

fn day_key(now: DateTime<Utc>) -> String {
    now.with_timezone(&chrono_tz::America::Sao_Paulo)
        .format("%Y-%m-%d")
        .to_string()
}
fn prev_day_key(now: DateTime<Utc>) -> String {
    day_key(now - chrono::Duration::milliseconds(86_400_000))
}

fn int(v: Option<&Value>) -> i64 {
    v.and_then(Value::as_f64)
        .map(|f| f.trunc() as i64)
        .unwrap_or(0)
}
fn text(v: Option<&Value>) -> Option<&str> {
    v.and_then(Value::as_str)
}

fn pet_score(xp: i64, level: i64) -> i64 {
    xp.max(0) + level.max(0) * LEVEL_WEIGHT
}
fn stage_for(score: i64) -> usize {
    STAGES.iter().rposition(|s| score >= s.min).unwrap_or(0)
}
fn resolve_stage(stored: i64, score: i64) -> usize {
    (stored.clamp(0, STAGES.len() as i64 - 1) as usize).max(stage_for(score))
}

fn next_stage(stage: usize, score: i64) -> Value {
    let Some(next) = STAGES.get(stage + 1) else {
        return Value::Null;
    };
    let cur = &STAGES[stage];
    let span = (next.min - cur.min).max(1) as f64;
    let pct = ((((score - cur.min) as f64 / span) * 100.0) + 0.5)
        .floor()
        .clamp(0.0, 100.0);
    json!({ "key": next.key, "label": next.label, "minScore": next.min, "missing": (next.min - score).max(0), "progress": pct as i64 })
}

fn mood(last: Option<&str>, now: DateTime<Utc>) -> &'static str {
    let Some(t) = last.and_then(|t| DateTime::parse_from_rfc3339(t).ok()) else {
        return "carente";
    };
    let hours = (now.timestamp_millis() - t.timestamp_millis()) as f64 / 3_600_000.0;
    if hours < 24.0 {
        "feliz"
    } else if hours < 72.0 {
        "tranquilo"
    } else {
        "carente"
    }
}

/// `parseEquipped`: só acessórios que existem e no espaço certo.
fn parse_equipped(raw: Option<&str>) -> Map<String, Value> {
    let mut out = Map::new();
    let Some(Value::Object(obj)) = raw
        .filter(|r| !r.is_empty())
        .and_then(|r| serde_json::from_str(r).ok())
    else {
        return out;
    };
    for slot in SLOTS {
        if let Some(id) = obj.get(slot).and_then(Value::as_str)
            && acc(id).is_some_and(|a| a.slot == slot)
        {
            out.insert(slot.into(), json!(id));
        }
    }
    out
}

static NAME_BAD: LazyLock<regex::Regex> =
    LazyLock::new(|| regex::Regex::new(r"[^\p{L}\p{N} _-]+").expect("regex"));
static SPACES: LazyLock<regex::Regex> = LazyLock::new(|| regex::Regex::new(r"\s+").expect("regex"));

/// `sanitizePetName`: letras, números, espaço, _ e -; 2 a 20 caracteres.
fn sanitize_name(raw: &str) -> Option<String> {
    let a = NAME_BAD.replace_all(raw, "");
    let b = SPACES.replace_all(&a, " ");
    let name = js_trim(&js_slice(js_trim(&b), 20)).to_string();
    (name.encode_utf16().count() >= 2).then_some(name)
}

struct Ctx {
    level: i64,
    coins: i64,
    owned: Vec<String>,
}

async fn load_ctx(db: &Db, user: &str) -> db::DbResult<Ctx> {
    let u = db::first(
        db,
        "SELECT accountLevel, coins FROM User WHERE id = ?",
        params![user],
    )
    .await?;
    let owned: Vec<String> = db::column(
        db,
        "SELECT accessoryId FROM PetAccessoryOwned WHERE userId = ? ORDER BY createdAt ASC, accessoryId ASC",
        params![user],
    )
    .await?;
    let (level, coins) = match u {
        Some(r) => (
            db::get::<i64>(&r, "accountLevel")?,
            db::get::<i64>(&r, "coins")?,
        ),
        None => (1, 0),
    };
    Ok(Ctx {
        level: if level == 0 { 1 } else { level },
        coins,
        owned,
    })
}

/// `shapePet` (com `owned`; o público tira).
fn shape(
    row: &Map<String, Value>,
    level: i64,
    owned: &[String],
    now: DateTime<Utc>,
) -> (Map<String, Value>, usize) {
    let xp = int(row.get("xp"));
    let score = pet_score(xp, level);
    let stage = resolve_stage(int(row.get("stage")), score);
    let today = day_key(now);
    let last_day = text(row.get("lastCareDay"));
    let color = text(row.get("color"))
        .filter(|c| COLORS.contains(c))
        .unwrap_or("blue");
    let streak = if last_day == Some(today.as_str()) || last_day == Some(prev_day_key(now).as_str())
    {
        row.get("streak").cloned().unwrap_or(json!(0))
    } else {
        json!(0)
    };
    let v = json!({
        "userId": row.get("userId"),
        "name": row.get("name"),
        "color": color,
        "stage": stage, "stageKey": STAGES[stage].key, "stageLabel": STAGES[stage].label,
        "xp": row.get("xp"), "score": score, "next": next_stage(stage, score),
        "streak": streak,
        "bestStreak": row.get("bestStreak"), "careCount": int(row.get("careCount")),
        "caredToday": last_day == Some(today.as_str()),
        "mood": mood(text(row.get("lastCaredAt")), now),
        "equipped": parse_equipped(text(row.get("equipped"))),
        "owned": owned,
    });
    (v.as_object().cloned().unwrap_or_default(), stage)
}

async fn pet_row(db: &Db, user: &str) -> db::DbResult<Option<Map<String, Value>>> {
    find_one(db, "PetPenguin", "WHERE userId = ?", params![user]).await
}

/// `getOrCreatePet`: `{ pet, coins }` (e acerta o estágio guardado).
async fn get_or_create(db: &Db, user: &str) -> db::DbResult<(Map<String, Value>, usize, i64)> {
    let row = match pet_row(db, user).await? {
        Some(r) => r,
        None => {
            let now = db::now();
            db::exec(
                db,
                "INSERT IGNORE INTO PetPenguin (userId, name, color, stage, xp, streak, bestStreak, careCount, createdAt, updatedAt) \
                 VALUES (?, 'Pingo', 'blue', 0, 0, 0, 0, 0, ?, ?)",
                params![user, now, now],
            )
            .await?;
            pet_row(db, user).await?.unwrap_or_default()
        }
    };
    let ctx = load_ctx(db, user).await?;
    let (pet, stage) = shape(&row, ctx.level, &ctx.owned, Utc::now());
    if (stage as i64) > int(row.get("stage")) {
        let _ = db::exec(
            db,
            "UPDATE PetPenguin SET stage = ?, updatedAt = ? WHERE userId = ?",
            params![stage as i64, db::now(), user],
        )
        .await;
    }
    Ok((pet, stage, ctx.coins))
}

fn body(pet: Map<String, Value>, coins: i64) -> Map<String, Value> {
    let mut m = Map::new();
    m.insert("pet".into(), Value::Object(pet));
    m.insert("coins".into(), json!(coins));
    m
}

/// `GET /api/pets/catalog`
pub async fn catalog(State(state): State<AppState>, parts: Parts, b: Bytes) -> Response {
    let c = prelude_or_return!(state, parts, b, true, None);
    let stages: Vec<Value> = STAGES
        .iter()
        .enumerate()
        .map(|(i, s)| json!({ "index": i, "key": s.key, "label": s.label, "minScore": s.min }))
        .collect();
    let accs: Vec<Value> = ACCESSORIES
        .iter()
        .map(|a| json!({ "id": a.id, "name": a.name, "slot": a.slot, "price": a.price, "minStage": a.min_stage }))
        .collect();
    let out = Ok(reply(
        &c,
        json!({ "stages": stages, "accessories": accs, "colors": COLORS, "slots": SLOTS }),
    ));
    finish(out, c.counted)
}

/// `GET /api/pets/me`
pub async fn me(State(state): State<AppState>, parts: Parts, b: Bytes) -> Response {
    let c = prelude_or_return!(state, parts, b, true, None);
    let out = async {
        let (pet, _, coins) = get_or_create(&c.db, uid(&c)).await?;
        Ok(reply(&c, Value::Object(body(pet, coins))))
    }
    .await;
    finish(out, c.counted)
}

/// `PATCH /api/pets/me { name?, color? }`
pub async fn update(State(state): State<AppState>, parts: Parts, b: Bytes) -> Response {
    let c = prelude_or_return!(state, parts, b, true, None);
    let out = async {
        let me = uid(&c);
        get_or_create(&c.db, me).await?;
        // `name !== undefined` (null também conta e dá erro, como no Node)
        let name = c.body.get("name");
        let color = c.body.get("color");
        let mut sets: Vec<&str> = Vec::new();
        let mut p: Vec<db::Value> = Vec::new();
        if let Some(n) = name {
            let raw = match n {
                Value::String(s) => s.clone(),
                Value::Null | Value::Bool(false) => String::new(),
                Value::Number(x) if x.as_f64() == Some(0.0) => String::new(),
                other => crate::routes::ctx::js_to_string(other),
            };
            let Some(clean) = sanitize_name(&raw) else {
                return Ok(fail(
                    400,
                    "O nome precisa ter de 2 a 20 letras ou números.",
                    "PET_ERROR",
                ));
            };
            sets.push("name = ?");
            p.push(clean.into());
        }
        if let Some(col) = color {
            match col.as_str().filter(|c| COLORS.contains(c)) {
                Some(c2) => {
                    sets.push("color = ?");
                    p.push(c2.into());
                }
                None => return Ok(fail(400, "Cor inválida.", "PET_ERROR")),
            }
        }
        if !sets.is_empty() {
            sets.push("updatedAt = ?");
            p.push(db::now().into());
            p.push(me.into());
            db::exec(
                &c.db,
                &format!("UPDATE PetPenguin SET {} WHERE userId = ?", sets.join(", ")),
                p,
            )
            .await?;
        }
        let (pet, _, coins) = get_or_create(&c.db, me).await?;
        Ok(reply(&c, Value::Object(body(pet, coins))))
    }
    .await;
    finish(out, c.counted)
}

/// `POST /api/pets/me/care`: uma vez por dia; dá XP ao pinguim e à conta.
pub async fn care(State(state): State<AppState>, parts: Parts, b: Bytes) -> Response {
    let c = prelude_or_return!(state, parts, b, true, None);
    let out = async {
        let me = uid(&c).to_string();
        let (before, before_stage, _) = get_or_create(&c.db, &me).await?;
        let row = pet_row(&c.db, &me).await?.unwrap_or_default();
        let now = Utc::now();
        let today = day_key(now);
        let last = text(row.get("lastCareDay"));
        if last == Some(today.as_str()) {
            return Ok(fail(409, "Você já cuidou do seu pinguim hoje. Volte amanhã!", "ALREADY_CARED"));
        }
        let streak = if last == Some(prev_day_key(now).as_str()) { int(row.get("streak")) + 1 } else { 1 };
        let pet_xp = CARE_PET_XP + (streak - 1).min(CARE_STREAK_CAP) * CARE_STREAK_BONUS;
        let best = int(row.get("bestStreak")).max(streak);
        let ts = db::now();
        let n = db::exec(
            &c.db,
            "UPDATE PetPenguin SET lastCareDay = ?, lastCaredAt = ?, streak = ?, bestStreak = ?, xp = xp + ?, careCount = careCount + 1, updatedAt = ? \
             WHERE userId = ? AND (lastCareDay IS NULL OR lastCareDay <> ?)",
            params![today.as_str(), ts, streak, best, pet_xp, ts, me.as_str(), today.as_str()],
        )
        .await?;
        if n == 0 {
            return Ok(fail(409, "Você já cuidou do seu pinguim hoje. Volte amanhã!", "ALREADY_CARED"));
        }
        let name = before.get("name").and_then(Value::as_str).unwrap_or_default();
        let level_up = node::award_xp(&state, &me, CARE_ACCOUNT_XP, "PET_CARE", &format!("Cuidou do pinguim {name}")).await;
        let (pet, stage, coins) = get_or_create(&c.db, &me).await?;
        let mut m = body(pet, coins);
        m.insert("gained".into(), json!({ "petXp": pet_xp, "accountXp": CARE_ACCOUNT_XP, "streak": streak }));
        m.insert("evolved".into(), json!(stage > before_stage));
        m.insert("levelUp".into(), level_up);
        Ok(reply(&c, Value::Object(m)))
    }
    .await;
    finish(out, c.counted)
}

/// `POST /api/pets/me/accessories/{id}/buy`: cobra só se o saldo cobre e
/// a chave (pessoa, acessório) impede comprar duas vezes.
pub async fn buy(
    State(state): State<AppState>,
    Path(id): Path<String>,
    parts: Parts,
    b: Bytes,
) -> Response {
    let c = prelude_or_return!(state, parts, b, true, None);
    let out = async {
        let Some(a) = acc(&id) else {
            return Ok(fail(404, "Acessório não encontrado.", "NOT_FOUND"));
        };
        let me = uid(&c).to_string();
        get_or_create(&c.db, &me).await?;
        let owned = "SELECT 1 FROM PetAccessoryOwned WHERE userId = ? AND accessoryId = ?";
        if db::first(&c.db, owned, params![me.as_str(), a.id]).await?.is_some() {
            return Ok(fail(409, "Você já tem esse acessório.", "ALREADY_OWNED"));
        }
        let paid = db::exec(
            &c.db,
            "UPDATE User SET coins = coins - ? WHERE id = ? AND coins >= ?",
            params![a.price, me.as_str(), a.price],
        )
        .await?;
        if paid == 0 {
            return Ok(fail(402, "Moedas insuficientes.", "NO_COINS"));
        }
        let made = db::exec(
            &c.db,
            "INSERT IGNORE INTO PetAccessoryOwned (userId, accessoryId, pricePaid, createdAt) VALUES (?, ?, ?, ?)",
            params![me.as_str(), a.id, a.price, db::now()],
        )
        .await?;
        if made == 0 {
            // dois cliques juntos: devolve as moedas do segundo
            db::exec(&c.db, "UPDATE User SET coins = coins + ? WHERE id = ?", params![a.price, me.as_str()]).await?;
            return Ok(fail(409, "Você já tem esse acessório.", "ALREADY_OWNED"));
        }
        let label = format!("Acessório do pinguim: {}", a.name);
        if let Err(e) = db::exec(
            &c.db,
            "INSERT INTO EconomyTransaction (id, userId, kind, label, coins, gems, xp, createdAt) VALUES (?, ?, 'PET_SHOP', ?, ?, 0, 0, ?)",
            params![db::new_id(), me.as_str(), js_slice(&label, 180), -a.price, db::now()],
        )
        .await
        {
            tracing::warn!("[economyLedger] {e}");
        }
        let (pet, _, coins) = get_or_create(&c.db, &me).await?;
        Ok(reply(&c, Value::Object(body(pet, coins))))
    }
    .await;
    finish(out, c.counted)
}

/// `POST /api/pets/me/equip { slot, accessoryId }` (`accessoryId` vazio tira).
pub async fn equip(State(state): State<AppState>, parts: Parts, b: Bytes) -> Response {
    let c = prelude_or_return!(state, parts, b, true, None);
    let out = async {
        let me = uid(&c).to_string();
        let truthy = |v: Option<&Value>| match v {
            None | Some(Value::Null) | Some(Value::Bool(false)) => false,
            Some(Value::String(s)) => !s.is_empty(),
            Some(Value::Number(n)) => n.as_f64().is_some_and(|f| f != 0.0 && !f.is_nan()),
            _ => true,
        };
        let slot = c
            .body
            .get("slot")
            .filter(|v| truthy(Some(v)))
            .map(crate::routes::ctx::js_to_string)
            .unwrap_or_default();
        let accessory = c
            .body
            .get("accessoryId")
            .filter(|v| truthy(Some(v)))
            .map(crate::routes::ctx::js_to_string);
        if !SLOTS.contains(&slot.as_str()) {
            return Ok(fail(400, "Espaço inválido.", "PET_ERROR"));
        }
        let (pet, stage, _) = get_or_create(&c.db, &me).await?;
        let mut equipped = pet
            .get("equipped")
            .and_then(Value::as_object)
            .cloned()
            .unwrap_or_default();
        match accessory {
            None => {
                equipped.remove(&slot);
            }
            Some(id) => {
                let Some(a) = acc(&id) else {
                    return Ok(fail(404, "Acessório não encontrado.", "NOT_FOUND"));
                };
                let owned = pet
                    .get("owned")
                    .and_then(Value::as_array)
                    .is_some_and(|o| o.iter().any(|x| x.as_str() == Some(a.id)));
                if !owned {
                    return Ok(fail(403, "Você ainda não tem esse acessório.", "NOT_OWNED"));
                }
                if stage < a.min_stage {
                    let need = STAGES[a.min_stage].label.to_lowercase();
                    return Ok(fail(
                        403,
                        &format!("Seu pinguim precisa ser {need} pra usar isso."),
                        "STAGE",
                    ));
                }
                if a.slot != slot {
                    return Ok(fail(
                        400,
                        "Esse acessório não vai nesse espaço.",
                        "PET_ERROR",
                    ));
                }
                equipped.insert(slot.clone(), json!(a.id));
            }
        }
        db::exec(
            &c.db,
            "UPDATE PetPenguin SET equipped = ?, updatedAt = ? WHERE userId = ?",
            params![Value::Object(equipped).to_string(), db::now(), me.as_str()],
        )
        .await?;
        let (pet, _, coins) = get_or_create(&c.db, &me).await?;
        Ok(reply(&c, Value::Object(body(pet, coins))))
    }
    .await;
    finish(out, c.counted)
}

/// `GET /api/pets/user/{userId}`: `{ pet }` (null se a pessoa nunca abriu o dela).
pub async fn public(
    State(state): State<AppState>,
    Path(user): Path<String>,
    parts: Parts,
    b: Bytes,
) -> Response {
    let c = prelude_or_return!(state, parts, b, true, None);
    let out = async {
        let Some(row) = pet_row(&c.db, &user).await? else {
            return Ok(reply(&c, json!({ "pet": null })));
        };
        let level = db::scalar::<i64>(
            &c.db,
            "SELECT accountLevel FROM User WHERE id = ?",
            params![user.as_str()],
        )
        .await?
        .filter(|l| *l != 0)
        .unwrap_or(1);
        let (mut pet, _) = shape(&row, level, &[], Utc::now());
        pet.remove("owned");
        Ok(reply(&c, json!({ "pet": pet })))
    }
    .await;
    finish(out, c.counted)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn regras_como_no_node() {
        assert_eq!(stage_for(149), 0);
        assert_eq!(stage_for(150), 1);
        assert_eq!(stage_for(5000), 3);
        assert_eq!(resolve_stage(2, 0), 2, "nunca desevolui");
        assert_eq!(next_stage(0, 75)["progress"], 50);
        assert_eq!(next_stage(3, 9999), Value::Null);
        assert_eq!(
            sanitize_name("  Zé!!  do   Gelo  ").as_deref(),
            Some("Zé do Gelo")
        );
        assert_eq!(sanitize_name("!"), None);
        assert_eq!(
            parse_equipped(Some(r#"{"cabeca":"coroa","rosto":"coroa","mao":"x"}"#)).len(),
            1
        );
        assert_eq!(parse_equipped(Some("lixo")).len(), 0);
    }
}
