// Quem já usa uma moldura tem uma cópia dela na conta; depois de um seed a cópia
// precisa acompanhar a arte e o tamanho novos.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { syncEquipped, decoJson } = require('../scripts/sync-molduras-equipadas');

function fakeDb(users, decos) {
  const updates = [];
  return {
    updates,
    user: {
      findMany: async () => users.filter((u) => u.avatarDecoration != null).map((u) => ({ id: u.id, avatarDecoration: u.avatarDecoration })),
      update: async ({ where, data }) => { updates.push({ id: where.id, ...data }); users.find((u) => u.id === where.id).avatarDecoration = data.avatarDecoration; },
    },
    avatarDecoration: { findMany: async ({ where }) => decos.filter((d) => where.id.in.includes(d.id)) },
  };
}

test('a cópia de quem usa a moldura passa pra arte e pro tamanho novos', async () => {
  const novo = { id: 'd1', imageUrl: '/loja/assombrado/moldura-1.webp?v=4', scale: 1.784, offsetX: 0, offsetY: 0 };
  const users = [
    { id: 'u1', avatarDecoration: JSON.stringify({ id: 'd1', url: '/media/antiga.gif', s: 1.3, x: 0, y: 2 }) },
    { id: 'u2', avatarDecoration: decoJson(novo) },                                   // já está certa
    { id: 'u3', avatarDecoration: JSON.stringify({ id: 'sumiu', url: '/x.webp', s: 1.2, x: 0, y: 0 }) }, // moldura que não existe mais
    { id: 'u4', avatarDecoration: 'texto-antigo' },                                   // valor que não é JSON
    { id: 'u5', avatarDecoration: null },
  ];
  const db = fakeDb(users, [novo]);
  const r = await syncEquipped(db);
  assert.deepEqual(r, { using: 3, changed: 1 });
  assert.deepEqual(db.updates, [{ id: 'u1', avatarDecoration: decoJson(novo) }]);
  assert.equal(JSON.parse(users[0].avatarDecoration).s, 1.784);
  assert.equal(users[2].avatarDecoration.includes('sumiu'), true);
  assert.equal(users[3].avatarDecoration, 'texto-antigo');
});

test('o formato da cópia é o mesmo do painel da staff', () => {
  const fs = require('node:fs'); const path = require('node:path');
  const src = fs.readFileSync(path.resolve(__dirname, '../src/controllers/decorationsController.js'), 'utf8');
  assert.ok(src.includes('const decoJson = (d) => JSON.stringify({ id: d.id, url: d.imageUrl, s: d.scale, x: d.offsetX, y: d.offsetY });'));
});
