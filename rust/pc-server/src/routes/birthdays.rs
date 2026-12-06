//! `GET /api/birthdays/upcoming` (birthdayController.js): aniversariantes
//! de hoje e dos próximos 7 dias entre os meus amigos. Só dia e mês (nunca
//! o ano), igual ao Node.

use axum::body::Bytes;
use axum::extract::State;
use axum::http::request::Parts;
use axum::response::Response;
use chrono::{Datelike, Duration, NaiveDate, NaiveDateTime, Utc};
use serde_json::json;

use crate::AppState;
use crate::db;
use crate::routes::ctx::{finish, prelude_or_return, uid};
use crate::routes::profile::friend_ids;
use crate::routes::users::reply;

/// `Date.UTC(ano, mês - 1, dia)`: dia que não existe "passa" pro mês
/// seguinte (29/02 num ano comum vira 01/03), como no JavaScript.
fn js_utc_date(year: i32, month: u32, day: u32) -> Option<NaiveDate> {
    NaiveDate::from_ymd_opt(year, month, 1).map(|d| d + Duration::days(i64::from(day) - 1))
}

/// `isWithinNextDays(birthDate, days)` com "hoje" dado.
fn within_next_days(today: NaiveDate, day: u32, month: u32, days: i64) -> bool {
    let Some(mut occurs) = js_utc_date(today.year(), month, day) else {
        return false;
    };
    if occurs < today {
        match js_utc_date(today.year() + 1, month, day) {
            Some(d) => occurs = d,
            None => return false,
        }
    }
    let diff = (occurs - today).num_days();
    (0..=days).contains(&diff)
}

pub async fn upcoming(State(state): State<AppState>, parts: Parts, body: Bytes) -> Response {
    let c = prelude_or_return!(state, parts, body, true, None);
    let out = async {
        let ids = friend_ids(&c.db, uid(&c)).await?;
        if ids.is_empty() {
            return Ok(reply(&c, json!({ "today": [], "upcoming": [] })));
        }
        let marks = vec!["?"; ids.len()].join(", ");
        let p: Vec<db::Value> = ids.iter().map(|i| i.as_str().into()).collect();
        let rows = db::all(
            &c.db,
            &format!(
                "SELECT id, displayName, username, avatarUrl, profileColor, birthDate FROM `User` \
                 WHERE id IN ({marks}) AND birthDate IS NOT NULL ORDER BY id"
            ),
            p,
        )
        .await?;
        let today = Utc::now().date_naive();
        let (mut today_list, mut upcoming_list) = (Vec::new(), Vec::new());
        for r in &rows {
            let bd: NaiveDateTime = db::get(r, "birthDate")?;
            let (day, month) = (bd.day(), bd.month());
            let entry = json!({
                "id": db::get::<String>(r, "id")?,
                "displayName": db::get::<Option<String>>(r, "displayName")?,
                "username": db::get::<Option<String>>(r, "username")?,
                "avatarUrl": db::get::<Option<String>>(r, "avatarUrl")?,
                "profileColor": db::get::<Option<String>>(r, "profileColor")?,
                "day": day,
                "month": month,
            });
            if day == today.day() && month == today.month() {
                today_list.push(entry);
            } else if within_next_days(today, day, month, 7) {
                upcoming_list.push(entry);
            }
        }
        Ok(reply(
            &c,
            json!({ "today": today_list, "upcoming": upcoming_list }),
        ))
    }
    .await;
    finish(out, c.counted)
}

#[cfg(test)]
mod tests {
    use super::*;

    fn d(y: i32, m: u32, dd: u32) -> NaiveDate {
        NaiveDate::from_ymd_opt(y, m, dd).unwrap()
    }

    #[test]
    fn proximos_dias_como_no_node() {
        assert!(within_next_days(d(2026, 12, 28), 2, 1, 7), "vira o ano");
        assert!(!within_next_days(d(2026, 12, 20), 2, 1, 7));
        assert!(
            within_next_days(d(2026, 2, 25), 29, 2, 7),
            "29/02 vira 01/03"
        );
        assert!(
            within_next_days(d(2026, 3, 1), 29, 2, 7),
            "01/03: diferença 0"
        );
        assert!(
            !within_next_days(d(2026, 6, 10), 9, 6, 7),
            "já passou: ano que vem"
        );
    }
}
