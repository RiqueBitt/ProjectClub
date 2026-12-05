//! Ranking por jogo (`/api/games/ranking`, services/gameRanking.js), igual
//! ao Node: horas jogadas entre quem deixou a biblioteca visível pra você
//! ("todos" + seus amigos, menos quem escolheu "ninguém", + você). A
//! biblioteca e a busca na Steam continuam no Node (sessão ao vivo, capas).

use axum::body::Bytes;
use axum::extract::{Path, State};
use axum::http::request::Parts;
use axum::response::Response;
use serde_json::{Value, json};

use crate::AppState;
use crate::db;
use crate::params;
use crate::routes::ctx::{finish, js_slice, prelude_or_return, uid};
use crate::routes::users::reply;

/// `visibleUserIds` como subconsulta (3 parâmetros: quem vê, 3×).
const VISIBLE: &str = "SELECT s.userId FROM UserSettings s WHERE s.gamesVisibility = 'everyone' \
     UNION SELECT CASE WHEN f.requesterId = ? THEN f.addresseeId ELSE f.requesterId END FROM Friendship f \
       WHERE f.status = 'ACCEPTED' AND (f.requesterId = ? OR f.addresseeId = ?) \
       AND (CASE WHEN f.requesterId = ? THEN f.addresseeId ELSE f.requesterId END) NOT IN \
         (SELECT n.userId FROM UserSettings n WHERE n.gamesVisibility = 'nobody') \
     UNION SELECT ?";

/// `GET /api/games/ranking`: os 12 jogos mais jogados.
pub async fn top_games(State(state): State<AppState>, parts: Parts, b: Bytes) -> Response {
    let c = prelude_or_return!(state, parts, b, true, None);
    let out = async {
        let me = uid(&c);
        let rows = db::all(
            &c.db,
            &format!(
                "SELECT gameKey, CAST(SUM(totalSeconds) AS SIGNED) AS secs, COUNT(userId) AS players FROM GamePlaytime \
                 WHERE userId IN ({VISIBLE}) AND totalSeconds > 0 GROUP BY gameKey ORDER BY secs DESC LIMIT 12"
            ),
            params![me, me, me, me, me],
        )
        .await?;
        let mut games = Vec::new();
        for r in &rows {
            let key: String = db::get(r, "gameKey")?;
            let total: i64 = db::get::<Option<i64>>(r, "secs")?.unwrap_or(0);
            let players: i64 = db::get(r, "players")?;
            let meta = db::first(
                &c.db,
                "SELECT name, iconUrl, steamAppId FROM GamePlaytime WHERE gameKey = ? LIMIT 1",
                params![key.as_str()],
            )
            .await?;
            let s = |k: &str| -> Option<String> {
                meta.as_ref()
                    .and_then(|m| db::get::<Option<String>>(m, k).ok().flatten())
                    .filter(|v| !v.is_empty())
            };
            games.push(json!({
                "gameKey": key.as_str(),
                "name": s("name").unwrap_or_else(|| key.clone()),
                "iconUrl": s("iconUrl"),
                "steamAppId": meta.as_ref().and_then(|m| db::get::<Option<i64>>(m, "steamAppId").ok().flatten()).filter(|n| *n != 0),
                "totalSeconds": total,
                "players": players,
            }));
        }
        Ok(reply(&c, json!({ "games": games })))
    }
    .await;
    finish(out, c.counted)
}

/// `GET /api/games/ranking/{gameKey}`: as 20 pessoas que mais jogaram.
pub async fn top_players(
    State(state): State<AppState>,
    Path(key): Path<String>,
    parts: Parts,
    b: Bytes,
) -> Response {
    let c = prelude_or_return!(state, parts, b, true, None);
    let out = async {
        let me = uid(&c);
        let key = js_slice(&key, 120);
        let rows = db::all(
            &c.db,
            &format!(
                "SELECT g.name AS gname, g.totalSeconds, g.lastPlayedAt, u.id, u.displayName, u.username, u.avatarUrl \
                 FROM GamePlaytime g JOIN User u ON u.id = g.userId \
                 WHERE g.gameKey = ? AND g.userId IN ({VISIBLE}) AND g.totalSeconds > 0 \
                 ORDER BY g.totalSeconds DESC LIMIT 20"
            ),
            params![key.as_str(), me, me, me, me, me],
        )
        .await?;
        let mut name = key.clone();
        let mut players = Vec::new();
        for (i, r) in rows.iter().enumerate() {
            if i == 0 {
                name = db::get::<Option<String>>(r, "gname")?.filter(|n| !n.is_empty()).unwrap_or(name);
            }
            let last: Option<chrono::NaiveDateTime> = db::get(r, "lastPlayedAt")?;
            players.push(json!({
                "position": i + 1,
                "user": {
                    "id": db::get::<String>(r, "id")?,
                    "displayName": db::get::<Option<String>>(r, "displayName")?,
                    "username": db::get::<String>(r, "username")?,
                    "avatarUrl": db::get::<Option<String>>(r, "avatarUrl")?,
                },
                "totalSeconds": db::get::<i64>(r, "totalSeconds")?,
                "lastPlayedAt": last.map(db::iso).map(Value::String).unwrap_or(Value::Null),
            }));
        }
        Ok(reply(&c, json!({ "gameKey": key, "name": name, "players": players })))
    }
    .await;
    finish(out, c.counted)
}
