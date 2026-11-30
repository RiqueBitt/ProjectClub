// /api/ah — conteúdo do computador fictício do analog horror (services/analogHorror.js).
// Sem login por enquanto: o jeito de entrar na página secreta ainda vai ser definido.
const router = require('express').Router();
const ah = require('../services/analogHorror');

router.get('/manifesto', (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Robots-Tag', 'noindex, nofollow');
  res.json(ah.manifest());
});

router.get('/arquivo/:capitulo/:arquivo', (req, res) => {
  const f = ah.mediaFile(req.params.capitulo, req.params.arquivo);
  if (!f) return res.status(404).json({ error: 'Arquivo não encontrado.' });
  res.setHeader('Cache-Control', 'private, max-age=3600');
  res.setHeader('X-Robots-Tag', 'noindex, nofollow');
  res.type(f.mime);
  return res.sendFile(f.full);
});

module.exports = router;
