//! Lembretes pessoais (`/api/reminders`, reminderController.js +
//! services/reminders.js), iguais ao Node: criar (com horário em texto livre
//! "em 2h", "amanhã 9h", "15/10 14:00"), ver a prévia do horário, listar e
//! apagar. Quem dispara na hora marcada continua sendo o job do Node (mesmo
//! banco: ele pega os lembretes criados aqui).

use std::sync::LazyLock;

use axum::body::Bytes;
use axum::extract::{Path, State};
use axum::http::StatusCode;
use axum::http::request::Parts;
use axum::response::Response;
use chrono::{DateTime, Duration, NaiveDate, NaiveDateTime, Utc};
use regex::Regex;
use serde_json::{Map, Value, json};

use crate::AppState;
use crate::db;
use crate::params;
use crate::prisma_json::find_many;
use crate::routes::ctx::{err, finish, js_slice, js_to_number, js_trim, prelude_or_return, uid};
use crate::routes::users::reply;

const MAX_ACTIVE_PER_USER: i64 = 50;
const MAX_AHEAD_MS: i64 = 365 * 24 * 60 * 60 * 1000;

/// `Date.UTC(ano, mês0, dia, h, min)` em milissegundos: mês e dia que
/// passam do limite "transbordam" (dia 32 vira o dia 1 do mês seguinte) e
/// ano de 0 a 99 vira 1900 + ano, como no JavaScript.
fn js_date_utc(year: i64, month0: i64, day: i64, h: i64, mi: i64) -> Option<i64> {
    let y = if (0..=99).contains(&year) {
        1900 + year
    } else {
        year
    };
    let y = y + month0.div_euclid(12);
    let m = month0.rem_euclid(12) as u32 + 1;
    let first = NaiveDate::from_ymd_opt(i32::try_from(y).ok()?, m, 1)?;
    let d = first.checked_add_signed(Duration::days(day - 1))?;
    let dt = d.and_hms_opt(0, 0, 0)? + Duration::hours(h) + Duration::minutes(mi);
    Some(dt.and_utc().timestamp_millis())
}

static ISO_TZ: LazyLock<Regex> =
    LazyLock::new(|| Regex::new(r"^\d{4}-\d{2}-\d{2}t.*(z|[+-]\d{2}:?\d{2})$").unwrap());
static ISO: LazyLock<Regex> =
    LazyLock::new(|| Regex::new(r"^(\d{4})-(\d{2})-(\d{2})(?:[t ](\d{1,2}):(\d{2}))?$").unwrap());
static BARE_CLOCK: LazyLock<Regex> = LazyLock::new(|| Regex::new(r"^(\d{1,2})\s*h$").unwrap());
static PREFIXED: LazyLock<Regex> = LazyLock::new(|| Regex::new(r"^(?:em|daqui)\s").unwrap());
static REL: LazyLock<Regex> = LazyLock::new(|| {
    Regex::new(r"^(?:em\s+|daqui\s+(?:a\s+)?)?((?:\d+\s*(?:m|min|mins|minuto|minutos|h|hr|hrs|hora|horas|d|dia|dias|sem|semana|semanas)\s*(?:e\s*)?)+)$").unwrap()
});
static REL_PART: LazyLock<Regex> = LazyLock::new(|| {
    Regex::new(
        r"(\d+)\s*(m|min|mins|minuto|minutos|h|hr|hrs|hora|horas|d|dia|dias|sem|semana|semanas)",
    )
    .unwrap()
});
static TIME: LazyLock<Regex> =
    LazyLock::new(|| Regex::new(r"(?:às?\s*)?(\d{1,2})(?::(\d{2}))?\s*h?(?:(\d{2}))?$").unwrap());
static DAY_WORD: LazyLock<Regex> =
    LazyLock::new(|| Regex::new(r"^(hoje|amanh[ãa]|depois de amanh[ãa])(?:\s+(.*))?$").unwrap());
static DM: LazyLock<Regex> =
    LazyLock::new(|| Regex::new(r"^(\d{1,2})/(\d{1,2})(?:/(\d{4}))?(?:\s+(.*))?$").unwrap());
static ONLY_TIME: LazyLock<Regex> =
    LazyLock::new(|| Regex::new(r"^(?:às?\s*)?(\d{1,2})(?::(\d{2}))?\s*h?(\d{2})?$").unwrap());

fn num(c: &regex::Captures, i: usize) -> Option<i64> {
    c.get(i).and_then(|m| m.as_str().parse().ok())
}

/// Hora e minuto de um "às 14h30" / "14:30" / "9h": `(h, min)`.
fn time_of(c: &regex::Captures) -> (i64, i64) {
    (
        num(c, 1).unwrap_or(0),
        num(c, 2).or_else(|| num(c, 3)).unwrap_or(0),
    )
}

/// Data/hora com fuso escrita por extenso → milissegundos.
fn parse_abs(raw: &str) -> Option<i64> {
    let mut s = raw.to_uppercase();
    // "-0300" → "-03:00"
    if let Some(i) = s.rfind(['+', '-']).filter(|&i| i > 10) {
        let off = &s[i + 1..];
        if off.len() == 4 && off.bytes().all(|b| b.is_ascii_digit()) {
            s = format!("{}{}:{}", &s[..=i], &off[..2], &off[2..]);
        }
    }
    DateTime::parse_from_rfc3339(&s)
        .or_else(|_| DateTime::parse_from_str(&s, "%Y-%m-%dT%H:%M%:z"))
        .or_else(|_| DateTime::parse_from_str(&s.replace('Z', "+00:00"), "%Y-%m-%dT%H:%M%:z"))
        .ok()
        .map(|d| d.timestamp_millis())
}

/// `parseWhen(input, now, tzOffsetMin)` do Node, em milissegundos.
pub fn parse_when(input: &str, now: i64, tz_offset_min: i64) -> Option<i64> {
    let lower = js_trim(input).to_lowercase();
    let raw = lower.split_whitespace().collect::<Vec<_>>().join(" ");
    if raw.is_empty() {
        return None;
    }
    // relógio local da pessoa (UTC deslocado)
    let local = DateTime::<Utc>::from_timestamp_millis(now + tz_offset_min * 60_000)?.naive_utc();
    let (ly, lm0, ld) = (
        i64::from(chrono::Datelike::year(&local)),
        i64::from(chrono::Datelike::month0(&local)),
        i64::from(chrono::Datelike::day(&local)),
    );
    let to_utc = |y: i64, mo: i64, d: i64, h: i64, mi: i64| {
        js_date_utc(y, mo, d, h, mi).map(|t| t - tz_offset_min * 60_000)
    };

    if ISO_TZ.is_match(&raw) {
        return parse_abs(&raw).filter(|&t| t > now);
    }
    if let Some(c) = ISO.captures(&raw) {
        let d = to_utc(
            num(&c, 1)?,
            num(&c, 2)? - 1,
            num(&c, 3)?,
            num(&c, 4).unwrap_or(9),
            num(&c, 5).unwrap_or(0),
        )?;
        return (d > now).then_some(d);
    }
    let bare = BARE_CLOCK.captures(&raw);
    let prefixed = PREFIXED.is_match(&raw);
    let skip_rel = bare
        .as_ref()
        .and_then(|b| num(b, 1))
        .is_some_and(|h| h <= 23)
        && !prefixed;
    if !skip_rel && let Some(c) = REL.captures(&raw) {
        let mut ms: i64 = 0;
        for m in REL_PART.captures_iter(c.get(1)?.as_str()) {
            let n: i64 = m.get(1)?.as_str().parse().ok()?;
            ms += match m.get(2)?.as_str().as_bytes()[0] {
                b'm' => n * 60_000,
                b'h' => n * 3_600_000,
                b'd' => n * 86_400_000,
                b's' => n * 7 * 86_400_000,
                _ => 0,
            };
        }
        return (ms > 0).then_some(now + ms);
    }
    if let Some(c) = DAY_WORD.captures(&raw) {
        let word = c.get(1)?.as_str();
        let add = if word == "hoje" {
            0
        } else if word.starts_with("depois") {
            2
        } else {
            1
        };
        let (mut h, mut mi) = (9, 0);
        if let Some(rest) = c.get(2) {
            let t = TIME.captures(rest.as_str())?;
            (h, mi) = time_of(&t);
        }
        if h > 23 || mi > 59 {
            return None;
        }
        let d = to_utc(ly, lm0, ld + add, h, mi)?;
        return (d > now).then_some(d);
    }
    if let Some(c) = DM.captures(&raw) {
        let (mut h, mut mi) = (9, 0);
        if let Some(rest) = c.get(4) {
            let t = TIME.captures(rest.as_str())?;
            (h, mi) = time_of(&t);
        }
        let y = num(&c, 3).unwrap_or(ly);
        let (mo, day) = (num(&c, 2)? - 1, num(&c, 1)?);
        let d = to_utc(y, mo, day, h, mi)?;
        if h > 23 || mi > 59 {
            return None;
        }
        if d > now {
            return Some(d);
        }
        return if c.get(3).is_some() {
            None
        } else {
            to_utc(y + 1, mo, day, h, mi)
        };
    }
    if let Some(t) = ONLY_TIME.captures(&raw) {
        let (h, mi) = time_of(&t);
        if h > 23 || mi > 59 {
            return None;
        }
        let mut d = to_utc(ly, lm0, ld, h, mi)?;
        if d <= now {
            d = to_utc(ly, lm0, ld + 1, h, mi)?;
        }
        return Some(d);
    }
    None
}

/// `new Date(dueAt).getTime()` pra um valor do JSON (NaN = `None`).
fn js_date_of(v: Option<&Value>) -> Option<i64> {
    match v {
        None => None,
        Some(Value::Null) => Some(0),
        Some(Value::Bool(b)) => Some(i64::from(*b)),
        Some(Value::Number(n)) => n
            .as_f64()
            .filter(|f| f.is_finite())
            .map(|f| f.trunc() as i64),
        Some(Value::String(s)) => {
            let t = js_trim(s);
            if let Some(ms) = parse_abs(t) {
                return Some(ms);
            }
            // sem fuso: data sozinha é UTC; data e hora é a hora do servidor (UTC)
            NaiveDateTime::parse_from_str(t, "%Y-%m-%dT%H:%M:%S%.f")
                .or_else(|_| NaiveDateTime::parse_from_str(t, "%Y-%m-%dT%H:%M"))
                .map(|d| d.and_utc().timestamp_millis())
                .ok()
                .or_else(|| {
                    NaiveDate::parse_from_str(t, "%Y-%m-%d")
                        .ok()
                        .and_then(|d| d.and_hms_opt(0, 0, 0))
                        .map(|d| d.and_utc().timestamp_millis())
                })
        }
        Some(_) => None,
    }
}

fn to_naive(ms: i64) -> Option<NaiveDateTime> {
    DateTime::<Utc>::from_timestamp_millis(ms).map(|d| d.naive_utc())
}

/// `tzOffset` do navegador (minutos; Brasília = 180) → deslocamento.
fn tz_of(body: &Value) -> i64 {
    let n = js_to_number(body.get("tzOffset"));
    if n.is_finite() { -(n as i64) } else { -180 }
}

fn shape(r: &Map<String, Value>) -> Value {
    let f = |k: &str| r.get(k).cloned().unwrap_or(Value::Null);
    json!({
        "id": f("id"), "text": f("text"), "link": f("link"), "messageId": f("messageId"),
        "dueAt": f("dueAt"), "firedAt": f("firedAt"), "createdAt": f("createdAt"),
    })
}

/// `POST /api/reminders { text, dueAt? | when?, tzOffset?, link?, messageId? }`.
pub async fn create(State(state): State<AppState>, parts: Parts, body: Bytes) -> Response {
    let c = prelude_or_return!(state, parts, body, true, None);
    let out = async {
        let b = if c.body.is_object() { c.body.clone() } else { json!({}) };
        let now = Utc::now().timestamp_millis();
        let falsy = match b.get("dueAt") {
            None | Some(Value::Null) | Some(Value::Bool(false)) => true,
            Some(Value::Number(n)) => n.as_f64() == Some(0.0),
            Some(Value::String(s)) => s.is_empty(),
            _ => false,
        };
        let mut due = js_date_of(b.get("dueAt"));
        if falsy && let Some(Value::String(when)) = b.get("when") {
            match parse_when(when, now, tz_of(&b)) {
                Some(d) => due = Some(d),
                None => {
                    return Ok(err(
                        StatusCode::BAD_REQUEST,
                        "Não entendi o horário. Tente \"em 2h\", \"amanhã 9h\", \"18:30\" ou \"15/10 14:00\".",
                    ));
                }
            }
        }
        // validateReminder
        let text = b.get("text").and_then(Value::as_str).map(js_trim).unwrap_or("");
        if text.is_empty() {
            return Ok(err(StatusCode::BAD_REQUEST, "Escreva do que você quer lembrar."));
        }
        if text.encode_utf16().count() > 500 {
            return Ok(err(StatusCode::BAD_REQUEST, "Texto longo demais (máx. 500 caracteres)."));
        }
        let Some(at) = due else {
            return Ok(err(StatusCode::BAD_REQUEST, "Horário inválido."));
        };
        if at < now + 20_000 {
            return Ok(err(StatusCode::BAD_REQUEST, "Escolha um horário no futuro."));
        }
        if at > now + MAX_AHEAD_MS {
            return Ok(err(StatusCode::BAD_REQUEST, "Dá pra lembrar até 1 ano à frente."));
        }
        let link = b
            .get("link")
            .and_then(Value::as_str)
            .filter(|l| l.starts_with('/'))
            .map(|l| js_slice(l, 300));
        let message_id = b.get("messageId").and_then(Value::as_str).map(|m| js_slice(m, 64));
        let me = uid(&c).to_string();
        let active: i64 = db::scalar(
            &c.db,
            "SELECT COUNT(*) FROM Reminder WHERE userId = ? AND firedAt IS NULL",
            params![me.as_str()],
        )
        .await?
        .unwrap_or(0);
        if active >= MAX_ACTIVE_PER_USER {
            return Ok(err(
                StatusCode::BAD_REQUEST,
                &format!("Você já tem {MAX_ACTIVE_PER_USER} lembretes ativos."),
            ));
        }
        let id = db::new_id();
        db::exec(
            &c.db,
            "INSERT INTO Reminder (id, userId, text, link, messageId, dueAt, createdAt) VALUES (?, ?, ?, ?, ?, ?, ?)",
            params![id.as_str(), me.as_str(), text, link, message_id, to_naive(at), db::now()],
        )
        .await?;
        let row = crate::prisma_json::find_one(&c.db, "Reminder", "WHERE id = ?", params![id.as_str()])
            .await?
            .unwrap_or_default();
        let mut res = reply(&c, json!({ "reminder": shape(&row) }));
        *res.status_mut() = StatusCode::CREATED;
        Ok(res)
    }
    .await;
    finish(out, c.counted)
}

/// `GET /api/reminders`: ativos (até 100) e os últimos 20 já disparados.
pub async fn list(State(state): State<AppState>, parts: Parts, body: Bytes) -> Response {
    let c = prelude_or_return!(state, parts, body, true, None);
    let out = async {
        let me = uid(&c);
        let active = find_many(&c.db, "Reminder", "WHERE userId = ? AND firedAt IS NULL ORDER BY dueAt ASC LIMIT 100", params![me]).await?;
        let fired = find_many(&c.db, "Reminder", "WHERE userId = ? AND firedAt IS NOT NULL ORDER BY firedAt DESC LIMIT 20", params![me]).await?;
        Ok(reply(
            &c,
            json!({ "active": active.iter().map(shape).collect::<Vec<_>>(), "fired": fired.iter().map(shape).collect::<Vec<_>>() }),
        ))
    }
    .await;
    finish(out, c.counted)
}

/// `DELETE /api/reminders/{id}`.
pub async fn remove(
    State(state): State<AppState>,
    Path(id): Path<String>,
    parts: Parts,
    body: Bytes,
) -> Response {
    let c = prelude_or_return!(state, parts, body, true, None);
    let out = async {
        let n = db::exec(
            &c.db,
            "DELETE FROM Reminder WHERE id = ? AND userId = ?",
            params![id.as_str(), uid(&c)],
        )
        .await?;
        if n == 0 {
            return Ok(err(StatusCode::NOT_FOUND, "Lembrete não encontrado."));
        }
        Ok(reply(&c, json!({ "ok": true })))
    }
    .await;
    finish(out, c.counted)
}

/// `POST /api/reminders/preview { when, tzOffset }` → `{ dueAt }`.
pub async fn preview(State(state): State<AppState>, parts: Parts, body: Bytes) -> Response {
    let c = prelude_or_return!(state, parts, body, true, None);
    let out = async {
        let b = if c.body.is_object() {
            c.body.clone()
        } else {
            json!({})
        };
        let now = Utc::now().timestamp_millis();
        let d = match b.get("when") {
            Some(Value::String(w)) => parse_when(w, now, tz_of(&b)),
            _ => None,
        };
        let Some(d) = d.and_then(to_naive) else {
            return Ok(err(StatusCode::BAD_REQUEST, "Não entendi o horário."));
        };
        Ok(reply(&c, json!({ "dueAt": db::iso(d) })))
    }
    .await;
    finish(out, c.counted)
}

#[cfg(test)]
mod tests {
    use super::*;

    /// 05/12/2026 14:00 em Brasília (17:00 UTC).
    fn now() -> i64 {
        js_date_utc(2026, 11, 5, 17, 0).unwrap()
    }
    fn at(y: i64, mo: i64, d: i64, h: i64, mi: i64) -> Option<i64> {
        js_date_utc(y, mo - 1, d, h, mi)
    }
    const BR: i64 = -180;

    #[test]
    fn relativos() {
        assert_eq!(parse_when("em 2h", now(), BR), Some(now() + 2 * 3_600_000));
        assert_eq!(parse_when("30m", now(), BR), Some(now() + 30 * 60_000));
        assert_eq!(
            parse_when("2 horas e 30 minutos", now(), BR),
            Some(now() + 150 * 60_000)
        );
        assert_eq!(
            parse_when("daqui a 1 semana", now(), BR),
            Some(now() + 7 * 86_400_000)
        );
        assert_eq!(
            parse_when("3 dias", now(), BR),
            Some(now() + 3 * 86_400_000)
        );
    }

    #[test]
    fn relogio_e_dias() {
        // "18h" é hora do relógio (hoje 18h Brasília = 21h UTC)
        assert_eq!(parse_when("18h", now(), BR), at(2026, 12, 5, 21, 0));
        // "10h" já passou: amanhã
        assert_eq!(parse_when("10h", now(), BR), at(2026, 12, 6, 13, 0));
        assert_eq!(parse_when("18:30", now(), BR), at(2026, 12, 5, 21, 30));
        assert_eq!(parse_when("às 14h30", now(), BR), at(2026, 12, 5, 17, 30));
        assert_eq!(parse_when("amanhã", now(), BR), at(2026, 12, 6, 12, 0));
        assert_eq!(
            parse_when("amanhã às 9h", now(), BR),
            at(2026, 12, 6, 12, 0)
        );
        assert_eq!(
            parse_when("depois de amanhã 20:15", now(), BR),
            at(2026, 12, 7, 23, 15)
        );
        assert_eq!(parse_when("hoje 9h", now(), BR), None, "já passou");
        assert_eq!(parse_when("hoje 25h", now(), BR), None);
    }

    #[test]
    fn datas() {
        assert_eq!(
            parse_when("15/12 14:00", now(), BR),
            at(2026, 12, 15, 17, 0)
        );
        // sem ano e já passou: ano que vem
        assert_eq!(parse_when("01/02", now(), BR), at(2027, 2, 1, 12, 0));
        assert_eq!(parse_when("01/02/2026", now(), BR), None);
        assert_eq!(parse_when("2026-12-20", now(), BR), at(2026, 12, 20, 12, 0));
        assert_eq!(
            parse_when("2026-12-20t15:00:00z", now(), BR),
            at(2026, 12, 20, 15, 0)
        );
        assert_eq!(
            parse_when("2026-12-20T15:00:00-03:00", now(), BR),
            at(2026, 12, 20, 18, 0)
        );
        // 31/12 22h em Brasília vira 01/01 01h UTC (o mês transborda)
        assert_eq!(parse_when("31/12 22h", now(), BR), at(2027, 1, 1, 1, 0));
        assert_eq!(parse_when("qualquer coisa", now(), BR), None);
        assert_eq!(parse_when("   ", now(), BR), None);
    }

    /// Mesmas entradas rodadas no `parseWhen` do Node (05/12/2026 17:00 UTC, Brasília).
    #[test]
    fn igual_ao_node() {
        let casos: [(&str, Option<&str>); 25] = [
            ("em 2h", Some("2026-12-05T19:00:00.000Z")),
            ("18h", Some("2026-12-05T21:00:00.000Z")),
            ("10h", Some("2026-12-06T13:00:00.000Z")),
            ("18:30", Some("2026-12-05T21:30:00.000Z")),
            ("às 14h30", Some("2026-12-05T17:30:00.000Z")),
            ("amanhã", Some("2026-12-06T12:00:00.000Z")),
            ("amanhã às 9h", Some("2026-12-06T12:00:00.000Z")),
            ("depois de amanhã 20:15", Some("2026-12-07T23:15:00.000Z")),
            ("hoje 9h", None),
            ("15/12 14:00", Some("2026-12-15T17:00:00.000Z")),
            ("01/02", Some("2027-02-01T12:00:00.000Z")),
            ("01/02/2026", None),
            ("2026-12-20", Some("2026-12-20T12:00:00.000Z")),
            ("2026-12-20t15:00:00z", Some("2026-12-20T15:00:00.000Z")),
            (
                "2026-12-20T15:00:00-03:00",
                Some("2026-12-20T18:00:00.000Z"),
            ),
            ("31/12 22h", Some("2027-01-01T01:00:00.000Z")),
            ("2026-12-20T15:00-0300", Some("2026-12-20T18:00:00.000Z")),
            ("em 18h", Some("2026-12-06T11:00:00.000Z")),
            ("1 semana", Some("2026-12-12T17:00:00.000Z")),
            ("amanha 7:05", Some("2026-12-06T10:05:00.000Z")),
            ("5/1 8", Some("2027-01-05T11:00:00.000Z")),
            ("29/02 10h", Some("2027-03-01T13:00:00.000Z")),
            ("2 horas e 30 minutos", Some("2026-12-05T19:30:00.000Z")),
            ("daqui a 1 semana", Some("2026-12-12T17:00:00.000Z")),
            ("hoje 25h", None),
        ];
        for (entrada, esperado) in casos {
            let got = parse_when(entrada, now(), BR)
                .and_then(to_naive)
                .map(db::iso);
            assert_eq!(got.as_deref(), esperado, "{entrada}");
        }
    }

    #[test]
    fn data_do_corpo() {
        assert_eq!(js_date_of(Some(&json!(null))), Some(0));
        assert_eq!(js_date_of(Some(&json!(""))), None);
        assert_eq!(
            js_date_of(Some(&json!(1_800_000_000_000_i64))),
            Some(1_800_000_000_000)
        );
        assert_eq!(
            js_date_of(Some(&json!("2026-12-20T15:00:00.000Z"))),
            at(2026, 12, 20, 15, 0)
        );
        assert_eq!(js_date_of(None), None);
    }
}
