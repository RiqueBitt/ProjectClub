// Mesas do BLACKOUT (abertas pelo site do compêndio).
//
// Quem abre a mesa é o mestre. Ele convida amigos do Project Club: cada
// convidado recebe o convite no privado (DM com o link /mesa/<id>) e passa a
// ter acesso. Na mesa, todos ficam na chamada de voz "bomesa:<id>" (só voz e
// câmera) e no mapa compartilhado (sockets/blackoutMesa.js, que guarda o
// estado em BlackoutMesa com channelId = id da mesa).
const prisma = require('../config/prisma');

const MAX_MESAS = 12;     // por mestre
const MAX_MEMBERS = 12;   // mestre + convidados
const PUBLIC_URL = () => (process.env.PUBLIC_URL || 'https://projectclub.shardweb.app').replace(/\/+$/, '');

function httpError(status, message) { const e = new Error(message); e.status = status; return e; }
const cleanName = (s) => (typeof s === 'string' ? s.replace(/[\u0000-\u001f\u007f]/g, '').trim().slice(0, 60) : '');
function membersOf(t) {
  try { const v = JSON.parse(t?.members || '[]'); return Array.isArray(v) ? v.filter((x) => typeof x === 'string') : []; } catch { return []; }
}
const canEnter = (t, userId) => !!t && (t.masterId === userId || membersOf(t).includes(userId));

async function get(id) {
  if (typeof id !== 'string' || !id || id.length > 60) return null;
  return prisma.blackoutTable.findUnique({ where: { id } }).catch(() => null);
}

async function view(t, userId) {
  const ids = [t.masterId, ...membersOf(t)].filter((u, i, a) => a.indexOf(u) === i);
  const users = await prisma.user.findMany({ where: { id: { in: ids } }, select: { id: true, displayName: true, username: true, avatarUrl: true } });
  const byId = new Map(users.map((u) => [u.id, u]));
  return {
    id: t.id, name: t.name, tipo: t.tipo || 'Oneshot', masterId: t.masterId, isMaster: t.masterId === userId, createdAt: t.createdAt,
    members: ids.map((id) => byId.get(id)).filter(Boolean),
  };
}

async function listFor(userId) {
  const rows = await prisma.blackoutTable.findMany({
    where: { OR: [{ masterId: userId }, { members: { contains: `"${userId}"` } }] },
    orderBy: { updatedAt: 'desc' }, take: 40,
  });
  return Promise.all(rows.filter((t) => canEnter(t, userId)).map((t) => view(t, userId)));
}

const TIPOS = ['Oneshot', 'Campanha curta', 'Campanha longa'];
async function create(userId, name, tipo) {
  const n = await prisma.blackoutTable.count({ where: { masterId: userId } });
  if (n >= MAX_MESAS) throw httpError(400, `Você já tem ${MAX_MESAS} mesas. Feche uma pra abrir outra.`);
  const t = await prisma.blackoutTable.create({ data: { name: cleanName(name) || 'Mesa', tipo: TIPOS.includes(tipo) ? tipo : 'Oneshot', masterId: userId, members: '[]' } });
  return view(t, userId);
}

async function friendIdsOf(userId) {
  const rows = await prisma.friendship.findMany({
    where: { status: 'ACCEPTED', OR: [{ requesterId: userId }, { addresseeId: userId }] },
    select: { requesterId: true, addresseeId: true },
  });
  return rows.map((f) => (f.requesterId === userId ? f.addresseeId : f.requesterId));
}

// Convida amigos: entram na lista e recebem a DM com o link.
async function invite(io, id, userId, userIds) {
  const t = await get(id);
  if (!t) throw httpError(404, 'Mesa não encontrada.');
  if (t.masterId !== userId) throw httpError(403, 'Só o mestre convida.');
  const friends = new Set(await friendIdsOf(userId));
  const want = (Array.isArray(userIds) ? userIds : []).filter((u) => typeof u === 'string' && friends.has(u));
  if (!want.length) throw httpError(400, 'Escolha pelo menos um amigo.');
  const members = membersOf(t);
  const fresh = want.filter((u) => !members.includes(u) && u !== t.masterId);
  if (members.length + fresh.length + 1 > MAX_MEMBERS) throw httpError(400, `A mesa aceita até ${MAX_MEMBERS} pessoas.`);
  await prisma.blackoutTable.update({ where: { id }, data: { members: JSON.stringify([...members, ...fresh]) } });

  const { ensureDirectConversation } = require('../controllers/conversationController');
  const { messageInclude } = require('../controllers/messageController');
  const link = `${PUBLIC_URL()}/mesa/${id}`;
  for (const uid of want) {
    try {
      // eslint-disable-next-line no-await-in-loop
      const conv = await ensureDirectConversation(userId, uid);
      if (!conv?.id) continue;
      // eslint-disable-next-line no-await-in-loop
      const message = await prisma.message.create({
        data: {
          authorId: userId, conversationId: conv.id,
          content: `🎲 Te convidei pra jogar BLACKOUT na mesa **${t.name}**! Entre por aqui: ${link}`,
        },
        include: messageInclude,
      });
      io?.to(`conversation:${conv.id}`).emit('message:new', message);
      io?.to(`user:${uid}`).emit('blackout:invite', { mesaId: id, name: t.name, fromUserId: userId });
    } catch (err) {
      console.error('[blackout] convite não saiu:', err?.message || err);
    }
  }
  return view(await get(id), userId);
}

// Mestre muda o nome da mesa.
async function rename(id, userId, name) {
  const t = await get(id);
  if (!t) throw httpError(404, 'Mesa não encontrada.');
  if (t.masterId !== userId) throw httpError(403, 'Só o mestre muda o nome.');
  const n = cleanName(name);
  if (!n) throw httpError(400, 'Escreva um nome.');
  await prisma.blackoutTable.update({ where: { id }, data: { name: n } });
  return view(await get(id), userId);
}

// Mestre fecha a mesa (apaga tudo) ou convidado sai dela.
async function leave(id, userId) {
  const t = await get(id);
  if (!t || !canEnter(t, userId)) throw httpError(404, 'Mesa não encontrada.');
  if (t.masterId === userId) {
    require('../sockets/blackoutMesa').forget(id);
    await prisma.blackoutTable.delete({ where: { id } });
    await prisma.blackoutMesa.delete({ where: { channelId: id } }).catch(() => {});
    return { closed: true };
  }
  await prisma.blackoutTable.update({ where: { id }, data: { members: JSON.stringify(membersOf(t).filter((u) => u !== userId)) } });
  return { left: true };
}

// Mestre tira convidados da mesa.
async function removeMembers(id, userId, userIds) {
  const t = await get(id);
  if (!t) throw httpError(404, 'Mesa não encontrada.');
  if (t.masterId !== userId) throw httpError(403, 'Só o mestre muda os convidados.');
  const out = new Set((Array.isArray(userIds) ? userIds : []).filter((u) => typeof u === 'string'));
  await prisma.blackoutTable.update({ where: { id }, data: { members: JSON.stringify(membersOf(t).filter((u) => !out.has(u))) } });
  return view(await get(id), userId);
}

// Mesas com gente na voz: aparecem pra comunidade no topo dos canais.
const live = new Map(); // mesaId -> { id, name, masterId, members, people }
function pub(t, people) { return { id: t.id, name: t.name, masterId: t.masterId, members: membersOf(t), people }; }
async function announce(io, id, people) {
  const t = await get(id);
  if (!t || !people.length) { live.delete(id); io.to('community').emit('bomesa:active-update', { id, people: [] }); return; }
  const m = pub(t, people);
  live.set(id, m);
  io.to('community').emit('bomesa:active-update', m);
}
async function activeList(voiceStore) {
  const out = [];
  for (const [id] of live) {
    // eslint-disable-next-line no-await-in-loop
    const people = Object.keys(await voiceStore.getRoom(`bomesa:${id}`).catch(() => ({})));
    // eslint-disable-next-line no-await-in-loop
    const t = people.length ? await get(id) : null;
    if (!t) { live.delete(id); continue; }
    out.push(pub(t, people));
  }
  return out;
}

module.exports = { get, view, listFor, create, rename, invite, leave, removeMembers, announce, activeList, canEnter, membersOf, friendIdsOf };
