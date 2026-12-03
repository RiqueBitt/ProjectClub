// Canal do tipo GALLERY: cada publicação é um álbum (1 a 30 fotos) com
// título/descrição opcionais, curtidas e comentários. Quem vê o canal olha;
// quem pode mandar mensagem no canal publica, curte e comenta. Apagar: o
// autor ou quem tem "Gerenciar mensagens". As fotos sobem antes por
// /api/posts/upload-image (o mesmo envio de imagem do Feed).
// (Não confundir com /api/gallery, a galeria geral da comunidade.)
const express = require('express');
const prisma = require('../config/prisma');
const { requireAuth } = require('../middleware/auth');
const { assertAccess } = require('../controllers/messageController');
const { has } = require('../services/permissions');

const router = express.Router();
router.use(requireAuth);

const AUTHOR = { id: true, username: true, displayName: true, avatarUrl: true };
const MAX_PHOTOS = 30;
const lastPost = new Map(); // userId -> ms (anti-flood simples)

const clean = (s, max) => String(s || '').replace(/\r/g, '').trim().slice(0, max);
const fail = (status, msg) => { const e = new Error(msg); e.status = status; return e; };
const okUrl = (u) => typeof u === 'string' && u.length <= 600 && /^(\/uploads\/|\/media\/|\/api\/|https:\/\/)/.test(u) && !/["'<>\s]/.test(u);

async function withAuthors(rows) {
  const ids = [...new Set(rows.map((r) => r.authorId))];
  const users = ids.length ? await prisma.user.findMany({ where: { id: { in: ids } }, select: AUTHOR }) : [];
  const map = new Map(users.map((u) => [u.id, u]));
  return rows.map((r) => ({ ...r, author: map.get(r.authorId) || { id: r.authorId, displayName: 'Conta excluída' } }));
}

function galleryChannel(access) {
  if (access?.channel?.type !== 'GALLERY') throw fail(400, 'Este canal não é uma galeria.');
  return access.channel;
}

function notify(req, channelId, payload) {
  req.app.get('io')?.to(`channel:${channelId}`).emit('gallery:update', { channelId, ...payload });
}

async function loadAlbum(req, id, requireSend = false) {
  const album = await prisma.channelGalleryAlbum.findUnique({ where: { id } });
  if (!album) throw fail(404, 'Álbum não encontrado.');
  const access = await assertAccess(req, { channelId: album.channelId }, requireSend);
  galleryChannel(access);
  return { album, access };
}

// Lista (?sort=new|top, ?before=ISO pra paginar).
router.get('/channels/:channelId/albums', async (req, res, next) => {
  try {
    galleryChannel(await assertAccess(req, { channelId: req.params.channelId }));
    const top = req.query.sort === 'top';
    const before = req.query.before ? new Date(req.query.before) : null;
    const rows = await prisma.channelGalleryAlbum.findMany({
      where: { channelId: req.params.channelId, ...(before && !top && !Number.isNaN(before.getTime()) ? { createdAt: { lt: before } } : {}) },
      orderBy: top ? [{ likes: 'desc' }, { createdAt: 'desc' }] : [{ createdAt: 'desc' }],
      take: 60,
    });
    const liked = rows.length ? await prisma.channelGalleryLike.findMany({ where: { userId: req.user.id, albumId: { in: rows.map((r) => r.id) } }, select: { albumId: true } }) : [];
    const likedSet = new Set(liked.map((l) => l.albumId));
    res.json({ albums: (await withAuthors(rows)).map((a) => ({ ...a, liked: likedSet.has(a.id) })) });
  } catch (e) { next(e); }
});

router.post('/channels/:channelId/albums', async (req, res, next) => {
  try {
    const channelId = req.params.channelId;
    galleryChannel(await assertAccess(req, { channelId }, true));
    const photos = (Array.isArray(req.body.photos) ? req.body.photos : [])
      .filter((p) => p && okUrl(p.url)).slice(0, MAX_PHOTOS)
      .map((p, i) => ({ url: p.url, caption: clean(p.caption, 300) || null, position: i }));
    if (!photos.length) throw fail(400, 'Adicione pelo menos uma foto.');
    const last = lastPost.get(req.user.id) || 0;
    if (Date.now() - last < 10000) throw fail(429, 'Espere alguns segundos antes de publicar de novo.');
    if (lastPost.size > 5000) lastPost.clear(); // teto (um por pessoa, nunca encolhia)
    lastPost.set(req.user.id, Date.now());
    const album = await prisma.channelGalleryAlbum.create({
      data: {
        channelId, authorId: req.user.id,
        title: clean(req.body.title, 120) || null,
        description: clean(req.body.description, 2000) || null,
        coverUrl: photos[0].url, photoCount: photos.length,
      },
    });
    await prisma.channelGalleryPhoto.createMany({ data: photos.map((p) => ({ ...p, albumId: album.id })) });
    const [a] = await withAuthors([album]);
    notify(req, channelId, { albumId: album.id, kind: 'album' });
    res.status(201).json({ album: { ...a, liked: false } });
  } catch (e) { next(e); }
});

router.get('/albums/:id', async (req, res, next) => {
  try {
    const { album } = await loadAlbum(req, req.params.id);
    const [photos, comments, like] = await Promise.all([
      prisma.channelGalleryPhoto.findMany({ where: { albumId: album.id }, orderBy: { position: 'asc' } }),
      prisma.channelGalleryComment.findMany({ where: { albumId: album.id }, orderBy: { createdAt: 'asc' }, take: 300 }),
      prisma.channelGalleryLike.findUnique({ where: { albumId_userId: { albumId: album.id, userId: req.user.id } } }),
    ]);
    const [a] = await withAuthors([album]);
    res.json({ album: { ...a, liked: !!like }, photos, comments: await withAuthors(comments) });
  } catch (e) { next(e); }
});

router.delete('/albums/:id', async (req, res, next) => {
  try {
    const { album, access } = await loadAlbum(req, req.params.id);
    if (album.authorId !== req.user.id && !has(access.perms, 'MANAGE_MESSAGES')) throw fail(403, 'Só o autor ou a moderação podem apagar.');
    await prisma.$transaction([
      prisma.channelGalleryComment.deleteMany({ where: { albumId: album.id } }),
      prisma.channelGalleryLike.deleteMany({ where: { albumId: album.id } }),
      prisma.channelGalleryPhoto.deleteMany({ where: { albumId: album.id } }),
      prisma.channelGalleryAlbum.delete({ where: { id: album.id } }),
    ]);
    notify(req, album.channelId, { albumId: album.id, kind: 'delete' });
    res.json({ ok: true });
  } catch (e) { next(e); }
});

// Curtir / descurtir (alterna).
router.post('/albums/:id/like', async (req, res, next) => {
  try {
    const { album } = await loadAlbum(req, req.params.id, true);
    const key = { albumId_userId: { albumId: album.id, userId: req.user.id } };
    const had = await prisma.channelGalleryLike.findUnique({ where: key });
    const [, updated] = await prisma.$transaction([
      had ? prisma.channelGalleryLike.delete({ where: key }) : prisma.channelGalleryLike.create({ data: { albumId: album.id, userId: req.user.id } }),
      prisma.channelGalleryAlbum.update({ where: { id: album.id }, data: { likes: { increment: had ? -1 : 1 } } }),
    ]);
    notify(req, album.channelId, { albumId: album.id, kind: 'like', likes: updated.likes });
    res.json({ likes: updated.likes, liked: !had });
  } catch (e) { next(e); }
});

router.post('/albums/:id/comments', async (req, res, next) => {
  try {
    const { album } = await loadAlbum(req, req.params.id, true);
    const content = clean(req.body.content, 1000);
    if (!content) throw fail(400, 'Escreva algo.');
    const [comment] = await prisma.$transaction([
      prisma.channelGalleryComment.create({ data: { albumId: album.id, authorId: req.user.id, content } }),
      prisma.channelGalleryAlbum.update({ where: { id: album.id }, data: { commentCount: { increment: 1 } } }),
    ]);
    const [c] = await withAuthors([comment]);
    notify(req, album.channelId, { albumId: album.id, kind: 'comment' });
    res.status(201).json({ comment: c });
  } catch (e) { next(e); }
});

router.delete('/comments/:id', async (req, res, next) => {
  try {
    const comment = await prisma.channelGalleryComment.findUnique({ where: { id: req.params.id } });
    if (!comment) throw fail(404, 'Comentário não encontrado.');
    const { album, access } = await loadAlbum(req, comment.albumId);
    if (comment.authorId !== req.user.id && !has(access.perms, 'MANAGE_MESSAGES')) throw fail(403, 'Só o autor ou a moderação podem apagar.');
    await prisma.$transaction([
      prisma.channelGalleryComment.delete({ where: { id: comment.id } }),
      prisma.channelGalleryAlbum.update({ where: { id: album.id }, data: { commentCount: { decrement: 1 } } }),
    ]);
    notify(req, album.channelId, { albumId: album.id, kind: 'comment' });
    res.json({ ok: true });
  } catch (e) { next(e); }
});

module.exports = router;
