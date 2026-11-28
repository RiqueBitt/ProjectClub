// Mesa do BLACKOUT dentro da call (modo RPG).
//
// O site do BLACKOUT foi feito pra rodar com um banco "tipo Firestore"
// (window.claude.use('db'): doc(caminho).set/update/delete/get/onSnapshot e
// collection(nome).onSnapshot). Dentro da call, o /blackout/?pc=mesa&ch=<canal>
// troca esse banco por este aqui (ver CONTA_JS em routes/blackoutSite.js e
// client/components/voice/BlackoutMesa.jsx): cada canal de voz tem a sua mesa,
// e toda mudança vai pra todo mundo da call na hora.
//
// Documentos guardados por canal (BlackoutMesa.data, JSON { caminho: dados }):
//   mesaTokens/*, mesaObjs/*, mesaSlots/* — qualquer um da call mexe
//   mesaGM/*, mesaCfg/*                   — só o mestre (lobby, escuro, nível, tempo, cenário, turnos)
//   fichas/<id que não é de usuário>      — NPCs do mestre
// "fichas/<userId>" de cada pessoa da call é a ficha da CONTA (BlackoutSheets):
// cada um só grava a sua. "cfg/conteudo" (o conteúdo do compêndio) o próprio
// site entrega; aqui ninguém grava.
const prisma = require('../config/prisma');
const voiceStore = require('../services/voiceRoomStore');
const rpgTable = require('./rpgTable');
const { getEffectivePermissions } = require('../services/authz');
const { has } = require('../services/permissions');

const PATH = /^(mesaTokens|mesaObjs|mesaSlots|mesaGM|mesaCfg|fichas)\/[A-Za-z0-9_~.-]{1,80}$/;
const MASTER_ONLY = new Set(['mesaGM', 'mesaCfg']);
const DOC_MAX = 400_000;     // por documento
const MESA_MAX = 4_000_000;  // por mesa
const DOCS_MAX = 600;
const SAVE_MS = 2000;
const SHEETS_MAX = 1_500_000;

const mesas = new Map(); // canal -> { docs, size, timer, loading }
const room = (id) => `bomesa:${id}`;

function defaultDocs(name) {
  return { 'mesaGM/lobby': { mesas: [{ id: 'principal', nome: name || 'Mesa', aberta: true, tipo: 'Campanha curta' }], em: Date.now() } };
}
const sizeOf = (v) => (v == null ? 0 : JSON.stringify(v).length);

async function load(id) {
  const hit = mesas.get(id);
  if (hit) return hit.loading || hit;
  const m = { docs: {}, size: 0, timer: null };
  m.loading = (async () => {
    const row = await prisma.blackoutMesa.findUnique({ where: { channelId: id } }).catch(() => null);
    let docs = null;
    try { docs = row?.data ? JSON.parse(row.data) : null; } catch { docs = null; }
    if (!docs || typeof docs !== 'object') {
      const ch = await prisma.channel.findUnique({ where: { id }, select: { name: true } }).catch(() => null);
      docs = defaultDocs(ch?.name);
    }
    m.docs = docs;
    m.size = sizeOf(docs);
    delete m.loading;
    return m;
  })();
  mesas.set(id, m);
  return m.loading;
}

function scheduleSave(id, m) {
  clearTimeout(m.timer);
  m.timer = setTimeout(() => {
    m.timer = null;
    const data = JSON.stringify(m.docs);
    prisma.blackoutMesa.upsert({ where: { channelId: id }, create: { channelId: id, data }, update: { data } })
      .catch((err) => console.error('[bomesa] não salvou:', err?.message || err));
  }, SAVE_MS);
}

/** Ficha da conta no formato do site: { lista, dono, atualizado }. */
function sheetDoc(uid, row) {
  let lista = [];
  try { const v = JSON.parse(row?.fichas || '[]'); if (Array.isArray(v)) lista = v; } catch { lista = []; }
  return { lista, dono: uid, atualizado: row?.updatedAt ? new Date(row.updatedAt).getTime() : 0 };
}

async function isMaster(id, userId) {
  const t = await rpgTable.getTable(id);
  if (t.master) return t.master === userId;
  // Sem mestre sentado: quem administra o canal faz as vezes de mestre.
  const ch = await prisma.channel.findUnique({ where: { id } }).catch(() => null);
  if (!ch) return false;
  return has(await getEffectivePermissions(userId, id, ch), 'MANAGE_CHANNELS');
}

function register(io, socket, userId) {
  const guard = (fn) => async (payload = {}, ack) => {
    const reply = typeof ack === 'function' ? ack : () => {};
    try {
      const id = typeof payload.channelId === 'string' ? payload.channelId.slice(0, 120) : '';
      if (!id || !(await rpgTable.isRpgChannel(id))) return reply({ error: 'Esta chamada não está no modo RPG.' });
      if (!(await voiceStore.hasParticipant(id, userId))) return reply({ error: 'Entre na chamada primeiro.' });
      return reply(await fn(id, payload));
    } catch (err) {
      console.error('[socket] bomesa falhou:', err?.message || err);
      return reply({ error: 'Não deu certo agora. Tente de novo.' });
    }
  };

  socket.on('bomesa:join', guard(async (id) => {
    const m = await load(id);
    socket.join(room(id));
    const people = Object.keys(await voiceStore.getRoom(id).catch(() => ({})));
    if (!people.includes(userId)) people.push(userId);
    const rows = await prisma.blackoutSheets.findMany({ where: { userId: { in: people } } }).catch(() => []);
    const docs = { ...m.docs };
    for (const uid of people) docs[`fichas/${uid}`] = sheetDoc(uid, rows.find((r) => r.userId === uid));
    const me = await prisma.user.findUnique({ where: { id: userId }, select: { displayName: true, username: true, profileColor: true } }).catch(() => null);
    return {
      ok: true, docs, master: await isMaster(id, userId),
      me: { id: userId, name: me?.displayName || me?.username || 'Jogador', color: /^#[0-9a-f]{6}$/i.test(me?.profileColor || '') ? me.profileColor : '#ffb454' },
    };
  }));

  const write = async (id, path, data, { merge = false, remove = false } = {}) => {
    if (typeof path !== 'string' || !PATH.test(path)) return { error: 'Caminho inválido.' };
    const [col, docId] = path.split('/');
    if (!remove && (data === null || typeof data !== 'object' || Array.isArray(data))) return { error: 'Dados inválidos.' };
    const master = await isMaster(id, userId);
    if (MASTER_ONLY.has(col) && !master) return { error: 'Só o mestre pode mudar isso.' };

    // Ficha de uma pessoa: vai pra conta dela (só ela grava).
    if (col === 'fichas') {
      const isUser = docId === userId || !!(await prisma.user.findUnique({ where: { id: docId }, select: { id: true } }).catch(() => null));
      if (isUser) {
        if (docId !== userId) return { error: 'Você só pode mudar as suas fichas.' };
        if (remove) return { error: 'Apague as fichas pelo compêndio.' };
        const lista = Array.isArray(data.lista) ? data.lista : [];
        const fichas = JSON.stringify(lista);
        if (fichas.length > SHEETS_MAX) return { error: 'Suas fichas passaram do limite.' };
        await prisma.blackoutSheets.upsert({ where: { userId }, create: { userId, fichas }, update: { fichas } });
        io.to(room(id)).emit('bomesa:doc', { channelId: id, path, data: { lista, dono: userId, atualizado: Date.now() } });
        return { ok: true };
      }
      if (!master) return { error: 'Só o mestre cria NPCs.' };
    }

    const m = await load(id);
    const prev = m.docs[path];
    let next = remove ? null : (merge && prev ? { ...prev, ...data } : data);
    const s = sizeOf(next);
    if (s > DOC_MAX) return { error: 'Isso ficou grande demais pra mesa.' };
    if (next && prev == null && Object.keys(m.docs).length >= DOCS_MAX) return { error: 'A mesa está cheia de coisas. Apague algumas.' };
    const total = m.size - sizeOf(prev) + s;
    if (total > MESA_MAX) return { error: 'A mesa passou do limite de tamanho.' };
    if (next) m.docs[path] = next; else { delete m.docs[path]; next = null; }
    m.size = total;
    scheduleSave(id, m);
    io.to(room(id)).emit('bomesa:doc', { channelId: id, path, data: next });
    return { ok: true };
  };

  socket.on('bomesa:set', guard((id, p) => write(id, p.path, p.data, { merge: !!p.merge })));
  socket.on('bomesa:del', guard((id, p) => write(id, p.path, null, { remove: true })));
  // Avisos que não ficam guardados (ex.: o "ping" no mapa).
  socket.on('bomesa:emit', guard(async (id, p) => {
    const evt = typeof p.evt === 'string' ? p.evt.slice(0, 24) : '';
    if (!/^[a-z]+$/i.test(evt) || sizeOf(p.data) > 4000) return { error: 'Aviso inválido.' };
    socket.to(room(id)).emit('bomesa:room', { channelId: id, evt, data: p.data, from: userId });
    return { ok: true };
  }));
  socket.on('bomesa:leave', (payload = {}) => {
    if (typeof payload.channelId === 'string') socket.leave(room(payload.channelId.slice(0, 120)));
  });
}

module.exports = { register, PATH, _mesas: mesas };
