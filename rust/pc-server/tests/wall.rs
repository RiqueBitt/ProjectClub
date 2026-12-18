//! `/api/scraps` e `/api/testimonials`: recados e depoimentos do perfil.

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
            format!("10.7.{}.{}", (n >> 8) as u8, n as u8),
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
async fn recados_no_mural() {
    let Some((env, calls)) = env().await else {
        return;
    };
    let (a, b) = (uid("ra"), uid("rb"));
    add_user(&env.db, &a, "").await;
    add_user(&env.db, &b, "").await;

    let path = format!("/api/scraps/{b}");
    let (st, r) = call(&env, "POST", &path, &a, json!({ "text": "   " })).await;
    assert_eq!(
        (st, r["error"].as_str()),
        (400, Some("Escreva algo antes de enviar."))
    );
    let (st, _) = call(&env, "POST", &path, &a, json!({ "text": 7 })).await;
    assert_eq!(st, 500, "número não tem .trim() no Node");
    let (st, r) = call(
        &env,
        "POST",
        "/api/scraps/ninguem",
        &a,
        json!({ "text": "oi" }),
    )
    .await;
    assert_eq!(
        (st, r["error"].as_str()),
        (404, Some("Usuário não encontrado."))
    );

    let (st, r) = call(
        &env,
        "POST",
        &path,
        &a,
        json!({ "text": "  e aí, beleza?  " }),
    )
    .await;
    assert_eq!(st, 201, "{r}");
    let s = &r["scrap"];
    assert_eq!(s["text"], "e aí, beleza?");
    let keys: Vec<&str> = s.as_object().unwrap().keys().map(String::as_str).collect();
    assert_eq!(
        keys,
        ["id", "authorId", "targetId", "text", "createdAt", "author"]
    );
    assert_eq!(s["author"]["id"], a.as_str());
    assert!(s["author"].get("email").is_none());
    let got = take(&calls).await;
    let emit = &got[0].1["emits"][0];
    assert_eq!(emit["to"], json!([format!("user:{b}")]));
    assert_eq!(emit["event"], "scrap:new");
    let id = s["id"].as_str().unwrap().to_string();

    // recado no próprio mural não avisa ninguém
    let (st, _) = call(
        &env,
        "POST",
        &format!("/api/scraps/{a}"),
        &a,
        json!({ "text": "meu" }),
    )
    .await;
    assert_eq!(st, 201);
    assert!(take(&calls).await.is_empty());

    let (st, r) = call(&env, "GET", &format!("{path}?page=abc"), &b, Value::Null).await;
    assert_eq!(st, 200);
    assert_eq!(
        (
            r["total"].as_i64(),
            r["page"].as_i64(),
            r["totalPages"].as_i64()
        ),
        (Some(1), Some(1), Some(1))
    );
    assert_eq!(r["scraps"][0]["id"], id.as_str());

    // um terceiro não apaga; o dono do mural apaga
    let c = uid("rc");
    add_user(&env.db, &c, "").await;
    let (st, r) = call(
        &env,
        "DELETE",
        &format!("/api/scraps/{id}"),
        &c,
        Value::Null,
    )
    .await;
    assert_eq!(
        (st, r["error"].as_str()),
        (404, Some("Recado não encontrado."))
    );
    let (st, r) = call(
        &env,
        "DELETE",
        &format!("/api/scraps/{id}"),
        &b,
        Value::Null,
    )
    .await;
    assert_eq!((st, r), (200, json!({ "ok": true })));
}

#[tokio::test]
async fn depoimentos_com_aprovacao() {
    let Some((env, calls)) = env().await else {
        return;
    };
    let (a, b) = (uid("ta"), uid("tb"));
    add_user(&env.db, &a, "").await;
    add_user(&env.db, &b, "").await;
    let path = format!("/api/testimonials/{b}");

    let (st, r) = call(
        &env,
        "POST",
        &format!("/api/testimonials/{a}"),
        &a,
        json!({ "text": "eu" }),
    )
    .await;
    assert_eq!(
        (st, r["error"].as_str()),
        (
            400,
            Some("Você não pode escrever um depoimento pra si mesmo.")
        )
    );
    let (st, r) = call(
        &env,
        "POST",
        &path,
        &a,
        json!({ "text": "Pessoa incrível!" }),
    )
    .await;
    assert_eq!(st, 201, "{r}");
    let t = r["testimonial"].clone();
    assert_eq!(t["status"], "PENDING");
    let keys: Vec<&str> = t.as_object().unwrap().keys().map(String::as_str).collect();
    assert_eq!(
        keys,
        [
            "id",
            "authorId",
            "targetId",
            "text",
            "status",
            "createdAt",
            "author"
        ]
    );
    let (st, r) = call(&env, "POST", &path, &a, json!({ "text": "de novo" })).await;
    assert_eq!(
        (st, r["error"].as_str()),
        (409, Some("Você já escreveu um depoimento pra essa pessoa."))
    );
    let got = take(&calls).await;
    assert_eq!(got[0].1["emits"][0]["event"], "testimonial:new-pending");

    // pendente não aparece no perfil, só pra quem recebeu
    let (_, r) = call(&env, "GET", &path, &a, Value::Null).await;
    assert_eq!(r["total"], 0);
    let (_, r) = call(
        &env,
        "GET",
        "/api/testimonials/pending/mine",
        &b,
        Value::Null,
    )
    .await;
    assert_eq!(r["testimonials"].as_array().unwrap().len(), 1);

    let id = t["id"].as_str().unwrap().to_string();
    let resp = format!("/api/testimonials/{id}/respond");
    let (st, _) = call(&env, "POST", &resp, &a, json!({ "action": "approve" })).await;
    assert_eq!(st, 404, "só quem recebeu decide");
    let (st, r) = call(&env, "POST", &resp, &b, json!({ "action": "talvez" })).await;
    assert_eq!((st, r["error"].as_str()), (400, Some("Ação inválida.")));
    let (st, r) = call(&env, "POST", &resp, &b, json!({ "action": "approve" })).await;
    assert_eq!(st, 200);
    assert_eq!(r["testimonial"]["status"], "APPROVED");
    let got = take(&calls).await;
    let emit = &got[0].1["emits"][0];
    assert_eq!(
        (emit["event"].as_str(), emit["to"].clone()),
        (Some("testimonial:approved"), json!([format!("user:{a}")]))
    );
    let (_, r) = call(&env, "GET", &path, &a, Value::Null).await;
    assert_eq!(r["total"], 1);

    let (st, _) = call(
        &env,
        "DELETE",
        &format!("/api/testimonials/{id}"),
        &a,
        Value::Null,
    )
    .await;
    assert_eq!(st, 200, "quem escreveu também apaga");
}
