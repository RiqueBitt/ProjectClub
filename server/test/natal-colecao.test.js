const test = require('node:test');
const assert = require('node:assert');
const path = require('node:path');

// Coleção de Natal "Noite Feliz" (services/natalCollection.js): na primeira
// vez cria a coleção e põe estilo, fonte e efeito por 450 moedas ou 5 gemas;
// depois nunca mais mexe no que a staff editou.
const src = (p) => path.resolve(__dirname, '../src', p);
const stub = (rel, exports) => { const id = src(rel); require.cache[id] = { id, filename: id, loaded: true, exports }; };
stub('config/prisma.js', {});
stub('services/profileStyles.js', { ensureBuiltinStyles: async () => {} });
stub('services/textEffects.js', { ensureBuiltinTextEffects: async () => {} });
const { ensureNatalCollection, PRICE_COINS, PRICE_GEMS } = require('../src/services/natalCollection');

function fakeDb() {
  const cols = [];
  const items = [
    { key: 'style:natal', kind: 'STYLE', active: false, priceCoins: 2500, priceGems: null },
    { key: 'textfx:natal', kind: 'TEXTFX', active: true, priceCoins: 450, priceGems: null },
  ];
  return {
    cols, items,
    shopCollection: {
      findFirst: async ({ where }) => cols.find((c) => c.name === where.name) || null,
      create: async ({ data }) => { const c = { id: `c${cols.length + 1}`, ...data }; cols.push(c); return c; },
    },
    shopItem: {
      findUnique: async ({ where }) => items.find((i) => i.key === where.key) || null,
      create: async ({ data }) => { items.push({ ...data }); return data; },
      update: async ({ where, data }) => Object.assign(items.find((i) => i.key === where.key), data),
      updateMany: async ({ where, data }) => { const hit = items.filter((i) => i.key === where.key); hit.forEach((i) => Object.assign(i, data)); return { count: hit.length }; },
    },
  };
}

test('natal: cria a coleção com perfil, fonte e efeito por 450 moedas ou 5 gemas', async () => {
  const db = fakeDb();
  const r = await ensureNatalCollection({ db });
  assert.equal(r.created, true);
  assert.equal(db.cols.length, 1);
  assert.equal(db.cols[0].name, 'Noite Feliz');
  for (const key of ['style:natal', 'textfx:natal', 'natal:mountains-of-christmas']) {
    const it = db.items.find((i) => i.key === key);
    assert.ok(it, key);
    assert.equal(it.priceCoins, PRICE_COINS, key);
    assert.equal(it.priceGems, PRICE_GEMS, key);
    assert.equal(it.active, true, key);
    assert.equal(it.collectionId, db.cols[0].id, key);
  }
  assert.equal(PRICE_COINS, 450);
  assert.equal(PRICE_GEMS, 5);
  assert.equal(JSON.parse(db.items.find((i) => i.kind === 'FONT').data).family, 'Mountains of Christmas');
});

test('natal: depois de criada, não mexe mais (a staff edita à vontade)', async () => {
  const db = fakeDb();
  await ensureNatalCollection({ db });
  db.items.find((i) => i.key === 'style:natal').priceCoins = 999;
  const r = await ensureNatalCollection({ db });
  assert.equal(r.created, false);
  assert.equal(db.items.find((i) => i.key === 'style:natal').priceCoins, 999);
  assert.equal(db.cols.length, 1);
});
