const test = require('node:test');
const assert = require('node:assert');
const path = require('node:path');

// Cargo com "nome colorido na lista de membros" (Role.coloredHeader,
// controllers/roleController.js): o editar aceita ligar/desligar, não mexe
// quando o campo não vem, e o duplicar copia.
const src = (p) => path.resolve(__dirname, '../src', p);
function stub(rel, exports) {
  const id = src(rel);
  require.cache[id] = { id, filename: id, loaded: true, exports };
}
const base = { id: 'c1', name: 'Fundador', color: 'linear-gradient(135deg, #ff9500, #eeff00)', icon: '👑', permissions: '0', position: 3, isDefault: false, hoist: true, coloredHeader: false, mentionable: true };
let stored = { ...base };
const calls = [];
const roleApi = {
  findUnique: async () => ({ ...stored }),
  findMany: async () => [{ id: 'c1', isDefault: false }],
  update: async ({ data }) => { calls.push(['update', data]); stored = { ...stored, ...data }; return { ...stored }; },
  updateMany: async () => ({ count: 0 }),
  create: async ({ data }) => { calls.push(['create', data]); return { id: 'c2', ...data }; },
};
const prisma = { role: roleApi, $transaction: async (fn) => fn({ role: roleApi }) };
stub('config/prisma.js', prisma);
stub('services/authz.js', { requireCommunityPermission: async () => {}, getEffectivePermissions: async () => (1n << 62n) - 1n, getRoleCeiling: async () => Infinity });
const ctrl = require(src('controllers/roleController.js'));

function call(fn, { id = 'c1', body = {} } = {}) {
  return new Promise((resolve, reject) => {
    const res = { statusCode: 200, status(c) { this.statusCode = c; return this; }, json(b) { resolve({ status: this.statusCode, body: b }); } };
    const req = { params: { id }, body, user: { id: 'eu' }, app: { get: () => null } };
    Promise.resolve(fn(req, res, (err) => (err ? reject(err) : resolve({ status: 'next' })))).catch(reject);
  });
}

test('editar cargo: liga e desliga o nome colorido', async () => {
  calls.length = 0; stored = { ...base };
  let r = await call(ctrl.updateRole, { body: { coloredHeader: true } });
  assert.equal(r.status, 200);
  assert.deepEqual(calls[0], ['update', { coloredHeader: true }]);
  assert.equal(r.body.role.coloredHeader, true);
  r = await call(ctrl.updateRole, { body: { coloredHeader: 0 } });
  assert.deepEqual(calls[1], ['update', { coloredHeader: false }]);
  assert.equal(r.body.role.coloredHeader, false);
});

test('editar cargo: sem o campo, o nome colorido fica como estava', async () => {
  calls.length = 0; stored = { ...base, coloredHeader: true };
  const r = await call(ctrl.updateRole, { body: { hoist: false } });
  assert.deepEqual(calls[0], ['update', { hoist: false }]);
  assert.equal(r.body.role.coloredHeader, true);
});

test('duplicar cargo: a cópia leva o nome colorido', async () => {
  calls.length = 0; stored = { ...base, coloredHeader: true };
  const r = await call(ctrl.duplicateRole);
  assert.equal(r.status, 201);
  const created = calls.find((c) => c[0] === 'create')[1];
  assert.equal(created.coloredHeader, true);
  assert.equal(created.hoist, true);
});
