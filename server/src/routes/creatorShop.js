// Criações da antiga Loja dos criadores (Fase 8). A loja saiu em dez/2026
// (pedido do dono): ninguém mais envia, compra, denuncia nem aprova. Ficam só
// as duas leituras pro que já foi comprado continuar funcionando — as
// figurinhas no seletor e os emojis desenhados no chat. Regras em
// services/creatorShop.js.
const express = require('express');
const { requireAuth } = require('../middleware/auth');
const shop = require('../services/creatorShop');

const router = express.Router();
router.use(requireAuth);

const fail = (res, next) => (err) => {
  if (err instanceof shop.CreatorShopError) return res.status(err.status).json({ error: err.message, code: err.code });
  return next(err);
};

// Figurinhas compradas que a pessoa pode usar (seletor de figurinhas).
router.get('/stickers', (req, res, next) => {
  shop.usableItems(req.user.id, 'STICKER').then((stickers) => res.json({ stickers })).catch(fail(res, next));
});

// Mapa nome → imagem dos emojis aprovados (pra todo mundo enxergar no chat o
// emoji que alguém comprou).
router.get('/emoji-map', (req, res, next) => {
  shop.publicEmojiMap().then((emojis) => { res.set('Cache-Control', 'private, max-age=60'); res.json({ emojis }); }).catch(fail(res, next));
});

module.exports = router;
