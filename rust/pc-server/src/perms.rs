//! Permissões de canal e da comunidade (services/permissions.js +
//! services/authz.js + services/instances.js), iguais ao Node.
//!
//! Os bits são os mesmos do Node (`BigInt` lá; `i128` aqui, que dá o mesmo
//! resultado nos `&`, `|` e `~` pra qualquer valor que caiba). Texto de
//! permissão que o `BigInt()` não aceita vira 0, como no Node.

use crate::db::{self, Db};
use crate::params;

pub const VIEW_CHANNEL: i128 = 1 << 0;
pub const SEND_MESSAGES: i128 = 1 << 1;
pub const ADMINISTRATOR: i128 = 1 << 19;

/// Todos os bits que existem (o que um ADMIN da plataforma tem).
pub const ALL_PERMISSIONS: i128 = (1 << 0)
    | (1 << 1)
    | (1 << 2)
    | (1 << 3)
    | (1 << 4)
    | (1 << 5)
    | (1 << 6)
    | (1 << 7)
    | (1 << 9)
    | (1 << 10)
    | (1 << 11)
    | (1 << 12)
    | (1 << 13)
    | (1 << 14)
    | (1 << 15)
    | (1 << 16)
    | (1 << 17)
    | (1 << 18)
    | (1 << 19)
    | (1 << 20)
    | (1 << 21)
    | (1 << 24)
    | (1 << 25)
    | (1 << 26)
    | (1 << 27)
    | (1 << 28)
    | (1 << 29)
    | (1 << 30)
    | (1 << 31);

/// `toBits`: `BigInt(texto ?? '0')`, ou 0 se não for número inteiro.
pub fn to_bits(v: Option<&str>) -> i128 {
    let t = v
        .unwrap_or("0")
        .trim_matches(|c: char| c.is_whitespace() || c == '\u{feff}');
    if t.is_empty() {
        return 0;
    }
    for (p, r) in [
        ("0x", 16),
        ("0X", 16),
        ("0o", 8),
        ("0O", 8),
        ("0b", 2),
        ("0B", 2),
    ] {
        if let Some(d) = t.strip_prefix(p) {
            return i128::from_str_radix(d, r).unwrap_or(0);
        }
    }
    let ok = t.strip_prefix(['+', '-']).unwrap_or(t);
    if ok.is_empty() || !ok.bytes().all(|b| b.is_ascii_digit()) {
        return 0;
    }
    t.parse().unwrap_or(0)
}

/// `has(bits, chave)`: ADMINISTRATOR passa em tudo.
pub fn has(bits: i128, perm: i128) -> bool {
    bits & ADMINISTRATOR != 0 || bits & perm != 0
}

struct Overwrite {
    target_type: String,
    target_id: String,
    allow: i128,
    deny: i128,
}

async fn overwrites(db: &Db, col: &str, id: &str) -> db::DbResult<Vec<Overwrite>> {
    let rows = db::all(
        db,
        &format!(
            "SELECT targetType, targetId, allow, deny FROM PermissionOverwrite WHERE {col} = ?"
        ),
        params![id],
    )
    .await?;
    let mut out = Vec::with_capacity(rows.len());
    for r in &rows {
        out.push(Overwrite {
            target_type: db::get(r, "targetType")?,
            target_id: db::get(r, "targetId")?,
            allow: to_bits(db::get::<Option<String>>(r, "allow")?.as_deref()),
            deny: to_bits(db::get::<Option<String>>(r, "deny")?.as_deref()),
        });
    }
    Ok(out)
}

/// `applyLayer`: @everyone, depois os cargos (juntos), depois a pessoa.
fn apply_layer(
    mut perms: i128,
    ows: &[Overwrite],
    everyone: Option<&str>,
    roles: &[String],
    member: &str,
) -> i128 {
    if let Some(o) = ows
        .iter()
        .find(|o| o.target_type == "ROLE" && Some(o.target_id.as_str()) == everyone)
    {
        perms = (perms & !o.deny) | o.allow;
    }
    let (mut allow, mut deny) = (0, 0);
    for o in ows {
        if o.target_type == "ROLE"
            && roles.contains(&o.target_id)
            && Some(o.target_id.as_str()) != everyone
        {
            allow |= o.allow;
            deny |= o.deny;
        }
    }
    perms = (perms & !deny) | allow;
    if let Some(o) = ows
        .iter()
        .find(|o| o.target_type == "MEMBER" && o.target_id == member)
    {
        perms = (perms & !o.deny) | o.allow;
    }
    perms
}

/// `instances.canAccess(user, instanceId)`: sem instância (ou "publica") =
/// todo mundo; instância que não existe mais = ninguém; ADMIN entra em todas.
pub async fn can_access_instance(
    db: &Db,
    user: &str,
    admin: bool,
    instance: Option<&str>,
) -> db::DbResult<bool> {
    let id = instance
        .map(|s| s.trim().to_lowercase())
        .filter(|s| !s.is_empty() && s != "publica");
    let Some(id) = id else { return Ok(true) };
    if db::first(
        db,
        "SELECT id FROM Instance WHERE id = ?",
        params![id.as_str()],
    )
    .await?
    .is_none()
    {
        return Ok(false);
    }
    if admin {
        return Ok(true);
    }
    Ok(db::first(
        db,
        "SELECT userId FROM InstanceMember WHERE instanceId = ? AND userId = ?",
        params![id.as_str(), user],
    )
    .await?
    .is_some())
}

/// `getEffectivePermissions(userId, channelId?)`.
pub async fn effective(db: &Db, user: &str, channel: Option<&str>) -> db::DbResult<i128> {
    let Some(role) = db::scalar::<Option<String>>(
        db,
        "SELECT platformRole FROM `User` WHERE id = ?",
        params![user],
    )
    .await?
    else {
        return Ok(0);
    };
    if role.as_deref() == Some("ADMIN") {
        return Ok(ALL_PERMISSIONS);
    }
    let mut roles: Vec<(String, i128)> = Vec::new();
    for r in &db::all(
        db,
        "SELECT r.id, r.permissions FROM UserRole ur JOIN Role r ON r.id = ur.roleId WHERE ur.userId = ?",
        params![user],
    )
    .await?
    {
        roles.push((db::get(r, "id")?, to_bits(db::get::<Option<String>>(r, "permissions")?.as_deref())));
    }
    let everyone = db::first(
        db,
        "SELECT id, permissions FROM Role WHERE isDefault = true LIMIT 1",
        vec![],
    )
    .await?;
    let everyone_id: Option<String> = match &everyone {
        Some(r) => Some(db::get(r, "id")?),
        None => None,
    };
    if let (Some(r), Some(id)) = (&everyone, &everyone_id)
        && !roles.iter().any(|(rid, _)| rid == id)
    {
        roles.push((
            id.clone(),
            to_bits(db::get::<Option<String>>(r, "permissions")?.as_deref()),
        ));
    }
    let mut base = roles.iter().fold(0, |acc, (_, p)| acc | p);
    let Some(ch) = channel else { return Ok(base) };
    let Some(row) = db::first(
        db,
        "SELECT categoryId, instanceId FROM Channel WHERE id = ?",
        params![ch],
    )
    .await?
    else {
        return Ok(base);
    };
    let category: Option<String> = db::get(&row, "categoryId")?;
    let instance: Option<String> = db::get(&row, "instanceId")?;
    if instance.is_some() && !can_access_instance(db, user, false, instance.as_deref()).await? {
        return Ok(0);
    }
    let role_ids: Vec<String> = roles.into_iter().map(|(id, _)| id).collect();
    if let Some(cat) = category {
        let ows = overwrites(db, "categoryId", &cat).await?;
        base = apply_layer(base, &ows, everyone_id.as_deref(), &role_ids, user);
    }
    let ows = overwrites(db, "channelId", ch).await?;
    Ok(apply_layer(
        base,
        &ows,
        everyone_id.as_deref(),
        &role_ids,
        user,
    ))
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn bits_como_o_bigint() {
        assert_eq!(to_bits(None), 0);
        assert_eq!(to_bits(Some("")), 0);
        assert_eq!(to_bits(Some(" 3 ")), 3);
        assert_eq!(to_bits(Some("0x10")), 16);
        assert_eq!(to_bits(Some("1.5")), 0);
        assert_eq!(to_bits(Some("abc")), 0);
        assert_eq!(to_bits(Some("-1")), -1);
        assert!(has(ADMINISTRATOR, VIEW_CHANNEL));
        assert!(!has(SEND_MESSAGES, VIEW_CHANNEL));
    }

    #[test]
    fn camadas_como_no_node() {
        let ow = |t: &str, id: &str, allow: i128, deny: i128| Overwrite {
            target_type: t.into(),
            target_id: id.into(),
            allow,
            deny,
        };
        let roles = vec!["mod".to_string(), "every".to_string()];
        // @everyone tira ver, o cargo devolve, a pessoa tira de novo
        let ows = [
            ow("ROLE", "every", 0, VIEW_CHANNEL),
            ow("ROLE", "mod", VIEW_CHANNEL, 0),
        ];
        assert_eq!(
            apply_layer(VIEW_CHANNEL, &ows, Some("every"), &roles, "u") & VIEW_CHANNEL,
            VIEW_CHANNEL
        );
        let ows = [
            ow("ROLE", "every", 0, VIEW_CHANNEL),
            ow("MEMBER", "u", 0, VIEW_CHANNEL),
            ow("ROLE", "mod", VIEW_CHANNEL, 0),
        ];
        assert_eq!(
            apply_layer(VIEW_CHANNEL, &ows, Some("every"), &roles, "u") & VIEW_CHANNEL,
            0
        );
    }
}
