//! Quadradinho da call e Armário (exclusivos de assinante).

mod common;

use std::time::Duration;

use common::{Calls, Env, SECRET, add_user, fake_node, setup_with};
use pc_server::auth::Tokens;
use serde_json::{Value, json};

async fn env() -> Option<(Env, Calls)> {
    let calls: Calls = Default::default();
    let node = fake_node(calls.clone()).await;
    let env = setup_with(|c| pc_server::config::Config {
        node_upstream: format!("http://{node}"),
        ..c
    })
    .await?;
    env.redis_url.as_ref()?;
    Some((env, calls))
}

async fn call(env: &Env, method: &str, path: &str, user: &str, body: Value) -> (u16, Value) {
    let n = uuid::Uuid::new_v4().as_u128();
    let mut req = reqwest::Client::new()
        .request(method.parse().unwrap(), format!("http://{}{path}", env.gw))
        .header(
            "x-forwarded-for",
            format!("10.9.{}.{}", (n >> 8) as u8, n as u8),
        )
        .bearer_auth(Tokens::new(SECRET).sign(user, Duration::from_secs(900)));
    if !body.is_null() {
        req = req.json(&body);
    }
    let r = req.send().await.unwrap();
    let st = r.status().as_u16();
    (st, r.json().await.unwrap_or(Value::Null))
}

fn uid(p: &str) -> String {
    format!("{p}{}", &uuid::Uuid::new_v4().simple().to_string()[..10])
}

async fn take(calls: &Calls) -> Vec<(String, Value)> {
    tokio::time::sleep(Duration::from_millis(250)).await;
    let mut c = calls.lock().unwrap();
    let out = c.iter().map(|(p, _, b)| (p.clone(), b.clone())).collect();
    c.clear();
    out
}

#[tokio::test]
async fn quadradinho_e_armario() {
    let Some((env, calls)) = env().await else {
        return;
    };
    let (free, vip) = (uid("wf"), uid("wv"));
    add_user(&env.db, &free, "").await;
    sqlx::query("INSERT IGNORE INTO Pendant (id, name, iconUrl) VALUES ('pend-ok', 'P', '/p.png')")
        .execute(&env.db)
        .await
        .unwrap();
    add_user(
        &env.db,
        &vip,
        ", supporterTier, bio, profileFont, profileNameEffect, selectedPendantId|, 'SUPER', 'oi', '{\"id\":\"fonte1\"}', 'FX_AURORA', 'pend-ok'",
    )
    .await;

    // não assinante
    let (st, r) = call(
        &env,
        "PATCH",
        "/api/users/me/call-tile",
        &free,
        json!({ "bg": "plain" }),
    )
    .await;
    assert_eq!(
        (st, r["error"].as_str()),
        (403, Some("Isso é exclusivo para assinantes."))
    );
    let (st, _) = call(&env, "GET", "/api/users/me/wardrobe", &free, Value::Null).await;
    assert_eq!(st, 403);

    // quadradinho
    let (st, r) = call(
        &env,
        "PATCH",
        "/api/users/me/call-tile",
        &vip,
        json!({ "bg": "color", "frame": "gold", "wave": "#ff0000" }),
    )
    .await;
    assert_eq!(st, 200, "{r}");
    assert_eq!(
        r["user"]["callTileStyle"],
        r##"{"b":"color","f":"gold","w":"#ff0000"}"##
    );
    let got = take(&calls).await;
    assert_eq!(got[0].1["emits"][0]["event"], "user:update");
    let (_, r) = call(
        &env,
        "PATCH",
        "/api/users/me/call-tile",
        &vip,
        json!({ "dim": true }),
    )
    .await;
    assert_eq!(
        r["user"]["callTileStyle"], r##"{"b":"color","f":"gold","d":1,"w":"#ff0000"}"##,
        "junta com o que já tinha"
    );

    // armário
    let (st, r) = call(&env, "PUT", "/api/users/me/wardrobe/9", &vip, json!({})).await;
    assert_eq!((st, r["error"].as_str()), (400, Some("Gaveta inválida.")));
    let (st, r) = call(&env, "PUT", "/api/users/me/wardrobe/2", &vip, json!({})).await;
    assert_eq!(st, 200, "{r}");
    assert_eq!(r["item"]["slot"], 2);
    assert_eq!(r["item"]["name"], "Visual 2");
    assert_eq!(r["item"]["preview"]["profileNameEffect"], "FX_AURORA");
    let (st, r) = call(
        &env,
        "PATCH",
        "/api/users/me/wardrobe/3",
        &vip,
        json!({ "name": "x" }),
    )
    .await;
    assert_eq!((st, r["error"].as_str()), (404, Some("Gaveta vazia.")));
    let (st, r) = call(
        &env,
        "PATCH",
        "/api/users/me/wardrobe/2",
        &vip,
        json!({ "name": "  Festa \n junina " }),
    )
    .await;
    assert_eq!(
        (st, r),
        (200, json!({ "ok": true, "name": "Festa junina" }))
    );
    let (_, r) = call(&env, "GET", "/api/users/me/wardrobe", &vip, Value::Null).await;
    assert_eq!(r["slots"], 6);
    assert_eq!(r["items"][0]["name"], "Festa junina");

    // muda o perfil e veste a gaveta: volta a bio; fonte, efeito e pingente
    // que a pessoa não tem mais ficam de fora (o pingente existe: volta)
    sqlx::query("UPDATE `User` SET bio = 'mudei' WHERE id = ?")
        .bind(&vip)
        .execute(&env.db)
        .await
        .unwrap();
    let (st, r) = call(
        &env,
        "POST",
        "/api/users/me/wardrobe/2/apply",
        &vip,
        Value::Null,
    )
    .await;
    assert_eq!(st, 200, "{r}");
    assert_eq!(r["user"]["bio"], "oi");
    assert_eq!(r["skipped"], json!(["fonte", "efeito de texto"]));
    let (st, _) = call(
        &env,
        "POST",
        "/api/users/me/wardrobe/5/apply",
        &vip,
        Value::Null,
    )
    .await;
    assert_eq!(st, 404);

    let (st, r) = call(
        &env,
        "DELETE",
        "/api/users/me/wardrobe/2",
        &vip,
        Value::Null,
    )
    .await;
    assert_eq!((st, r), (200, json!({ "ok": true })));
    let (_, r) = call(&env, "GET", "/api/users/me/wardrobe", &vip, Value::Null).await;
    assert_eq!(r["items"], json!([]));
}
