// Coleções pequenas fora da Loja (dez/2026, pedido do dono): toda coleção que
// estava na vitrine com 2 itens ou menos é desativada UMA vez (marca em
// PlatformSettings.shopSmallCollectionsOffAt). Depois disso a staff liga de
// novo à vontade pelo painel, e o boot não mexe mais. Os itens continuam de
// quem já tem; só saem da vitrine junto com a coleção.
//
// Conta só o que a Loja mostra: efeitos de texto, fontes e estilos de perfil
// ativos (molduras e efeitos de perfil estão desligados na Loja).
// O banco carrega só na hora (o teste passa um banco de mentira).
const getPrisma = () => require('../config/prisma');

const SHOWN_KINDS = ['TEXTFX', 'FONT', 'STYLE'];
const MAX_ITEMS = 2;

async function pruneSmallCollections({ db = getPrisma() } = {}) {
  const settings = await db.platformSettings.findUnique({ where: { id: 'singleton' }, select: { shopSmallCollectionsOffAt: true } });
  if (settings?.shopSmallCollectionsOffAt) return { done: false, disabled: [] };
  const cols = await db.shopCollection.findMany({ where: { active: true, showInShop: true }, select: { id: true, name: true } });
  const counts = await db.shopItem.groupBy({
    by: ['collectionId'],
    where: { active: true, kind: { in: SHOWN_KINDS }, collectionId: { in: cols.map((c) => c.id) } },
    _count: { _all: true },
  });
  const n = new Map(counts.map((r) => [r.collectionId, r._count._all]));
  const small = cols.filter((c) => (n.get(c.id) || 0) <= MAX_ITEMS);
  if (small.length) await db.shopCollection.updateMany({ where: { id: { in: small.map((c) => c.id) } }, data: { active: false } });
  await db.platformSettings.upsert({
    where: { id: 'singleton' },
    update: { shopSmallCollectionsOffAt: new Date() },
    create: { id: 'singleton', shopSmallCollectionsOffAt: new Date() },
  });
  return { done: true, disabled: small.map((c) => `${c.name} (${n.get(c.id) || 0})`) };
}

module.exports = { pruneSmallCollections, MAX_ITEMS, SHOWN_KINDS };
