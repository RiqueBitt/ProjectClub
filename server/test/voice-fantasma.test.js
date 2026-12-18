// "Saí da call e continuo aparecendo nela, com o tempo contando" — o que
// impede o fantasma: gravação atômica do participante, saída em fila com a
// entrada, lista em ordem e pro público certo, e a varredura que confere com
// o servidor de mídia. `node --test`, sem Redis nem rede de verdade.
const { test, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs');

// ---------------- Redis falso: cada comando só responde no tick seguinte,
// pra duas operações "ao mesmo tempo" se cruzarem como no servidor de verdade.
const hashes = new Map(); const sets = new Map();
const tick = () => new Promise((r) => { setImmediate(r); });
const fakeRedis = {
  async hget(k, f) { await tick(); return hashes.get(k)?.get(f) ?? null; },
  async hset(k, f, v) { await tick(); if (!hashes.has(k)) hashes.set(k, new Map()); hashes.get(k).set(f, v); return 1; },
  async hdel(k, f) { await tick(); const had = hashes.get(k)?.delete(f); if (hashes.get(k)?.size === 0) hashes.delete(k); return had ? 1 : 0; },
  async hlen(k) { await tick(); return hashes.get(k)?.size || 0; },
  async hexists(k, f) { await tick(); return hashes.get(k)?.has(f) ? 1 : 0; },
  async hgetall(k) { await tick(); return Object.fromEntries(hashes.get(k) || []); },
  async sadd(k, v) { if (!sets.has(k)) sets.set(k, new Set()); sets.get(k).add(v); return 1; },
  async srem(k, v) { return sets.get(k)?.delete(v) ? 1 : 0; },
  async smembers(k) { return [...(sets.get(k) || [])]; },
  on() {},
};
require.cache[path.resolve(__dirname, '../src/config/redis.js')] = { exports: { redis: fakeRedis }, loaded: true, id: 'redis' };

const store = require('../src/services/voiceRoomStore');
const voiceRoster = require('../src/services/voiceRoster');

const ROOM = 'voice:room:c1';
const inRoom = () => hashes.get(ROOM)?.has('u1') || false;
const saved = () => JSON.parse(hashes.get(ROOM).get('u1'));

beforeEach(() => { hashes.clear(); sets.clear(); delete fakeRedis.eval; });

// ---------------- participante: gravação atômica ----------------

test('updateParticipant: junta as mudanças e devolve o participante; quem não está na sala não é criado', async () => {
  await store.setParticipant('c1', 'u1', { socketId: 's1', muted: false });
  const updated = await store.updateParticipant('c1', 'u1', { muted: true });
  assert.deepEqual(updated, { socketId: 's1', muted: true });
  assert.deepEqual(saved(), { socketId: 's1', muted: true });
  assert.equal(await store.updateParticipant('c1', 'ninguem', { muted: true }), null);
  assert.equal(hashes.get(ROOM).has('ninguem'), false);
});

test('sair cruzando com uma atualização (falando, mexeu no app, mudo) não recria quem saiu', async () => {
  // Atualização começa primeiro, saída logo atrás: antes, o "lê e grava" lia
  // a pessoa, a saída apagava e a gravação a recriava — fantasma na call.
  await store.setParticipant('c1', 'u1', { socketId: 's1', lastActiveAt: 1 });
  await Promise.all([
    store.updateParticipant('c1', 'u1', { lastActiveAt: 2 }),
    store.removeParticipant('c1', 'u1'),
  ]);
  assert.equal(inRoom(), false, 'quem saiu não pode voltar pra lista');

  // Saída primeiro, atualização logo atrás.
  await store.setParticipant('c1', 'u1', { socketId: 's1', lastActiveAt: 1 });
  const [, late] = await Promise.all([
    store.removeParticipant('c1', 'u1'),
    store.updateParticipant('c1', 'u1', { lastActiveAt: 3 }),
  ]);
  assert.equal(late, null);
  assert.equal(inRoom(), false);

  // Várias atualizações e a saída misturadas.
  await store.setParticipant('c1', 'u1', { socketId: 's1', n: 0 });
  await Promise.all([
    store.updateParticipant('c1', 'u1', { a: 1 }),
    store.updateParticipant('c1', 'u1', { b: 2 }),
    store.removeParticipant('c1', 'u1'),
    store.updateParticipant('c1', 'u1', { c: 3 }),
  ]);
  assert.equal(inRoom(), false);
});

test('duas atualizações juntas: nenhuma apaga o que a outra gravou', async () => {
  await store.setParticipant('c1', 'u1', { socketId: 's1' });
  await Promise.all([
    store.updateParticipant('c1', 'u1', { muted: true }),
    store.updateParticipant('c1', 'u1', { video: true }),
  ]);
  assert.deepEqual(saved(), { socketId: 's1', muted: true, video: true });
});

test('compara-e-grava no Redis: outra instância tirou a pessoa no meio → não grava; mudou no meio → relê e junta', async () => {
  // O mesmo que o script Lua faz, com um gancho pra simular outra instância.
  let before = null;
  fakeRedis.eval = async (_script, _n, key, field, prev, next) => {
    await tick();
    if (before) { const fn = before; before = null; fn(); }
    const cur = hashes.get(key)?.get(field);
    if (cur === undefined) return -1;
    if (cur !== prev) return 0;
    hashes.get(key).set(field, next);
    return 1;
  };
  await store.setParticipant('c1', 'u1', { socketId: 's1' });
  before = () => { hashes.get(ROOM).delete('u1'); };
  assert.equal(await store.updateParticipant('c1', 'u1', { muted: true }), null);
  assert.equal(inRoom(), false, 'não recria quem a outra instância tirou');

  await store.setParticipant('c1', 'u1', { socketId: 's1' });
  before = () => { hashes.get(ROOM).set('u1', JSON.stringify({ socketId: 's2' })); };
  const merged = await store.updateParticipant('c1', 'u1', { muted: true });
  assert.deepEqual(merged, { socketId: 's2', muted: true }, 'relê o que mudou e junta por cima');
  assert.deepEqual(saved(), { socketId: 's2', muted: true });
});

// ---------------- lista: pra quem vai ----------------

test('lista de canal aberto vai pra sala de sempre; quem acabou de sair recebe também', async () => {
  assert.deepEqual(await voiceRoster.rosterAudience({ channelId: 'c1', baseTarget: 'community' }), ['community']);
  // Mesa/chamada cuja lista só vai pra quem está dentro: quem saiu já deixou a sala.
  assert.deepEqual(
    await voiceRoster.rosterAudience({ channelId: 'bomesa:m1', baseTarget: 'voice:bomesa:m1', alsoUserIds: ['u9'] }),
    ['voice:bomesa:m1', 'user:u9'],
  );
});

test('lista de canal restrito: quem está na call, quem pode ver o canal e quem saiu — nunca a comunidade inteira', async () => {
  const asked = [];
  const rooms = await voiceRoster.rosterAudience({
    channelId: 'c1', baseTarget: 'community', restricted: true,
    inCallUserIds: ['u1'], onlineUserIds: ['u1', 'u2', 'u3', 'u4', 'u2'],
    canView: async (uid) => { asked.push(uid); if (uid === 'u4') throw new Error('banco fora'); return uid === 'u2'; },
    alsoUserIds: ['u5'],
  });
  assert.deepEqual(rooms.sort(), ['user:u1', 'user:u2', 'user:u5', 'voice:c1'].sort());
  assert.equal(rooms.includes('community'), false);
  // Quem está na call não precisa de consulta; ninguém é consultado duas vezes.
  assert.deepEqual(asked.sort(), ['u2', 'u3', 'u4']);
});

test('"pode ver o canal?" fica guardado por pouco tempo e erro vira "não"', async () => {
  let now = 1000; let calls = 0;
  const canView = voiceRoster.createViewCache({ ttlMs: 30000, now: () => now, check: async (uid) => { calls += 1; if (uid === 'x') throw new Error('falhou'); return uid === 'u1'; } });
  assert.equal(await canView('u1', 'c1'), true);
  assert.equal(await canView('u1', 'c1'), true);
  assert.equal(calls, 1);
  assert.equal(await canView('u1', 'c2'), true, 'outro canal é outra pergunta');
  assert.equal(calls, 2);
  assert.equal(await canView('x', 'c1'), false);
  now += 30001;
  await canView('u1', 'c1');
  assert.equal(calls, 4, 'depois do prazo pergunta de novo');
});

// ---------------- varredura: conexão viva, mas fora da chamada ----------------

test('na lista sem mídia: só sai depois de 3 "não está" seguidos, nunca no começo da entrada nem sem certeza', () => {
  let now = 10 * 60 * 1000;
  const t = voiceRoster.createNoMediaTracker({ now: () => now });
  const old = now - 5 * 60 * 1000;
  const obs = (mediaAlive, joinedAt = old) => t.observe({ userId: 'u1', channelId: 'c1', joinedAt, mediaAlive });
  assert.equal(obs(false), false);
  assert.equal(obs(false), false);
  assert.equal(obs(false), true, 'terceira vez seguida: sai da lista');
  assert.equal(t.size(), 0);

  // Voltou a ter mídia (ou o servidor de mídia não respondeu): zera.
  assert.equal(obs(false), false);
  assert.equal(obs(true), false);
  assert.equal(obs(false), false);
  assert.equal(obs(null), false, 'sem certeza ninguém sai');
  assert.equal(obs(false), false);
  assert.equal(obs(false), false);
  assert.equal(t.size(), 1);

  // Acabou de entrar: a mídia ainda pode estar conectando.
  const t2 = voiceRoster.createNoMediaTracker({ now: () => now });
  for (let i = 0; i < 5; i += 1) assert.equal(t2.observe({ userId: 'u2', channelId: 'c1', joinedAt: now - 20000, mediaAlive: false }), false);
  now += 61000;
  assert.equal(t2.observe({ userId: 'u2', channelId: 'c1', joinedAt: now - 81000, mediaAlive: false }), false);

  t.forget('u1', 'c1');
  assert.equal(t.size(), 0);
});

// ---------------- como o socket usa isso ----------------

test('socket: saída em fila com a entrada, lista em ordem, aviso "não estou aqui" e varredura com o servidor de mídia', () => {
  const src = fs.readFileSync(path.resolve(__dirname, '../src/sockets/index.js'), 'utf8');
  // voice:leave usa a MESMA trava do voice:join (não roda no meio de uma entrada).
  assert.match(src, /socket\.on\('voice:leave'[\s\S]{0,260}withLock\(`join:\$\{userId\}:\$\{channelId\}`/);
  // voice:not-here: só tira se a vaga for desta conexão.
  const notHere = src.match(/socket\.on\('voice:not-here'[\s\S]*?\n {4}\}\);/)[0];
  assert.match(notHere, /withLock\(`join:\$\{userId\}:\$\{channelId\}`/);
  assert.match(notHere, /if \(!p \|\| p\.socketId !== socket\.id\) return;/);
  // Uma lista de cada vez por canal (lê e envia sem outra no meio).
  assert.match(src, /function broadcastRoster\(io, channelId, opts = \{\}\) \{\s*return voiceStore\.withLocalLock\(`roster:\$\{channelId\}`/);
  // Quem saiu recebe a última lista.
  assert.match(src, /await broadcastRoster\(io, channelId, \{ alsoUserIds: \[userId\] \}\);/);
  // Canal restrito: quem pode ver recebe (não só quem está dentro).
  assert.match(src, /voiceRoster\.rosterAudience\(\{/);
  assert.doesNotMatch(src, /isRestrictedChannel\(channelId\)\.catch\(\(\) => false\)\) target = `voice:\$\{channelId\}`/);
  // Varredura: conexão viva + servidor de mídia dizendo que não está.
  assert.match(src, /noMedia\.observe\(\{ userId: uid, channelId, joinedAt: p\.joinedAt, mediaAlive \}\)/);
  // ...com dupla checagem (uma leitura só pode cair bem no instante do batimento).
  assert.match(src, /let mediaAlive = await mediaControl\.isPeerAlive\(\{ channelId, peerId: uid \}\);\s*if \(mediaAlive === false\) \{[\s\S]{0,520}mediaAlive = await mediaControl\.isPeerAlive\(\{ channelId, peerId: uid \}\);/);
});
