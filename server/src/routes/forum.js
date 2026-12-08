// Canal do tipo FORUM: posts com título, texto e imagem, like/dislike e
// respostas — um "Reddit compacto" dentro de um canal. Quem pode ver o canal
// lê; quem pode mandar mensagem no canal posta, responde e vota. Apagar: o
// autor ou quem tem "Gerenciar mensagens".
const express = require('express');
const prisma = require('../config/prisma');
const { requireAuth } = require('../middleware/auth');
const { assertAccess } = require('../controllers/messageController');
const { has } = require('../services/permissions');

const router = express.Router();
router.use(requireAuth);

const AUTHOR = { id: true, username: true, displayName: true, avatarUrl: true };
const lastPost = new Map(); // userId -> ms (anti-flood simples)

const clean = (s, max) => String(s || '').replace(/\r/g, '').trim().slice(0, max);
const fail = (status, msg) => { const e = new Error(msg); e.status = status; return e; };

async function withAuthors(rows, field = 'authorId') {
  const ids = [...new Set(rows.map((r) => r[field]))];
  const users = ids.length ? await prisma.user.findMany({ where: { id: { in: ids } }, select: AUTHOR }) : [];
  const map = new Map(users.map((u) => [u.id, u]));
  return rows.map((r) => ({ ...r, author: map.get(r[field]) || { id: r[field], displayName: 'Conta excluída' } }));
}

async function myVotes(userId, postIds) {
  if (!postIds.length) return new Map();
  const v = await prisma.forumVote.findMany({ where: { userId, postId: { in: postIds } }, select: { postId: true, value: true } });
  return new Map(v.map((x) => [x.postId, x.value]));
}

// Tags: até 3, curtas, sem repetir (ignora maiúsculas).
function cleanTags(v) {
  const out = [];
  for (const t of Array.isArray(v) ? v : []) {
    const tag = clean(t, 20).replace(/[\n"]/g, '');
    if (tag && !out.some((x) => x.toLowerCase() === tag.toLowerCase())) out.push(tag);
    if (out.length >= 3) break;
  }
  return out;
}
const parseTags = (s) => { try { const v = JSON.parse(s || '[]'); return Array.isArray(v) ? v : []; } catch { return []; } };

// Até 3 pessoas que responderam por último em cada post (faixa de avatares).
async function participantsOf(postIds) {
  if (!postIds.length) return new Map();
  const rows = await prisma.forumReply.findMany({ where: { postId: { in: postIds } }, orderBy: { createdAt: 'desc' }, select: { postId: true, authorId: true }, take: 2000 });
  const by = new Map();
  for (const r of rows) {
    const list = by.get(r.postId) || [];
    if (list.length < 3 && !list.includes(r.authorId)) list.push(r.authorId);
    by.set(r.postId, list);
  }
  const ids = [...new Set([...by.values()].flat())];
  const users = ids.length ? await prisma.user.findMany({ where: { id: { in: ids } }, select: AUTHOR }) : [];
  const um = new Map(users.map((u) => [u.id, u]));
  return new Map([...by].map(([k, v]) => [k, v.map((id) => um.get(id)).filter(Boolean)]));
}

function forumChannel(access) {
  if (access?.channel?.type !== 'FORUM') throw fail(400, 'Este canal não é um fórum.');
  return access.channel;
}

function notify(req, channelId, payload) {
  req.app.get('io')?.to(`channel:${channelId}`).emit('forum:update', { channelId, ...payload });
}

async function loadPost(req, id, requireSend = false) {
  const post = await prisma.forumPost.findUnique({ where: { id } });
  if (!post) throw fail(404, 'Post não encontrado.');
  const access = await assertAccess(req, { channelId: post.channelId }, requireSend);
  forumChannel(access);
  return { post, access };
}

// Lista: ?sort=top|new|active (padrão: active = última atividade).
router.get('/channels/:channelId/posts', async (req, res, next) => {
  try {
    forumChannel(await assertAccess(req, { channelId: req.params.channelId }));
    const sort = req.query.sort;
    const orderBy = [{ pinnedAt: 'desc' }];
    if (sort === 'top') orderBy.push({ likes: 'desc' }, { createdAt: 'desc' });
    else if (sort === 'new') orderBy.push({ createdAt: 'desc' });
    else orderBy.push({ lastActivityAt: 'desc' });
    const q = clean(req.query.q, 100);
    const tag = clean(req.query.tag, 20).replace(/"/g, '');
    const rows = await prisma.forumPost.findMany({
      where: {
        channelId: req.params.channelId,
        ...(q ? { title: { contains: q } } : {}),
        ...(tag ? { tags: { contains: JSON.stringify(tag) } } : {}),
      },
      orderBy,
      take: 100,
    });
    const ids = rows.map((r) => r.id);
    const [votes, parts, tagRows] = await Promise.all([
      myVotes(req.user.id, ids),
      participantsOf(ids),
      prisma.forumPost.findMany({ where: { channelId: req.params.channelId, tags: { not: null } }, select: { tags: true }, orderBy: { createdAt: 'desc' }, take: 500 }),
    ]);
    const count = new Map();
    for (const r of tagRows) for (const t of parseTags(r.tags)) count.set(t, (count.get(t) || 0) + 1);
    const allTags = [...count].sort((a, b) => b[1] - a[1]).slice(0, 20).map(([name, n]) => ({ name, n }));
    const posts = (await withAuthors(rows)).map((p) => ({ ...p, tags: parseTags(p.tags), participants: parts.get(p.id) || [], myVote: votes.get(p.id) || 0 }));
    res.json({ posts, tags: allTags });
  } catch (e) { next(e); }
});

router.post('/channels/:channelId/posts', async (req, res, next) => {
  try {
    const channelId = req.params.channelId;
    forumChannel(await assertAccess(req, { channelId }, true));
    const title = clean(req.body.title, 200);
    const content = clean(req.body.content, 4000) || null;
    const imageUrl = /^(\/|https:\/\/)/.test(String(req.body.imageUrl || '')) ? clean(req.body.imageUrl, 600) : null;
    if (!title) throw fail(400, 'Dê um título ao post.');
    const last = lastPost.get(req.user.id) || 0;
    if (Date.now() - last < 15000) throw fail(429, 'Espere alguns segundos antes de publicar outro post.');
    if (lastPost.size > 5000) lastPost.clear(); // teto (um por pessoa, nunca encolhia)
    lastPost.set(req.user.id, Date.now());
    const tags = cleanTags(req.body.tags);
    const post = await prisma.forumPost.create({ data: { channelId, authorId: req.user.id, title, content, imageUrl, tags: tags.length ? JSON.stringify(tags) : null } });
    try { require('../services/missions').track(req.user.id, 'FORUM_POSTS', 1, req.app.get('io')); } catch { /* opcional */ }
    const [withAuthor] = await withAuthors([post]);
    notify(req, channelId, { postId: post.id, kind: 'post' });
    res.status(201).json({ post: { ...withAuthor, tags, participants: [], myVote: 0 } });
  } catch (e) { next(e); }
});

router.get('/posts/:id', async (req, res, next) => {
  try {
    const { post } = await loadPost(req, req.params.id);
    const replies = await prisma.forumReply.findMany({ where: { postId: post.id }, orderBy: { createdAt: 'asc' }, take: 500 });
    const votes = await myVotes(req.user.id, [post.id]);
    const [p] = await withAuthors([post]);
    res.json({ post: { ...p, tags: parseTags(p.tags), myVote: votes.get(post.id) || 0 }, replies: await withAuthors(replies) });
  } catch (e) { next(e); }
});

router.delete('/posts/:id', async (req, res, next) => {
  try {
    const { post, access } = await loadPost(req, req.params.id);
    if (post.authorId !== req.user.id && !has(access.perms, 'MANAGE_MESSAGES')) throw fail(403, 'Só o autor ou a moderação podem apagar.');
    await prisma.$transaction([
      prisma.forumReply.deleteMany({ where: { postId: post.id } }),
      prisma.forumVote.deleteMany({ where: { postId: post.id } }),
      prisma.forumPost.delete({ where: { id: post.id } }),
    ]);
    notify(req, post.channelId, { postId: post.id, kind: 'delete' });
    res.json({ ok: true });
  } catch (e) { next(e); }
});

// Fixar/desafixar no topo (moderação).
router.post('/posts/:id/pin', async (req, res, next) => {
  try {
    const { post, access } = await loadPost(req, req.params.id);
    if (!has(access.perms, 'MANAGE_MESSAGES')) throw fail(403, 'Só a moderação pode fixar.');
    const updated = await prisma.forumPost.update({ where: { id: post.id }, data: { pinnedAt: post.pinnedAt ? null : new Date() } });
    notify(req, post.channelId, { postId: post.id, kind: 'pin' });
    res.json({ pinnedAt: updated.pinnedAt });
  } catch (e) { next(e); }
});

// value: 1 (like), -1 (dislike), 0 (tirar o voto). Votar igual de novo tira.
router.post('/posts/:id/vote', async (req, res, next) => {
  try {
    const { post } = await loadPost(req, req.params.id, true);
    const want = [1, -1, 0].includes(Number(req.body.value)) ? Number(req.body.value) : 0;
    const key = { postId_userId: { postId: post.id, userId: req.user.id } };
    const prev = (await prisma.forumVote.findUnique({ where: key }))?.value || 0;
    const next_ = want === prev ? 0 : want;
    const d = { likes: (next_ === 1) - (prev === 1), dislikes: (next_ === -1) - (prev === -1) };
    const ops = [];
    if (next_ === 0) ops.push(prisma.forumVote.deleteMany({ where: { postId: post.id, userId: req.user.id } }));
    else ops.push(prisma.forumVote.upsert({ where: key, create: { postId: post.id, userId: req.user.id, value: next_ }, update: { value: next_ } }));
    ops.push(prisma.forumPost.update({ where: { id: post.id }, data: { likes: { increment: d.likes }, dislikes: { increment: d.dislikes } } }));
    const [, updated] = await prisma.$transaction(ops);
    notify(req, post.channelId, { postId: post.id, kind: 'vote', likes: updated.likes, dislikes: updated.dislikes });
    res.json({ likes: updated.likes, dislikes: updated.dislikes, myVote: next_ });
  } catch (e) { next(e); }
});

router.post('/posts/:id/replies', async (req, res, next) => {
  try {
    const { post } = await loadPost(req, req.params.id, true);
    const content = clean(req.body.content, 2000);
    if (!content) throw fail(400, 'Escreva algo.');
    const [reply] = await prisma.$transaction([
      prisma.forumReply.create({ data: { postId: post.id, authorId: req.user.id, content } }),
      prisma.forumPost.update({ where: { id: post.id }, data: { replyCount: { increment: 1 }, lastActivityAt: new Date() } }),
    ]);
    try { require('../services/missions').track(req.user.id, 'FORUM_COMMENTS', 1, req.app.get('io')); } catch { /* opcional */ }
    const [r] = await withAuthors([reply]);
    notify(req, post.channelId, { postId: post.id, kind: 'reply' });
    res.status(201).json({ reply: r });
  } catch (e) { next(e); }
});

router.delete('/replies/:id', async (req, res, next) => {
  try {
    const reply = await prisma.forumReply.findUnique({ where: { id: req.params.id } });
    if (!reply) throw fail(404, 'Resposta não encontrada.');
    const { post, access } = await loadPost(req, reply.postId);
    if (reply.authorId !== req.user.id && !has(access.perms, 'MANAGE_MESSAGES')) throw fail(403, 'Só o autor ou a moderação podem apagar.');
    await prisma.$transaction([
      prisma.forumReply.delete({ where: { id: reply.id } }),
      prisma.forumPost.update({ where: { id: post.id }, data: { replyCount: { decrement: 1 } } }),
    ]);
    notify(req, post.channelId, { postId: post.id, kind: 'reply' });
    res.json({ ok: true });
  } catch (e) { next(e); }
});

module.exports = router;
