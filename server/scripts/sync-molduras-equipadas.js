// Quem está usando uma moldura guarda uma cópia dela na conta (User.avatarDecoration =
// JSON {id, url, s, x, y}), e é essa cópia que o app desenha em volta da foto. O painel
// da staff atualiza a cópia quando a moldura muda (decorationsController.syncEquipped);
// os seeds mexem direto no banco, então chamam isto no fim. Sem isso, quem já usava a
// moldura continua com a arte e o tamanho antigos.
//   node scripts/sync-molduras-equipadas.js
const decoJson = (d) => JSON.stringify({ id: d.id, url: d.imageUrl, s: d.scale, x: d.offsetX, y: d.offsetY });

async function syncEquipped(db) {
  const users = await db.user.findMany({ where: { avatarDecoration: { not: null } }, select: { id: true, avatarDecoration: true } });
  const wearing = new Map(); // conta -> id da moldura
  for (const u of users) {
    try { const j = JSON.parse(u.avatarDecoration); if (j && j.id) wearing.set(u.id, String(j.id)); } catch { /* valor antigo que não é JSON: fica como está */ }
  }
  if (!wearing.size) return { using: 0, changed: 0 };
  const rows = await db.avatarDecoration.findMany({ where: { id: { in: [...new Set(wearing.values())] } } });
  const fresh = new Map(rows.map((r) => [r.id, decoJson(r)]));
  let changed = 0;
  for (const u of users) {
    const want = fresh.get(wearing.get(u.id));
    if (!want || want === u.avatarDecoration) continue;
    await db.user.update({ where: { id: u.id }, data: { avatarDecoration: want } });
    changed += 1;
  }
  return { using: wearing.size, changed };
}

module.exports = { syncEquipped, decoJson };

if (require.main === module) {
  syncEquipped(require('../src/config/prisma'))
    .then((r) => { console.log(`molduras em uso: ${r.using} conta(s), ${r.changed} atualizada(s)`); process.exit(0); })
    .catch((err) => { console.error(err); process.exit(1); });
}
