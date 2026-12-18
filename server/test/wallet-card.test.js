// Cartão da carteira: estilo por categoria de apoio e "Mostrar cartão".
const test = require('node:test');
const assert = require('node:assert');
const card = require('../src/services/walletCard');

function stubDb(users, owned = []) {
  const shares = [];
  return {
    shares, owned,
    userShopItem: {
      // owned: [{ userId, style, expiresAt? }]
      findMany: async ({ where }) => owned
        .filter((o) => o.userId === where.userId && (!o.expiresAt || o.expiresAt > new Date()))
        .map((o) => ({ item: { key: `card:${o.style}`, data: JSON.stringify({ style: o.style }) } })),
    },
    user: {
      findUnique: async ({ where }) => users.find((u) => u.id === where.id) || null,
      update: async ({ where, data }) => Object.assign(users.find((u) => u.id === where.id), data),
    },
    walletCardShare: {
      findFirst: async ({ where }) => [...shares].reverse().find((s) => s.userId === where.userId) || null,
      findUnique: async ({ where }) => shares.find((s) => s.id === where.id) || null,
      create: async ({ data }) => { const row = { id: `s${shares.length + 1}`, createdAt: new Date(), ...data }; shares.push(row); return row; },
    },
  };
}

test('cartão: estilo padrão de cada categoria e escolha limitada pela categoria', async () => {
  assert.equal(card.styleFor({ supporterTier: 'NONE' }), 'DEFAULT');
  assert.equal(card.styleFor({ supporterTier: 'SUBSCRIBER' }), 'GOLD');
  assert.equal(card.styleFor({ supporterTier: 'SUPER' }), 'RAINBOW');
  assert.equal(card.styleFor({ supporterTier: 'SUPER', walletCardStyle: 'GOLD' }), 'GOLD');
  // Assinatura venceu: volta pro que ainda pode usar.
  assert.equal(card.styleFor({ supporterTier: 'SUPER', supporterUntil: new Date(Date.now() - 1000), walletCardStyle: 'RAINBOW' }), 'DEFAULT');
  // Assinante não usa o arco-íris.
  assert.equal(card.styleFor({ supporterTier: 'SUBSCRIBER', walletCardStyle: 'RAINBOW' }), 'GOLD');

  const db = stubDb([{ id: 'ana', supporterTier: 'SUBSCRIBER' }, { id: 'bia', supporterTier: 'NONE' }]);
  assert.deepEqual(await card.setStyle(db, 'ana', 'default'), { style: 'DEFAULT', styles: ['DEFAULT', 'GOLD'] });
  await assert.rejects(card.setStyle(db, 'ana', 'RAINBOW'), (e) => e.status === 403);
  await assert.rejects(card.setStyle(db, 'bia', 'GOLD'), (e) => e.status === 403);
  await assert.rejects(card.setStyle(db, 'bia', 'roxo'), (e) => e.status === 400);
});

test('cartão: "Mostrar cartão" grava a foto do saldo e não deixa repetir em seguida', async () => {
  const db = stubDb([{ id: 'ana', coins: 1861, gems: 19, accountLevel: 7, supporterTier: 'SUPER', displayName: 'Ana', createdAt: new Date() }]);
  const { id } = await card.share(db, 'ana');
  db.user.findUnique = async () => ({ id: 'ana', displayName: 'Ana' });
  const got = await card.getShared(db, id);
  assert.equal(got.card.coins, 1861);
  assert.equal(got.card.gems, 19);
  assert.equal(got.card.style, 'RAINBOW');
  assert.equal(got.user.displayName, 'Ana');
  await assert.rejects(card.share(db, 'ana'), (e) => e.status === 429);
  await assert.rejects(card.getShared(db, 'nada'), (e) => e.status === 404);
});

test('cartão da Loja: só usa quem tem o item; item vencido não vale', async () => {
  const db = stubDb([{ id: 'bia', supporterTier: 'NONE' }], [
    { userId: 'bia', style: 'EMERALD' },
    { userId: 'bia', style: 'CARBON', expiresAt: new Date(Date.now() - 1000) },
  ]);
  await assert.rejects(card.setStyle(db, 'bia', 'SAKURA'), (e) => e.status === 403 && /Loja/.test(e.message));
  await assert.rejects(card.setStyle(db, 'bia', 'CARBON'), (e) => e.status === 403);
  assert.deepEqual(await card.setStyle(db, 'bia', 'emerald'), { style: 'EMERALD', styles: ['DEFAULT', 'EMERALD'] });
  // A staff pode dar o exclusivo: quem tem o item usa mesmo sem a categoria.
  db.owned.push({ userId: 'bia', style: 'GOLD' });
  assert.equal((await card.setStyle(db, 'bia', 'GOLD')).style, 'GOLD');
  const st = await card.cardState(db, { supporterTier: 'NONE', walletCardStyle: 'GOLD' }, 'bia');
  assert.deepEqual(st, { style: 'GOLD', styles: ['DEFAULT', 'EMERALD', 'GOLD'] });
  assert.equal(card.styleFor({ walletCardStyle: 'SAKURA' }, new Date(), ['EMERALD']), 'DEFAULT');
});

test('cartões no boot: cria os itens uma vez e dá o item a quem já usava o cartão de graça', async () => {
  const items = []; const owns = [];
  const users = [{ id: 'a', walletCardStyle: 'SAKURA' }, { id: 'b', walletCardStyle: 'DEFAULT' }];
  const db = {
    shopItem: {
      findUnique: async ({ where }) => items.find((i) => i.key === where.key) || null,
      create: async ({ data }) => { const it = { id: `i${items.length + 1}`, ...data }; items.push(it); return it; },
    },
    user: { findMany: async ({ where }) => users.filter((u) => u.walletCardStyle === where.walletCardStyle) },
    userShopItem: { create: async ({ data }) => { owns.push(data); return data; } },
  };
  const r = await card.ensureCardItems(db);
  assert.equal(r.created, 8);
  assert.equal(r.granted, 1);
  assert.deepEqual(owns, [{ userId: 'a', itemId: items.find((i) => i.key === 'card:SAKURA').id }]);
  const gold = items.find((i) => i.key === 'card:GOLD');
  assert.equal(gold.exclusiveTier, 'SUBSCRIBER');
  // Raridade saiu da Loja (dez/2026): o boot não grava mais.
  assert.ok(items.every((i) => i.rarity === undefined));
  assert.ok(items.every((i) => i.kind === 'CARD' && JSON.parse(i.data).style === i.key.slice(5)));
  assert.deepEqual(await card.ensureCardItems(db), { created: 0, granted: 0 });
});
