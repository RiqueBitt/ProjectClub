// /api/branding — logo da Central, ícone do site e ícone do Android
// (services/branding.js). Ler é público (o ícone do site aparece até na tela
// de login e o build do Android baixa o ícone daqui); trocar é só do fundador.
const express = require('express');
const { requireAuth } = require('../middleware/auth');
const { uploadImage } = require('../middleware/upload');
const branding = require('../services/branding');

const router = express.Router();

router.get('/', async (req, res, next) => {
  try {
    res.set('Cache-Control', 'no-cache');
    res.json(await branding.getBranding());
  } catch (err) { next(err); }
});

// O build do app Android (build-apps.yml) baixa o ícone por aqui. 404 = o
// fundador não escolheu nenhum: o app sai com o ícone padrão do repositório.
router.get('/android-icon', async (req, res, next) => {
  try {
    const b = await branding.getBranding();
    if (!b.androidIconUrl) return res.status(404).json({ error: 'Sem ícone próprio para o Android.' });
    res.set('Cache-Control', 'no-cache');
    res.redirect(302, b.androidIconUrl);
  } catch (err) { next(err); }
});

router.get('/me', requireAuth, async (req, res, next) => {
  try { res.json({ canEdit: await branding.isFounder(req.user.id) }); } catch (err) { next(err); }
});

async function onlyFounder(req, res, next) {
  try {
    if (!branding.KINDS[req.params.kind]) return res.status(404).json({ error: 'Tipo desconhecido.' });
    if (!(await branding.isFounder(req.user.id))) return res.status(403).json({ error: 'Só o fundador pode trocar a marca do Project Club.' });
    next();
  } catch (err) { next(err); }
}

function announce(req, data) {
  req.app.get('io')?.emit('branding:update', data);
}

// O campo do arquivo muda por tipo (banner = logo larga; icon = 512 px):
// é ele que diz ao otimizador de imagem o tamanho máximo.
router.post('/:kind', requireAuth, onlyFounder, (req, res, next) => {
  uploadImage.single(branding.KINDS[req.params.kind].field)(req, res, next);
}, async (req, res, next) => {
  try {
    if (!req.file?.url) return res.status(400).json({ error: 'Envie uma imagem.' });
    const data = await branding.setBranding(req.params.kind, req.file.url);
    announce(req, data);
    res.json(data);
  } catch (err) { next(err); }
});

// Volta ao padrão do repositório.
router.delete('/:kind', requireAuth, onlyFounder, async (req, res, next) => {
  try {
    const data = await branding.setBranding(req.params.kind, null);
    announce(req, data);
    res.json(data);
  } catch (err) { next(err); }
});

module.exports = router;
