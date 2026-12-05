//! `/api/fans`, `/api/traits`, `/api/profile-polls` e `/api/profile-visits`.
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
            format!("10.8.{}.{}", (n >> 8) as u8, n as u8),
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
async fn fas_e_tracos() {
    let Some((env, calls)) = env().await else {
        return;
    };
    let (a, b) = (uid("fa"), uid("fb"));
    add_user(&env.db, &a, "").await;
    add_user(&env.db, &b, "").await;

    let (st, r) = call(
        &env,
        "POST",
        &format!("/api/fans/{a}/toggle"),
        &a,
        Value::Null,
    )
    .await;
    assert_eq!(
        (st, r["error"].as_str()),
        (400, Some("Você não pode ser fã de si mesmo."))
    );
    let (st, r) = call(&env, "POST", "/api/fans/ninguem/toggle", &a, Value::Null).await;
    assert_eq!(
        (st, r["error"].as_str()),
        (404, Some("Usuário não encontrado."))
    );
    let (st, r) = call(
        &env,
        "POST",
        &format!("/api/fans/{b}/toggle"),
        &a,
        Value::Null,
    )
    .await;
    assert_eq!((st, r), (200, json!({ "isFan": true, "count": 1 })));
    let got = take(&calls).await;
    let emit = &got[0].1["emits"][0];
    assert_eq!(emit["event"], "fan:new");
    assert_eq!(
        emit["payload"],
        json!({ "fanId": a, "fanName": format!("Nome {a}") })
    );
    let (_, r) = call(&env, "GET", &format!("/api/fans/{b}"), &a, Value::Null).await;
    assert_eq!(r, json!({ "count": 1, "isFan": true }));
    let (_, r) = call(
        &env,
        "POST",
        &format!("/api/fans/{b}/toggle"),
        &a,
        Value::Null,
    )
    .await;
    assert_eq!(r, json!({ "isFan": false, "count": 0 }));

    let tp = format!("/api/traits/{b}/toggle");
    let (st, r) = call(&env, "POST", &tp, &a, json!({ "trait": "CHATO" })).await;
    assert_eq!((st, r["error"].as_str()), (400, Some("Traço inválido.")));
    let (st, r) = call(&env, "POST", &tp, &a, json!({ "trait": "COOL" })).await;
    assert_eq!(st, 200);
    assert_eq!(
        r,
        json!({ "TRUSTWORTHY": { "count": 0, "voted": false }, "COOL": { "count": 1, "voted": true }, "SEXY": { "count": 0, "voted": false } })
    );
    let keys: Vec<&str> = r.as_object().unwrap().keys().map(String::as_str).collect();
    assert_eq!(keys, ["TRUSTWORTHY", "COOL", "SEXY"]);
    let (_, r) = call(&env, "GET", &format!("/api/traits/{b}"), &b, Value::Null).await;
    assert_eq!(r["COOL"], json!({ "count": 1, "voted": false }));
}

#[tokio::test]
async fn enquetes_do_perfil() {
    let Some((env, _calls)) = env().await else {
        return;
    };
    let (a, b) = (uid("pa"), uid("pb"));
    add_user(&env.db, &a, "").await;
    add_user(&env.db, &b, "").await;

    let (st, r) = call(
        &env,
        "POST",
        "/api/profile-polls",
        &a,
        json!({ "question": " ", "options": ["a", "b"] }),
    )
    .await;
    assert_eq!(
        (st, r["error"].as_str()),
        (400, Some("Escreva uma pergunta."))
    );
    let (st, r) = call(
        &env,
        "POST",
        "/api/profile-polls",
        &a,
        json!({ "question": "Qual?", "options": ["a", "  "] }),
    )
    .await;
    assert_eq!(
        (st, r["error"].as_str()),
        (400, Some("Adicione pelo menos 2 opções."))
    );
    let (st, _) = call(
        &env,
        "POST",
        "/api/profile-polls",
        &a,
        json!({ "question": "Qual?", "options": ["a", 2] }),
    )
    .await;
    assert_eq!(st, 500);
    let (st, r) = call(
        &env,
        "POST",
        "/api/profile-polls",
        &a,
        json!({ "question": " Melhor jogo? ", "options": [" CP ", "Minecraft", null, "Roblox"] }),
    )
    .await;
    assert_eq!(st, 201, "{r}");
    let poll = r["poll"].clone();
    let keys: Vec<&str> = poll
        .as_object()
        .unwrap()
        .keys()
        .map(String::as_str)
        .collect();
    assert_eq!(
        keys,
        [
            "id",
            "question",
            "author",
            "createdAt",
            "totalVotes",
            "myVoteOptionId",
            "options"
        ]
    );
    assert_eq!(poll["question"], "Melhor jogo?");
    assert_eq!(poll["totalVotes"], 0);
    assert!(poll["myVoteOptionId"].is_null());
    let mut texts: Vec<&str> = poll["options"]
        .as_array()
        .unwrap()
        .iter()
        .map(|o| o["text"].as_str().unwrap())
        .collect();
    texts.sort();
    assert_eq!(texts, ["CP", "Minecraft", "Roblox"]);
    let pid = poll["id"].as_str().unwrap().to_string();
    let opt = |i: usize| poll["options"][i]["id"].as_str().unwrap().to_string();

    let (st, _) = call(
        &env,
        "POST",
        "/api/profile-polls",
        &a,
        json!({ "question": "2", "options": ["a", "b"] }),
    )
    .await;
    assert_eq!(st, 201);
    let (st, r) = call(
        &env,
        "POST",
        "/api/profile-polls",
        &a,
        json!({ "question": "3", "options": ["a", "b"] }),
    )
    .await;
    assert_eq!(
        (st, r["error"].as_str()),
        (
            409,
            Some("Você já tem 2 enquetes no seu perfil — apague uma antes de criar outra.")
        )
    );

    let vote = format!("/api/profile-polls/{pid}/vote");
    let (st, r) = call(&env, "POST", &vote, &b, json!({ "optionId": "nada" })).await;
    assert_eq!(
        (st, r["error"].as_str()),
        (404, Some("Opção não encontrada."))
    );
    let (st, _) = call(&env, "POST", &vote, &b, json!({})).await;
    assert_eq!(st, 500, "sem optionId o Prisma recusa");
    let (_, r) = call(&env, "POST", &vote, &b, json!({ "optionId": opt(0) })).await;
    assert_eq!(r["poll"]["totalVotes"], 1);
    // trocar de opção substitui o voto
    let (_, r) = call(&env, "POST", &vote, &b, json!({ "optionId": opt(1) })).await;
    assert_eq!(r["poll"]["totalVotes"], 1);
    assert_eq!(r["poll"]["myVoteOptionId"], opt(1).as_str());
    let (_, r) = call(&env, "POST", &vote, &a, json!({ "optionId": opt(1) })).await;
    let o1 = r["poll"]["options"]
        .as_array()
        .unwrap()
        .iter()
        .find(|o| o["id"] == opt(1).as_str())
        .unwrap()
        .clone();
    assert_eq!(
        (o1["votes"].as_i64(), o1["percent"].as_i64()),
        (Some(2), Some(100))
    );

    let (_, r) = call(
        &env,
        "GET",
        &format!("/api/profile-polls/author/{a}"),
        &b,
        Value::Null,
    )
    .await;
    let polls = r["polls"].as_array().unwrap();
    assert_eq!(polls.len(), 2);
    let mine = polls.iter().find(|p| p["id"] == pid.as_str()).unwrap();
    assert_eq!(mine["myVoteOptionId"], opt(1).as_str());

    let (st, _) = call(
        &env,
        "DELETE",
        &format!("/api/profile-polls/{pid}"),
        &b,
        Value::Null,
    )
    .await;
    assert_eq!(st, 404, "só quem criou apaga");
    let (st, r) = call(
        &env,
        "DELETE",
        &format!("/api/profile-polls/{pid}"),
        &a,
        Value::Null,
    )
    .await;
    assert_eq!((st, r), (200, json!({ "ok": true })));
}

#[tokio::test]
async fn visitas_so_o_dono_ve() {
    let Some((env, _calls)) = env().await else {
        return;
    };
    let (a, b) = (uid("va"), uid("vb"));
    add_user(&env.db, &a, "").await;
    add_user(&env.db, &b, "").await;
    for _ in 0..3 {
        let (st, r) = call(
            &env,
            "POST",
            &format!("/api/profile-visits/{b}"),
            &a,
            Value::Null,
        )
        .await;
        assert_eq!((st, r), (200, json!({ "ok": true })));
    }
    let (_, _) = call(
        &env,
        "POST",
        &format!("/api/profile-visits/{b}"),
        &b,
        Value::Null,
    )
    .await;
    let (st, r) = call(
        &env,
        "GET",
        &format!("/api/profile-visits/{b}"),
        &a,
        Value::Null,
    )
    .await;
    assert_eq!(
        (st, r["error"].as_str()),
        (403, Some("Só você pode ver quem visitou seu perfil."))
    );
    let (st, r) = call(
        &env,
        "GET",
        &format!("/api/profile-visits/{b}"),
        &b,
        Value::Null,
    )
    .await;
    assert_eq!(st, 200);
    assert_eq!(r["totalVisits"], 3);
    let v = &r["visits"][0];
    assert_eq!(
        (v["visitCount"].as_i64(), v["visitor"]["id"].as_str()),
        (Some(3), Some(a.as_str()))
    );
    let keys: Vec<&str> = v.as_object().unwrap().keys().map(String::as_str).collect();
    assert_eq!(
        keys,
        [
            "id",
            "visitorId",
            "targetId",
            "visitCount",
            "lastVisitAt",
            "visitor"
        ]
    );
}

#[tokio::test]
async fn resumo_do_perfil_junta_tudo() {
    let Some((env, _calls)) = env().await else {
        return;
    };
    let (a, b) = (uid("sa"), uid("sb"));
    add_user(&env.db, &a, "").await;
    add_user(&env.db, &b, "").await;
    call(
        &env,
        "POST",
        &format!("/api/fans/{b}/toggle"),
        &a,
        Value::Null,
    )
    .await;
    call(
        &env,
        "POST",
        &format!("/api/profile-visits/{b}"),
        &a,
        Value::Null,
    )
    .await;

    let (st, r) = call(&env, "GET", "/api/users/ninguem/summary", &a, Value::Null).await;
    assert_eq!(
        (st, r["error"].as_str()),
        (404, Some("Usuário não encontrado."))
    );

    // perfil de outra pessoa: sem visitantes
    let (st, r) = call(
        &env,
        "GET",
        &format!("/api/users/{b}/summary"),
        &a,
        Value::Null,
    )
    .await;
    assert_eq!(st, 200, "{r}");
    let keys: Vec<&str> = r.as_object().unwrap().keys().map(String::as_str).collect();
    assert_eq!(keys, ["profile", "fan", "traits", "polls"]);
    let (_, alone) = call(&env, "GET", &format!("/api/users/{b}"), &a, Value::Null).await;
    assert_eq!(r["profile"], alone, "mesmo corpo de GET /api/users/:id");
    assert_eq!(r["fan"], json!({ "count": 1, "isFan": true }));
    assert_eq!(r["polls"], json!({ "polls": [] }));

    // o próprio perfil: com visitantes
    let (_, r) = call(
        &env,
        "GET",
        &format!("/api/users/{b}/summary"),
        &b,
        Value::Null,
    )
    .await;
    assert_eq!(r["visitors"]["totalVisits"], 1);
    assert_eq!(r["fan"]["isFan"], false);
}
