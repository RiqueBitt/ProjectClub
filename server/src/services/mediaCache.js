// Cache em disco das imagens de /media/<chave> + miniaturas no tamanho certo
// (dez/2026, pedido: "emojis e fotos demoram pra carregar").
//
// Antes, cada pedido de /media ia buscar o arquivo no B2 (nos EUA) de novo,
// mesmo que outra pessoa tivesse aberto a mesma foto um segundo antes, e
// sempre no tamanho cheio (um avatar de 512px pra aparecer em 32px).
// Agora:
// - a primeira busca de uma imagem grava uma cópia no disco do servidor e
//   as próximas saem direto daqui (a chave é um UUID: o conteúdo nunca muda);
// - `?w=<largura>` devolve a imagem reduzida em WebP (animada continua
//   animada), também guardada em disco. As larguras são arredondadas pra
//   poucos tamanhos fixos, pra não gerar mil versões da mesma foto;
// - pedidos iguais ao mesmo tempo esperam a mesma busca (sem duplicar);
// - o disco tem limite (MAX_BYTES): passou, apaga as mais antigas.
// Sem `sharp` (ou se a conversão falhar) entrega o original.
const fs = require('fs');
const os = require('os');
const path = require('path');
const crypto = require('crypto');

let sharp = null;
try {
  // eslint-disable-next-line global-require
  sharp = require('sharp');
} catch { sharp = null; }

const DIR = process.env.MEDIA_CACHE_DIR || path.join(os.tmpdir(), 'pc-media-cache');
const MAX_BYTES = Number(process.env.MEDIA_CACHE_MAX_MB || 600) * 1024 * 1024;
const MAX_FILE_BYTES = 12 * 1024 * 1024; // vídeos/arquivos grandes não entram no cache
const WIDTHS = [32, 48, 64, 96, 128, 192, 256, 384, 512, 768, 1024];
const RESIZABLE = /^image\/(png|jpe?g|webp|gif)$/i;

let ready = false;
function ensureDir() {
  if (ready) return true;
  try { fs.mkdirSync(DIR, { recursive: true }); ready = true; } catch { ready = false; }
  return ready;
}

/** Largura pedida → a menor largura fixa que cobre (máx. 1024). */
function snapWidth(w) {
  const n = Math.trunc(Number(w));
  if (!Number.isFinite(n) || n <= 0) return null;
  return WIDTHS.find((x) => x >= n) || WIDTHS[WIDTHS.length - 1];
}

function fileFor(key, width) {
  const h = crypto.createHash('sha1').update(`${key}|${width || 0}`).digest('hex');
  return path.join(DIR, `${h}.bin`);
}

// Tipo do arquivo fica num arquivinho do lado (.type).
function readCached(key, width) {
  const f = fileFor(key, width);
  try {
    const type = fs.readFileSync(`${f}.type`, 'utf8');
    const st = fs.statSync(f);
    // Toca na data pra limpeza saber que ainda é usado.
    const now = new Date();
    fs.utimes(f, now, now, () => {});
    return { file: f, contentType: type, size: st.size };
  } catch { return null; }
}

let written = 0;
function writeCached(key, width, buffer, contentType) {
  if (!ensureDir() || buffer.length > MAX_FILE_BYTES) return null;
  const f = fileFor(key, width);
  try {
    const tmp = `${f}.${process.pid}.tmp`;
    fs.writeFileSync(tmp, buffer);
    fs.renameSync(tmp, f);
    fs.writeFileSync(`${f}.type`, contentType);
  } catch { return null; }
  written += buffer.length;
  if (written > 32 * 1024 * 1024) { written = 0; setImmediate(prune); }
  return f;
}

/** Apaga os arquivos usados há mais tempo até caber no limite. */
function prune() {
  try {
    const files = fs.readdirSync(DIR).filter((n) => n.endsWith('.bin')).map((n) => {
      const p = path.join(DIR, n);
      const st = fs.statSync(p);
      return { p, size: st.size, t: st.mtimeMs };
    });
    let total = files.reduce((a, x) => a + x.size, 0);
    if (total <= MAX_BYTES) return;
    files.sort((a, b) => a.t - b.t);
    for (const x of files) {
      if (total <= MAX_BYTES * 0.8) break;
      try { fs.unlinkSync(x.p); fs.unlinkSync(`${x.p}.type`); } catch { /* já foi */ }
      total -= x.size;
    }
  } catch { /* sem pasta ainda */ }
}

async function resize(buffer, contentType, width) {
  if (!sharp || !RESIZABLE.test(contentType)) return null;
  try {
    const animated = /gif|webp/i.test(contentType);
    const img = sharp(buffer, { animated, limitInputPixels: 40e6 });
    const meta = await img.metadata();
    if (meta.width && meta.width <= width) return null; // já é pequena
    const out = await img.resize({ width, withoutEnlargement: true }).webp({ quality: 82, effort: 3 }).toBuffer();
    return out.length < buffer.length ? out : null;
  } catch { return null; }
}

const inflight = new Map();

/**
 * Devolve { file, contentType } do cache, buscando com `fetchOriginal()`
 * ({ buffer, contentType } ou null) quando não tiver. `width` opcional.
 * null = não deu pra guardar (o chamador entrega pelo caminho antigo).
 */
async function get(key, width, fetchOriginal) {
  const w = width ? snapWidth(width) : null;
  const hit = readCached(key, w);
  if (hit) return { ...hit, hit: true };
  const id = `${key}|${w || 0}`;
  if (inflight.has(id)) return inflight.get(id);
  const job = (async () => {
    let orig = readCached(key, null);
    let buffer = null; let contentType = orig?.contentType;
    if (orig) buffer = fs.readFileSync(orig.file);
    else {
      const got = await fetchOriginal();
      if (!got?.buffer) return null;
      ({ buffer, contentType } = got);
      if (!/^(image|audio)\//i.test(contentType) || buffer.length > MAX_FILE_BYTES) return null;
      const f = writeCached(key, null, buffer, contentType);
      orig = f ? { file: f, contentType, size: buffer.length } : null;
    }
    if (!w) return orig ? { ...orig, hit: false } : null;
    const small = await resize(buffer, contentType, w);
    if (!small) {
      // Não precisou/conseguiu reduzir: a versão "w" aponta pro original.
      writeCached(key, w, buffer, contentType);
      return orig ? { ...orig, hit: false } : null;
    }
    const f = writeCached(key, w, small, 'image/webp');
    return f ? { file: f, contentType: 'image/webp', size: small.length, hit: false } : null;
  })().finally(() => inflight.delete(id));
  inflight.set(id, job);
  return job;
}

module.exports = { get, snapWidth, prune, WIDTHS, DIR };
