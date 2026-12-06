// "Saí da call e continuo aparecendo nela, com o tempo contando" — de ponta a
// ponta: o código REAL de src/sockets/index.js num socket.io local, com
// clientes de verdade (socket.io-client) e Redis/banco falsos em memória.
// As regras isoladas estão em voice-fantasma.test.js.
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const http = require('node:http');

// Os temporizadores do servidor (varreduras, tolerâncias de horas) não
// podem segurar o processo do teste depois que ele termina: todos nascem
// "soltos" (unref). As esperas do próprio teste usam o temporizador normal.
const realSetTimeout = global.setTimeout;
const realSetInterval = global.setInterval;
global.setTimeout = (...a) => { const t = realSetTimeout(...a); t.unref?.(); return t; };
global.setInterval = (...a) => { const t = realSetInterval(...a); t.unref?.(); return t; };
// Se alguma coisa ainda prender o processo, falha em vez de travar o CI.
realSetTimeout(() => { console.error('voice-fantasma-socket: o processo não terminou sozinho'); process.exit(1); }, 90000).unref();

process.env.NODE_ENV = 'test';
const R = (p) => path.resolve(__dirname, '../src', p);
const tick = () => new Promise((r) => { setImmediate(r); });
const sleep = (ms) => new Promise((r) => { realSetTimeout(r, ms); });

// ---------------- Redis falso (cada comando responde no tick seguinte) ----------------
const kv = new Map(); const hashes = new Map(); const sets = new Map();
const cmds = {
  get: (k) => (kv.has(k) ? kv.get(k) : null),
  set: (k, v, ...opts) => {
    if (opts.includes('NX') && kv.has(k)) return null;
    kv.set(k, String(v));
    const px = opts.indexOf('PX');
    if (px >= 0) realSetTimeout(() => kv.delete(k), Number(opts[px + 1])).unref();
    return 'OK';
  },
  del: (...ks) => ks.flat().reduce((n, k) => n + (kv.delete(k) ? 1 : 0) + (hashes.delete(k) ? 1 : 0) + (sets.delete(k) ? 1 : 0), 0),
  expire: () => 1,
  mget: (...ks) => ks.flat().map((k) => (kv.has(k) ? kv.get(k) : null)),
  hget: (k, f) => hashes.get(k)?.get(f) ?? null,
  hset: (k, f, v) => { if (!hashes.has(k)) hashes.set(k, new Map()); hashes.get(k).set(f, String(v)); return 1; },
  hdel: (k, ...fs) => { let n = 0; fs.forEach((f) => { if (hashes.get(k)?.delete(f)) n += 1; }); if (hashes.get(k)?.size === 0) hashes.delete(k); return n; },
  hlen: (k) => hashes.get(k)?.size || 0,
  hexists: (k, f) => (hashes.get(k)?.has(f) ? 1 : 0),
  hgetall: (k) => Object.fromEntries(hashes.get(k) || []),
  sadd: (k, ...vs) => { if (!sets.has(k)) sets.set(k, new Set()); vs.flat().forEach((v) => sets.get(k).add(String(v))); return 1; },
  srem: (k, ...vs) => vs.flat().reduce((n, v) => n + (sets.get(k)?.delete(String(v)) ? 1 : 0), 0),
  smembers: (k) => [...(sets.get(k) || [])],
  scan: () => ['0', []],
  zrangebyscore: () => [],
};
const fakeRedis = new Proxy({}, {
  get(_t, cmd) {
    if (cmd === 'on' || cmd === 'once') return () => fakeRedis;
    if (cmd === 'eval' || cmd === 'then') return undefined; // sem EVAL: usa os caminhos reserva (trava local)
    if (cmd === 'multi' || cmd === 'pipeline') {
      return () => {
        const ops = [];
        const chain = new Proxy({}, {
          get(_c, c2) {
            if (c2 === 'exec') return async () => { const out = []; for (const [c, a] of ops) out.push([null, await fakeRedis[c](...a)]); return out; };
            return (...a) => { ops.push([c2, a]); return chain; };
          },
        });
        return chain;
      };
    }
    return async (...args) => { await tick(); return cmds[cmd] ? cmds[cmd](...args) : null; };
  },
});
require.cache[R('config/redis.js')] = { exports: { redis: fakeRedis, cacheGetOrSet: async (_k, _ttl, fn) => fn(), cacheInvalidate: async () => {} }, loaded: true, id: 'redis' };

// ---------------- Banco falso ----------------
const RESTRICTED = 'canal-restrito';
const CAN_VIEW_RESTRICTED = new Set(['rique', 'ana']); // "caio" não vê o canal restrito
let dbDelayMs = 0; // atraso das consultas: segura a entrada "no meio" pra saída chegar junto
const model = (name) => new Proxy({}, {
  get(_t, method) {
    return async (args = {}) => {
      if (dbDelayMs) await sleep(dbDelayMs); else await tick();
      const id = args?.where?.id;
      if (name === 'user' && method === 'findUnique') return { id, displayName: id, username: id, status: 'ONLINE', platformRole: 'MEMBER', clanId: null, isPlatformBanned: false, suspendedUntil: null, accountDisabledAt: null, customStatus: null };
      if (name === 'channel' && method === 'findUnique') return { id, name: id, type: 'VOICE', isPrivate: id === RESTRICTED, categoryId: null, userLimit: 0, rpgMode: false };
      if (method === 'findMany') return [];
      if (method === 'count') return 0;
      if (method === 'findUnique' || method === 'findFirst') return null;
      return {};
    };
  },
});
const fakePrisma = new Proxy({}, {
  get(_t, name) {
    if (name === 'then') return undefined;
    if (name === '$transaction') return async (x) => (typeof x === 'function' ? x(fakePrisma) : Promise.all(x));
    if (String(name).startsWith('$')) return async () => [];
    return model(name);
  },
});
require.cache[R('config/prisma.js')] = { exports: fakePrisma, loaded: true, id: 'prisma' };

// ---------------- Permissões e login falsos ----------------
const { PERMISSIONS } = require(R('services/permissions.js'));
const ALL = Object.values(PERMISSIONS).reduce((a, b) => a | b, 0n) & ~PERMISSIONS.ADMINISTRATOR;
const lenient = (base, fallback) => new Proxy(base, { get: (t, k) => (k in t ? t[k] : fallback) });
require.cache[R('services/authz.js')] = { loaded: true, id: 'authz', exports: lenient({
  getEffectivePermissions: async (userId, channelId) => { await tick(); return channelId === RESTRICTED && !CAN_VIEW_RESTRICTED.has(userId) ? 0n : ALL; },
  channelHasRestrictions: async (ch) => ch?.id === RESTRICTED,
  getRoleCeiling: async () => 0,
}, async () => null) };
// O "token" do teste é o próprio id da pessoa.
require.cache[R('services/tokens.js')] = { loaded: true, id: 'tokens', exports: lenient({ verifyAccessToken: (t) => ({ sub: String(t), iat: 1 }) }, () => null) };
require.cache[R('services/tokenRevocation.js')] = { loaded: true, id: 'rev', exports: lenient({ isAccessTokenRevoked: async () => false }, async () => false) };

const { initSockets } = require(R('sockets/index.js'));
const { io: connect } = require('socket.io-client');

let io; let url; const clients = [];
const OPEN = 'canal-aberto';

async function until(fn, label, ms = 5000) {
  const t0 = Date.now();
  // eslint-disable-next-line no-await-in-loop
  while (Date.now() - t0 < ms) { if (await fn()) return; await sleep(20); }
  assert.fail(`não aconteceu em ${ms}ms: ${label}`);
}
async function open(userId) {
  const s = connect(url, { auth: { token: userId }, transports: ['websocket'], reconnection: false });
  clients.push(s);
  s.rosters = {}; s.history = []; // history: toda lista recebida, na ordem ("canal:quem")
  s.on('voice:roster', (r) => { s.rosters[r.channelId] = r; s.history.push(`${r.channelId}:${r.participants.map((p) => p.userId).sort().join(',')}`); });
  await new Promise((res, rej) => { s.once('connect', res); s.once('connect_error', rej); });
  // O servidor termina de preparar a conexão (salas user:/community) antes de valer.
  await until(async () => { const found = await io.in(`user:${userId}`).fetchSockets(); return found.some((x) => x.id === s.id) && (await io.in('community').fetchSockets()).some((x) => x.id === s.id); }, `conexão de ${userId} pronta`);
  return s;
}
const seen = (s, ch) => (s.rosters[ch]?.participants || []).map((p) => p.userId).sort().join(',');
const inServer = (ch) => [...(hashes.get(`voice:room:${ch}`)?.keys() || [])].sort().join(',');
// "Está tudo vazio e parado": servidor sem ninguém e as telas sem ninguém.
const settledEmpty = (ch, ...sockets) => until(() => inServer(ch) === '' && sockets.every((s) => seen(s, ch) === ''), `canal ${ch} vazio pra todo mundo`);

let rique; let ana; let caio;
before(async () => {
  const server = http.createServer();
  io = initSockets(server);
  await new Promise((r) => { server.listen(0, '127.0.0.1', r); });
  url = `http://127.0.0.1:${server.address().port}`;
  rique = await open('rique'); ana = await open('ana'); caio = await open('caio');
});
after(async () => {
  clients.forEach((s) => s.disconnect());
  await new Promise((r) => { io.close(() => r()); });
});

test('entrar e sair: aparece e some da lista de todo mundo, e o tempo da call para', async () => {
  rique.emit('voice:join', { channelId: OPEN });
  await until(() => seen(ana, OPEN) === 'rique' && seen(rique, OPEN) === 'rique', 'rique na lista');
  assert.ok(ana.rosters[OPEN].startedAt, 'a call tem horário de início');
  rique.emit('voice:leave', { channelId: OPEN });
  await settledEmpty(OPEN, rique, ana, caio);
  assert.equal(ana.rosters[OPEN].startedAt, null, 'sem ninguém, o tempo não conta');
});

test('entrar e sair na hora (a saída chega com a entrada ainda rodando): não fica fantasma', async () => {
  dbDelayMs = 50; // a entrada fica conferindo canal/permissão enquanto a saída chega
  try {
    const from = ana.history.length;
    rique.emit('voice:join', { channelId: OPEN });
    rique.emit('voice:leave', { channelId: OPEN });
    // A entrada termina (ele aparece na lista) e a saída, que esperou na fila, tira.
    await until(() => ana.history.slice(from).includes(`${OPEN}:rique`), 'a entrada foi processada', 8000);
    await settledEmpty(OPEN, rique, ana, caio);
    assert.equal(ana.history[ana.history.length - 1], `${OPEN}:`, 'a última lista que chegou é a vazia');
  } finally { dbDelayMs = 0; }
  await sleep(150);
  assert.equal(inServer(OPEN), '', 'não volta depois');
});

test('sair cruzando com mudo, tela, "falando" e atividade: ninguém fica na lista', async () => {
  for (let i = 0; i < 15; i += 1) {
    rique.emit('voice:join', { channelId: OPEN });
    // eslint-disable-next-line no-await-in-loop
    await until(() => inServer(OPEN) === 'rique', 'entrou');
    rique.emit('voice:speaking', { channelId: OPEN, speaking: true });
    rique.emit('voice:state', { channelId: OPEN, muted: i % 2 === 0, screenSharing: true });
    rique.emit('presence:activity');
    rique.emit('voice:leave', { channelId: OPEN });
    rique.emit('voice:state', { channelId: OPEN, screenSharing: false });
    rique.emit('presence:activity');
    // eslint-disable-next-line no-await-in-loop
    await settledEmpty(OPEN, rique, ana, caio);
  }
  await sleep(200);
  assert.equal(inServer(OPEN), '');
  assert.equal(seen(ana, OPEN), '');
});

test('canal restrito: quem pode ver acompanha de fora, quem não pode não recebe, e quem sai recebe a lista sem ele', async () => {
  rique.emit('voice:join', { channelId: RESTRICTED });
  await until(() => seen(ana, RESTRICTED) === 'rique', 'ana (pode ver) acompanha de fora');
  await sleep(100);
  assert.equal(caio.rosters[RESTRICTED], undefined, 'caio (não pode ver) não recebe a lista');
  rique.emit('voice:leave', { channelId: RESTRICTED });
  await until(() => rique.rosters[RESTRICTED]?.participants.length === 0, 'quem saiu recebe a lista sem ele');
  assert.equal(rique.rosters[RESTRICTED].startedAt, null);
  await until(() => seen(ana, RESTRICTED) === '', 'ana vê a saída');
  assert.equal(caio.rosters[RESTRICTED], undefined);
});

test('"não estou aqui": só a conexão dona da vaga se tira da lista', async () => {
  rique.emit('voice:join', { channelId: OPEN });
  await until(() => inServer(OPEN) === 'rique', 'entrou');
  const outro = await open('rique'); // outro aparelho da mesma pessoa, fora da call
  outro.emit('voice:not-here', { channelId: OPEN });
  await sleep(200);
  assert.equal(inServer(OPEN), 'rique', 'outro aparelho não derruba quem está na call');
  rique.emit('voice:not-here', { channelId: OPEN });
  await settledEmpty(OPEN, rique, ana, caio, outro);
});

test('retrato completo (voice:rosters) segue mostrando quem está em call', async () => {
  ana.emit('voice:join', { channelId: OPEN });
  await until(() => inServer(OPEN) === 'ana', 'ana entrou');
  const snap = await new Promise((res) => { caio.once('voice:rosters', res); caio.emit('voice:rosters'); });
  assert.deepEqual((snap[OPEN]?.participants || []).map((p) => p.userId), ['ana']);
  ana.emit('voice:leave', { channelId: OPEN });
  await settledEmpty(OPEN, ana, caio);
});

// Não é de voz, mas usa o mesmo servidor de verdade: "mudo o estilo dos
// emojis e no PC continua o antigo por minutos" — o aparelho que trocou avisa
// os outros aparelhos DA MESMA pessoa na hora (e só eles; valor desconhecido
// não passa).
test('self:prefs: troca de estilo de emoji chega na hora nos outros aparelhos da mesma conta', async () => {
  const pc = await open('rique'); // outro aparelho do rique
  const got = { pc: [], rique: [], ana: [] };
  pc.on('self:prefs', (p) => got.pc.push(p));
  rique.on('self:prefs', (p) => got.rique.push(p));
  ana.on('self:prefs', (p) => got.ana.push(p));
  rique.emit('self:prefs', { emojiStyle: 'noto' });
  await until(() => got.pc.length === 1, 'o PC recebeu');
  assert.deepEqual(got.pc[0], { emojiStyle: 'noto' });
  rique.emit('self:prefs', { emojiStyle: '<script>' });
  rique.emit('self:prefs', null);
  await sleep(200);
  assert.equal(got.pc.length, 1, 'valor inválido não é repassado');
  assert.equal(got.rique.length, 0, 'quem trocou não recebe de volta');
  assert.equal(got.ana.length, 0, 'outra pessoa não recebe');
  pc.disconnect();
});
