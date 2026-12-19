// /api/typing-indicator — o indicador de digitação de Assinante
// (services/typingIndicator.js). Qualquer um lê as opções e o que tem salvo;
// salvar é só com a assinatura valendo.
const express = require('express');
const prisma = require('../config/prisma');
const { requireAuth } = require('../middleware/auth');
const { effectiveTier } = require('../services/walletCard');
const ti = require('../services/typingIndicator');

const router = express.Router();
router.use(requireAuth);

async function me(userId) {
  return prisma.user.findUnique({ where: { id: userId }, select: { typingIndicator: true, supporterTier: true, supporterUntil: true } });
}

router.get('/', async (req, res, next) => {
  try {
    const u = await me(req.user.id);
    res.json({
      canUse: effectiveTier(u) !== 'NONE',
      value: ti.parse(u?.typingIndicator),
      animations: ti.ANIMATIONS,
      texts: ti.TEXTS,
    });
  } catch (err) { next(err); }
});

router.put('/', async (req, res, next) => {
  try {
    const u = await me(req.user.id);
    if (effectiveTier(u) === 'NONE') return res.status(403).json({ error: 'O indicador de digitação personalizado é exclusivo de Assinante.' });
    const { value, error } = ti.sanitize(req.body || {});
    if (error) return res.status(400).json({ error });
    await prisma.user.update({ where: { id: req.user.id }, data: { typingIndicator: JSON.stringify(value) } });
    ti.invalidate(req.user.id);
    res.json({ canUse: true, value });
  } catch (err) { next(err); }
});

// Volta pros três pontinhos.
router.delete('/', async (req, res, next) => {
  try {
    await prisma.user.update({ where: { id: req.user.id }, data: { typingIndicator: null } });
    ti.invalidate(req.user.id);
    res.json({ value: null });
  } catch (err) { next(err); }
});

module.exports = router;
