const test = require('node:test');
const assert = require('node:assert');
const { pruneSmallCollections } = require('../src/services/shopCollectionsPrune');

function fakeDb({ ranAt = null, cols, counts }) {
  const calls = { updateMany: [], upsert: 0 };
  return {
    calls,
    platformSettings: {
      findUnique: async () => (ranAt ? { shopSmallCollectionsOffAt: ranAt } : null),
      upsert: async () => { calls.upsert += 1; },
    },
    shopCollection: {
      findMany: async () => cols,
      updateMany: async (args) => { calls.updateMany.push(args); },
    },
    shopItem: { groupBy: async () => counts.map(([collectionId, n]) => ({ collectionId, _count: { _all: n } })) },
  };
}

test('desativa só coleções com 2 itens ou menos e marca que rodou', async () => {
  const db = fakeDb({
    cols: [{ id: 'a', name: 'Grande' }, { id: 'b', name: 'Duas' }, { id: 'c', name: 'Vazia' }, { id: 'd', name: 'Três' }],
    counts: [['a', 8], ['b', 2], ['d', 3]],
  });
  const r = await pruneSmallCollections({ db });
  assert.equal(r.done, true);
  assert.deepEqual(db.calls.updateMany[0].where.id.in.sort(), ['b', 'c']);
  assert.deepEqual(db.calls.updateMany[0].data, { active: false });
  assert.equal(db.calls.upsert, 1);
});

test('não roda de novo depois da primeira vez', async () => {
  const db = fakeDb({ ranAt: new Date(), cols: [{ id: 'b', name: 'Duas' }], counts: [['b', 1]] });
  const r = await pruneSmallCollections({ db });
  assert.equal(r.done, false);
  assert.equal(db.calls.updateMany.length, 0);
  assert.equal(db.calls.upsert, 0);
});
