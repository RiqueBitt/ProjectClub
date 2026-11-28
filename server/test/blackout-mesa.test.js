const test = require('node:test');
const assert = require('node:assert');
const path = require('node:path');

// Mesa do BLACKOUT na call: o window.claude falso (routes/blackoutMesaShim.js)
// e os caminhos que o servidor aceita (sockets/blackoutMesa.js).
const src = (p) => path.resolve(__dirname, '../src', p);
function stub(rel, exports) {
  const id = src(rel);
  require.cache[id] = { id, filename: id, loaded: true, exports };
}
stub('config/prisma.js', {});
stub('config/redis.js', { redis: {} });
stub('services/voiceRoomStore.js', {});
stub('services/authz.js', { getEffectivePermissions: async () => 0 });
stub('services/permissions.js', { has: () => false });

test('mesa: o código do navegador é JavaScript válido e só liga com ?pc=mesa', () => {
  const shim = require('../src/routes/blackoutMesaShim');
  assert.doesNotThrow(() => new Function(shim));
  assert.match(shim, /pc=mesa/);
  assert.match(shim, /window\.claude=/);
});

test('mesa: só aceita os documentos da mesa (nunca o conteúdo do compêndio)', () => {
  const { PATH } = require('../src/sockets/blackoutMesa');
  for (const ok of ['mesaTokens/t1', 'mesaSlots/s2', 'mesaGM/lobby', 'mesaCfg/turnos', 'fichas/abc~f1', 'mesaObjs/o_9'])
    assert.ok(PATH.test(ok), ok);
  for (const no of ['cfg/conteudo', 'mesaTokens/', 'users/x', 'mesaTokens/a/b', '../x', 'mesaGM/lob by'])
    assert.ok(!PATH.test(no), no);
});
