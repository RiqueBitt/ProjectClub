//! Rotas pequenas portadas: aniversariantes, avisos, rankings e companhia.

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
            format!("10.10.{}.{}", (n >> 8) as u8, n as u8),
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

async fn befriend(env: &Env, a: &str, b: &str) {
    sqlx::query("INSERT INTO Friendship (id, requesterId, addresseeId, status, createdAt, updatedAt) VALUES (UUID(), ?, ?, 'ACCEPTED', UTC_TIMESTAMP(3), UTC_TIMESTAMP(3))")
        .bind(a)
        .bind(b)
        .execute(&env.db)
        .await
        .unwrap();
}

#[tokio::test]
async fn aniversariantes_entre_amigos() {
    let Some((env, _calls)) = env().await else {
        return;
    };
    let (me, hoje, logo, longe, estranho) = (uid("ba"), uid("bh"), uid("bl"), uid("bf"), uid("bx"));
    add_user(&env.db, &me, "").await;
    add_user(
        &env.db,
        &hoje,
        ", birthDate|, UTC_DATE() - INTERVAL 20 YEAR",
    )
    .await;
    add_user(
        &env.db,
        &logo,
        ", birthDate|, UTC_DATE() - INTERVAL 20 YEAR + INTERVAL 3 DAY",
    )
    .await;
    add_user(
        &env.db,
        &longe,
        ", birthDate|, UTC_DATE() - INTERVAL 20 YEAR + INTERVAL 40 DAY",
    )
    .await;
    add_user(
        &env.db,
        &estranho,
        ", birthDate|, UTC_DATE() - INTERVAL 20 YEAR",
    )
    .await;
    let (st, r) = call(&env, "GET", "/api/birthdays/upcoming", &me, Value::Null).await;
    assert_eq!((st, r), (200, json!({ "today": [], "upcoming": [] })));
    for f in [&hoje, &logo, &longe] {
        befriend(&env, &me, f).await;
    }
    let (_, r) = call(&env, "GET", "/api/birthdays/upcoming", &me, Value::Null).await;
    assert_eq!(r["today"].as_array().unwrap().len(), 1);
    assert_eq!(r["today"][0]["id"], hoje.as_str());
    let keys: Vec<&str> = r["today"][0]
        .as_object()
        .unwrap()
        .keys()
        .map(String::as_str)
        .collect();
    assert_eq!(
        keys,
        [
            "id",
            "displayName",
            "username",
            "avatarUrl",
            "profileColor",
            "day",
            "month"
        ]
    );
    assert_eq!(r["upcoming"].as_array().unwrap().len(), 1);
    assert_eq!(r["upcoming"][0]["id"], logo.as_str());
}

#[tokio::test]
async fn avisos_salvos() {
    let Some((env, _calls)) = env().await else {
        return;
    };
    let (a, b) = (uid("na"), uid("nb"));
    add_user(&env.db, &a, "").await;
    add_user(&env.db, &b, "").await;
    for (id, user, data) in [
        ("n1", &a, "{\"x\":1}"),
        ("n2", &a, "quebrado"),
        ("n3", &b, ""),
    ] {
        sqlx::query("INSERT INTO UserNotice (id, userId, kind, title, data, createdAt) VALUES (?, ?, 'K', 'T', ?, UTC_TIMESTAMP(3))")
            .bind(format!("{id}{a}"))
            .bind(user)
            .bind(data)
            .execute(&env.db)
            .await
            .unwrap();
    }
    let (st, r) = call(&env, "GET", "/api/notices", &a, Value::Null).await;
    assert_eq!(st, 200);
    assert_eq!(r["unread"], 2);
    let n = r["notices"].as_array().unwrap();
    assert_eq!(n.len(), 2);
    let keys: Vec<&str> = n[0]
        .as_object()
        .unwrap()
        .keys()
        .map(String::as_str)
        .collect();
    assert_eq!(
        keys,
        [
            "id",
            "kind",
            "title",
            "body",
            "link",
            "data",
            "readAt",
            "createdAt"
        ]
    );
    let datas: Vec<Value> = n.iter().map(|x| x["data"].clone()).collect();
    assert!(datas.contains(&json!({ "x": 1 })) && datas.contains(&Value::Null));

    // não mexe no aviso dos outros
    let (st, _) = call(
        &env,
        "POST",
        &format!("/api/notices/n3{a}/read"),
        &a,
        Value::Null,
    )
    .await;
    assert_eq!(st, 200);
    let (_, r) = call(&env, "GET", "/api/notices", &b, Value::Null).await;
    assert_eq!(r["unread"], 1);
    call(
        &env,
        "POST",
        &format!("/api/notices/n1{a}/read"),
        &a,
        Value::Null,
    )
    .await;
    let (_, r) = call(&env, "GET", "/api/notices", &a, Value::Null).await;
    assert_eq!(r["unread"], 1);
    call(&env, "POST", "/api/notices/read-all", &a, Value::Null).await;
    let (_, r) = call(&env, "GET", "/api/notices", &a, Value::Null).await;
    assert_eq!(r["unread"], 0);
    let (st, r) = call(
        &env,
        "DELETE",
        &format!("/api/notices/n2{a}"),
        &a,
        Value::Null,
    )
    .await;
    assert_eq!((st, r), (200, json!({ "ok": true })));
    let (_, r) = call(&env, "GET", "/api/notices", &a, Value::Null).await;
    assert_eq!(r["notices"].as_array().unwrap().len(), 1);
}

#[tokio::test]
async fn rankings_entre_amigos() {
    let Some((env, _calls)) = env().await else {
        return;
    };
    let (a, b, cc) = (uid("ka"), uid("kb"), uid("kc"));
    for u in [&a, &b, &cc] {
        add_user(&env.db, u, "").await;
    }
    let (_, r) = call(
        &env,
        "GET",
        "/api/rankings/top-among-friends",
        &a,
        Value::Null,
    )
    .await;
    assert_eq!(
        r,
        json!({ "rankings": { "FUNNY": [], "TRUSTWORTHY": [], "CREATIVE": [], "COOL": [] } })
    );
    let (st, r) = call(
        &env,
        "POST",
        &format!("/api/rankings/{b}"),
        &a,
        json!({ "category": "LINDO" }),
    )
    .await;
    assert_eq!(
        (st, r["error"].as_str()),
        (400, Some("Categoria inválida."))
    );
    let (st, r) = call(
        &env,
        "POST",
        &format!("/api/rankings/{a}"),
        &a,
        json!({ "category": "FUNNY" }),
    )
    .await;
    assert_eq!(
        (st, r["error"].as_str()),
        (400, Some("Você não pode votar em si mesmo."))
    );
    let (st, _) = call(
        &env,
        "POST",
        &format!("/api/rankings/{b}"),
        &a,
        json!({ "category": "FUNNY" }),
    )
    .await;
    assert_eq!(st, 200);
    call(
        &env,
        "POST",
        &format!("/api/rankings/{b}"),
        &cc,
        json!({ "category": "FUNNY" }),
    )
    .await;
    // trocar o voto não soma
    call(
        &env,
        "POST",
        &format!("/api/rankings/{cc}"),
        &a,
        json!({ "category": "FUNNY" }),
    )
    .await;
    let (_, r) = call(&env, "GET", "/api/rankings/mine", &a, Value::Null).await;
    assert_eq!(r["votes"].as_array().unwrap().len(), 1);
    assert_eq!(r["votes"][0]["target"]["id"], cc.as_str());
    befriend(&env, &a, &b).await;
    befriend(&env, &cc, &a).await;
    let (_, r) = call(
        &env,
        "GET",
        "/api/rankings/top-among-friends",
        &a,
        Value::Null,
    )
    .await;
    let funny = r["rankings"]["FUNNY"].as_array().unwrap();
    assert_eq!(funny.len(), 2);
    assert_eq!(
        (funny[0]["user"]["id"].as_str(), funny[0]["votes"].as_i64()),
        (Some(b.as_str()), Some(1))
    );
}

#[tokio::test]
async fn namoro_confirmado_pelos_dois() {
    let Some((env, calls)) = env().await else {
        return;
    };
    let (a, b) = (uid("ra"), uid("rb"));
    add_user(&env.db, &a, "").await;
    add_user(&env.db, &b, "").await;
    let (st, r) = call(
        &env,
        "POST",
        "/api/relationships/request",
        &a,
        json!({ "partnerId": a }),
    )
    .await;
    assert_eq!(
        (st, r["error"].as_str()),
        (400, Some("Você não pode namorar consigo mesmo."))
    );
    let (st, r) = call(
        &env,
        "POST",
        "/api/relationships/request",
        &a,
        json!({ "partnerId": b }),
    )
    .await;
    assert_eq!(st, 201, "{r}");
    let id = r["request"]["id"].as_str().unwrap().to_string();
    let got = take(&calls).await;
    let from = &got[0].1["emits"][0]["payload"]["from"];
    assert_eq!(from["id"], a.as_str());
    assert!(
        from.get("email").is_none() && from.get("passwordHash").is_none(),
        "só os campos públicos"
    );
    let (st, _) = call(
        &env,
        "POST",
        "/api/relationships/request",
        &b,
        json!({ "partnerId": a }),
    )
    .await;
    assert_eq!(st, 409);
    let (_, r) = call(
        &env,
        "GET",
        "/api/relationships/pending/mine",
        &b,
        Value::Null,
    )
    .await;
    assert_eq!(r["requests"][0]["requester"]["id"], a.as_str());
    let (st, _) = call(
        &env,
        "POST",
        &format!("/api/relationships/{id}/respond"),
        &a,
        json!({ "action": "accept" }),
    )
    .await;
    assert_eq!(st, 404, "só quem recebeu responde");
    let (st, r) = call(
        &env,
        "POST",
        &format!("/api/relationships/{id}/respond"),
        &b,
        json!({ "action": "accept" }),
    )
    .await;
    assert_eq!((st, r), (200, json!({ "ok": true })));
    let (_, r) = call(&env, "GET", &format!("/api/users/{a}"), &b, Value::Null).await;
    assert_eq!(r["user"]["relationshipPartnerId"], b.as_str());
    let (st, _) = call(&env, "POST", "/api/relationships/end", &a, Value::Null).await;
    assert_eq!(st, 200);
    let (st, r) = call(&env, "POST", "/api/relationships/end", &b, Value::Null).await;
    assert_eq!(
        (st, r["error"].as_str()),
        (400, Some("Você não está em um relacionamento confirmado."))
    );
}

#[tokio::test]
async fn lembretes() {
    let Some((env, _calls)) = env().await else {
        return;
    };
    let (a, b) = (uid("la"), uid("lb"));
    add_user(&env.db, &a, "").await;
    add_user(&env.db, &b, "").await;
    let (st, r) = call(
        &env,
        "POST",
        "/api/reminders/preview",
        &a,
        json!({ "when": "xyz" }),
    )
    .await;
    assert_eq!(
        (st, r["error"].as_str()),
        (400, Some("Não entendi o horário."))
    );
    let (st, r) = call(
        &env,
        "POST",
        "/api/reminders/preview",
        &a,
        json!({ "when": "em 2h" }),
    )
    .await;
    assert_eq!(st, 200);
    assert!(r["dueAt"].as_str().unwrap().ends_with('Z'));

    let (st, r) = call(
        &env,
        "POST",
        "/api/reminders",
        &a,
        json!({ "text": "x", "when": "nunca" }),
    )
    .await;
    assert_eq!(st, 400);
    assert!(
        r["error"]
            .as_str()
            .unwrap()
            .starts_with("Não entendi o horário.")
    );
    let (_, r) = call(
        &env,
        "POST",
        "/api/reminders",
        &a,
        json!({ "text": "  ", "when": "em 2h" }),
    )
    .await;
    assert_eq!(r["error"], "Escreva do que você quer lembrar.");
    let (_, r) = call(&env, "POST", "/api/reminders", &a, json!({ "text": "x" })).await;
    assert_eq!(r["error"], "Horário inválido.");
    let (_, r) = call(
        &env,
        "POST",
        "/api/reminders",
        &a,
        json!({ "text": "x", "dueAt": "2020-01-01T00:00:00.000Z" }),
    )
    .await;
    assert_eq!(r["error"], "Escolha um horário no futuro.");

    let (st, r) = call(
        &env,
        "POST",
        "/api/reminders",
        &a,
        json!({ "text": " tomar água ", "when": "em 30m", "link": "/canal/1", "messageId": "m1" }),
    )
    .await;
    assert_eq!(st, 201, "{r}");
    let rem = r["reminder"].clone();
    let keys: Vec<&str> = rem
        .as_object()
        .unwrap()
        .keys()
        .map(String::as_str)
        .collect();
    assert_eq!(
        keys,
        [
            "id",
            "text",
            "link",
            "messageId",
            "dueAt",
            "firedAt",
            "createdAt"
        ]
    );
    assert_eq!(
        (rem["text"].as_str(), rem["link"].as_str()),
        (Some("tomar água"), Some("/canal/1"))
    );
    let (_, r) = call(
        &env,
        "POST",
        "/api/reminders",
        &a,
        json!({ "text": "y", "when": "em 1h", "link": "https://fora" }),
    )
    .await;
    assert!(r["reminder"]["link"].is_null(), "só link do próprio site");

    let (_, r) = call(&env, "GET", "/api/reminders", &a, Value::Null).await;
    let active = r["active"].as_array().unwrap();
    assert_eq!(active.len(), 2);
    assert_eq!(active[0]["text"], "tomar água", "o mais perto primeiro");
    assert_eq!(r["fired"], json!([]));

    let id = rem["id"].as_str().unwrap();
    let (st, _) = call(
        &env,
        "DELETE",
        &format!("/api/reminders/{id}"),
        &b,
        Value::Null,
    )
    .await;
    assert_eq!(st, 404, "só o dono apaga");
    let (st, r) = call(
        &env,
        "DELETE",
        &format!("/api/reminders/{id}"),
        &a,
        Value::Null,
    )
    .await;
    assert_eq!((st, r), (200, json!({ "ok": true })));
}

#[tokio::test]
async fn meta_de_doacoes() {
    let Some((env, calls)) = env().await else {
        return;
    };
    let (adm, user) = (uid("da"), uid("du"));
    add_user(&env.db, &adm, ", platformRole|, 'ADMIN'").await;
    add_user(&env.db, &user, "").await;
    // banco novo de teste: sem linha ainda (o padrão)
    let (st, r) = call(&env, "GET", "/api/donation-goal", &user, Value::Null).await;
    assert_eq!(st, 200);
    assert_eq!(
        r,
        json!({ "enabled": false, "title": "Meta do mês", "description": null, "target": 0, "raised": 0, "showDonors": true, "recent": [], "updatedAt": null })
    );
    let (st, r) = call(
        &env,
        "PUT",
        "/api/donation-goal",
        &user,
        json!({ "enabled": true }),
    )
    .await;
    assert_eq!(
        (st, r["error"].as_str()),
        (
            403,
            Some("Acesso restrito a administradores da plataforma.")
        )
    );
    let (st, r) = call(
        &env,
        "PUT",
        "/api/donation-goal",
        &adm,
        json!({ "target": -5 }),
    )
    .await;
    assert_eq!(
        (st, r["error"].as_str()),
        (400, Some("Valor da meta inválido."))
    );
    let (st, r) = call(
        &env,
        "PUT",
        "/api/donation-goal",
        &adm,
        json!({ "enabled": 1, "title": "  ", "target": "150.5" }),
    )
    .await;
    assert_eq!(st, 200, "{r}");
    assert_eq!(
        (
            r["enabled"].clone(),
            r["title"].clone(),
            r["target"].clone()
        ),
        (json!(true), json!("Meta do mês"), json!(15050))
    );
    let got = take(&calls).await;
    assert_eq!(got[0].1["emits"][0]["to"], json!([]), "pra todo mundo");
    assert_eq!(got[0].1["emits"][0]["event"], "donation-goal:update");

    let (st, _) = call(
        &env,
        "POST",
        "/api/donation-goal/entries",
        &adm,
        json!({ "amount": 0 }),
    )
    .await;
    assert_eq!(st, 400);
    let (_, r) = call(
        &env,
        "POST",
        "/api/donation-goal/entries",
        &adm,
        json!({ "amount": 20, "donorName": " Ana " }),
    )
    .await;
    assert_eq!(r["raised"], 2000);
    assert_eq!(
        r["recent"][0],
        json!({ "amount": 2000, "donorName": "Ana", "createdAt": r["recent"][0]["createdAt"] })
    );
    let (_, r) = call(&env, "GET", "/api/donation-goal/entries", &adm, Value::Null).await;
    let e = &r["entries"][0];
    assert_eq!(e["actorName"], format!("Nome {adm}"));
    let id = e["id"].as_str().unwrap().to_string();
    let (_, r) = call(
        &env,
        "DELETE",
        &format!("/api/donation-goal/entries/{id}"),
        &adm,
        Value::Null,
    )
    .await;
    assert_eq!(r["raised"], 0);
    let (st, _) = call(
        &env,
        "DELETE",
        &format!("/api/donation-goal/entries/{id}"),
        &adm,
        Value::Null,
    )
    .await;
    assert_eq!(st, 404);
}

#[tokio::test]
async fn conquistas() {
    let Some((env, calls)) = env().await else {
        return;
    };
    let (staff, user, amigo) = (uid("ca"), uid("cu"), uid("cf"));
    add_user(&env.db, &staff, ", platformRole|, 'MODERATOR'").await;
    add_user(&env.db, &user, "").await;
    add_user(&env.db, &amigo, "").await;
    befriend(&env, &user, &amigo).await;

    let (st, r) = call(&env, "POST", "/api/achievements/admin", &user, json!({})).await;
    assert_eq!((st, r["error"].as_str()), (403, Some("Sem permissão.")));
    let (st, r) = call(
        &env,
        "POST",
        "/api/achievements/admin",
        &staff,
        json!({ "key": "x", "name": " ", "description": "d" }),
    )
    .await;
    assert_eq!(
        (st, r["error"].as_str()),
        (400, Some("Preencha chave, nome e descrição."))
    );
    let (st, r) = call(
        &env,
        "POST",
        "/api/achievements/admin",
        &staff,
        json!({ "key": "x", "name": "n", "description": "d", "progressType": "NADA", "target": 1 }),
    )
    .await;
    assert_eq!(
        (st, r["error"].as_str()),
        (400, Some("Tipo de progresso inválido."))
    );
    let (st, r) = call(
        &env,
        "POST",
        "/api/achievements/admin",
        &staff,
        json!({ "key": "Dois Amigos!", "name": " Social ", "description": "Tenha 2 amigos", "progressType": "FRIENDS_COUNT", "target": "2", "rarity": "EPIC" }),
    )
    .await;
    assert_eq!(st, 201, "{r}");
    let a = r["achievement"].clone();
    assert_eq!(
        (
            a["key"].as_str(),
            a["name"].as_str(),
            a["target"].as_i64(),
            a["rarity"].as_str()
        ),
        (Some("dois_amigos_"), Some("Social"), Some(2), Some("EPIC"))
    );
    let got = take(&calls).await;
    assert_eq!(got[0].1["emits"][0]["event"], "achievement:catalog-update");
    let (st, _) = call(&env, "POST", "/api/achievements/admin", &staff, json!({ "key": "dois amigos!", "name": "n", "description": "d", "progressType": "FRIENDS_COUNT", "target": 1 })).await;
    assert_eq!(st, 409);

    // secreta: "???" até desbloquear
    let (_, r) = call(&env, "POST", "/api/achievements/admin", &staff, json!({ "key": "segredo", "name": "S", "description": "d", "progressType": "POSTS_CREATED", "target": 1 })).await;
    let secret_id = r["achievement"]["id"].as_str().unwrap().to_string();
    let (st, r) = call(
        &env,
        "PATCH",
        &format!("/api/achievements/admin/{secret_id}"),
        &staff,
        json!({ "hidden": 1 }),
    )
    .await;
    assert_eq!(
        (st, r["achievement"]["hidden"].as_bool()),
        (200, Some(true))
    );

    let (_, r) = call(&env, "GET", "/api/achievements", &user, Value::Null).await;
    let list = r["achievements"].as_array().unwrap();
    let social = list.iter().find(|x| x["key"] == "dois_amigos_").unwrap();
    assert_eq!(
        (social["progress"].as_i64(), social["unlocked"].as_bool()),
        (Some(1), Some(false))
    );
    let keys: Vec<&str> = social
        .as_object()
        .unwrap()
        .keys()
        .map(String::as_str)
        .collect();
    assert_eq!(
        keys,
        [
            "id",
            "key",
            "name",
            "description",
            "iconUrl",
            "rarity",
            "progressType",
            "target",
            "position",
            "enabled",
            "hidden",
            "createdAt",
            "unlocked",
            "unlockedAt",
            "progress"
        ]
    );
    let masked = list.iter().find(|x| x["id"] == secret_id.as_str()).unwrap();
    assert_eq!(
        (masked["name"].as_str(), masked["progressType"].as_str()),
        (Some("???"), Some("SECRET"))
    );

    let (st, r) = call(
        &env,
        "DELETE",
        &format!("/api/achievements/admin/{secret_id}"),
        &staff,
        Value::Null,
    )
    .await;
    assert_eq!((st, r), (200, json!({ "deleted": true })));
    let (_, r) = call(&env, "GET", "/api/achievements/admin", &staff, Value::Null).await;
    assert_eq!(r["achievements"].as_array().unwrap().len(), 1);
    assert_eq!(
        r["rarities"],
        json!(["COMMON", "RARE", "EPIC", "LEGENDARY"])
    );
}

#[tokio::test]
async fn notificacoes_por_canal() {
    let Some((env, calls)) = env().await else {
        return;
    };
    let me = uid("oa");
    add_user(&env.db, &me, "").await;
    let (ch, hidden, cat) = (uid("ch"), uid("hd"), uid("ct"));
    for sql in [
        format!(
            "INSERT INTO Role (id, name, permissions, isDefault, updatedAt) VALUES ('every{me}', '@everyone', '1', true, UTC_TIMESTAMP(3))"
        ),
        format!(
            "INSERT INTO Category (id, name, updatedAt) VALUES ('{cat}', 'Cat', UTC_TIMESTAMP(3))"
        ),
        format!(
            "INSERT INTO Channel (id, name, categoryId, updatedAt) VALUES ('{ch}', 'geral', '{cat}', UTC_TIMESTAMP(3))"
        ),
        format!(
            "INSERT INTO Channel (id, name, updatedAt) VALUES ('{hidden}', 'staff', UTC_TIMESTAMP(3))"
        ),
        format!(
            "INSERT INTO PermissionOverwrite (id, channelId, targetType, targetId, allow, deny) VALUES (UUID(), '{hidden}', 'ROLE', 'every{me}', '0', '1')"
        ),
    ] {
        sqlx::query(&sql).execute(&env.db).await.unwrap();
    }
    let put = |path: String| path;
    let (st, r) = call(
        &env,
        "PUT",
        &put(format!("/api/notification-overrides/canal/{ch}")),
        &me,
        json!({ "level": "ALL" }),
    )
    .await;
    assert_eq!((st, r["error"].as_str()), (400, Some("Alvo inválido.")));
    let (st, r) = call(
        &env,
        "PUT",
        &format!("/api/notification-overrides/channel/{hidden}"),
        &me,
        json!({ "level": "ALL" }),
    )
    .await;
    assert_eq!(
        (st, r["error"].as_str()),
        (404, Some("Canal não encontrado.")),
        "canal que a pessoa não vê"
    );
    let (st, r) = call(
        &env,
        "PUT",
        &format!("/api/notification-overrides/channel/{ch}"),
        &me,
        json!({}),
    )
    .await;
    assert_eq!((st, r["error"].as_str()), (400, Some("Nada para alterar.")));

    let (st, r) = call(
        &env,
        "PUT",
        &format!("/api/notification-overrides/channel/{ch}"),
        &me,
        json!({ "level": "none", "mute": { "minutes": 60 } }),
    )
    .await;
    assert_eq!(st, 200, "{r}");
    assert_eq!(r["targetKey"], format!("ch:{ch}"));
    let o = &r["override"];
    let keys: Vec<&str> = o.as_object().unwrap().keys().map(String::as_str).collect();
    assert_eq!(
        keys,
        [
            "id",
            "targetKey",
            "channelId",
            "categoryId",
            "level",
            "mutedUntil",
            "muteForever",
            "updatedAt"
        ]
    );
    assert_eq!(
        (o["level"].as_str(), o["muteForever"].as_bool()),
        (Some("NONE"), Some(false))
    );
    assert!(o["mutedUntil"].is_string());
    let got = take(&calls).await;
    assert_eq!(
        got[0].1["emits"][0]["event"],
        "notification-override:update"
    );

    // só o nível muda; o silêncio continua
    let (_, r) = call(
        &env,
        "PUT",
        &format!("/api/notification-overrides/channel/{ch}"),
        &me,
        json!({ "level": "MENTIONS" }),
    )
    .await;
    assert_eq!(r["override"]["level"], "MENTIONS");
    assert!(r["override"]["mutedUntil"].is_string());
    let (_, r) = call(
        &env,
        "PUT",
        &format!("/api/notification-overrides/category/{cat}"),
        &me,
        json!({ "mute": { "forever": true } }),
    )
    .await;
    assert_eq!(r["override"]["muteForever"], true);
    let (_, r) = call(&env, "GET", "/api/notification-overrides", &me, Value::Null).await;
    assert_eq!(r["overrides"].as_array().unwrap().len(), 2);

    // tudo de volta ao padrão: some
    let (_, r) = call(
        &env,
        "PUT",
        &format!("/api/notification-overrides/channel/{ch}"),
        &me,
        json!({ "level": "DEFAULT", "mute": null }),
    )
    .await;
    assert!(r["override"].is_null());
    let (_, r) = call(&env, "GET", "/api/notification-overrides", &me, Value::Null).await;
    assert_eq!(r["overrides"].as_array().unwrap().len(), 1);
}
