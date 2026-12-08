// Gera os banners desenhados por código (nada de imagem gerada):
//
//   node scripts/banners/gerar.mjs                 → todos, direto em client/public
//   node scripts/banners/gerar.mjs --so cosmos,retrowave
//   node scripts/banners/gerar.mjs --saida /tmp/x  → grava em outra pasta (pra olhar antes)
//   node scripts/banners/gerar.mjs --prancha /tmp/todos.jpg   → uma foto só com todos
//
// O que sai daqui:
//   - Loja:    public/loja/<slug>/banner.webp            (1800×600) — cenas em loja*.mjs
//   - Central: public/banners/central/<nome>.webp        (1800×600) — cenas em central.mjs
//   - Apps:    public/apps/<app>/banner.jpg              (960×600)  — cenas em apps.mjs
//
// As molduras de perfil que estão no ar NÃO saem daqui: são arte do dono, recortada por
// scripts/molduras/arte/gerar.py. Os desenhos por código de ../molduras/ ficaram como base
// (foi em cima deles que o dono fez a arte). Pra desenhar essa base de novo, só pra olhar:
//   node scripts/banners/gerar.mjs --molduras-base --saida /tmp/base --prancha /tmp/base.jpg
//
// Precisa de um Chrome: `npx playwright install chromium`, ou aponte um já instalado
// com CHROME=/usr/bin/google-chrome.
import { mkdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { chromium } from '@playwright/test';
import sharp from 'sharp';

const here = dirname(fileURLToPath(import.meta.url));
const pub = join(here, '../../public');
const arg = (n) => { const i = process.argv.indexOf(`--${n}`); return i === -1 ? null : (process.argv[i + 1] || ''); };
const only = arg('so') ? new Set(arg('so').split(',')) : null;
const outRoot = arg('saida');
const sheet = arg('prancha');

const base = process.argv.includes('--molduras-base');
if (base && !outRoot) { console.error('--molduras-base só desenha a base pra olhar: diga uma pasta com --saida (nunca em client/public).'); process.exit(1); }
const sets = [];
for (const file of base ? ['../molduras/index.mjs'] : ['loja.mjs', 'central.mjs', 'apps.mjs']) {
  try { sets.push(...(await import(pathToFileURL(join(here, file)).href)).default); } catch (e) { if (e.code !== 'ERR_MODULE_NOT_FOUND') throw e; }
}
const grupo = arg('grupo');
const jobs = sets.filter((j) => (!only || only.has(j.slug)) && (!grupo || (j.group || '').startsWith(grupo)));
if (!jobs.length) { console.error('Nenhum banner com esse nome.'); process.exit(1); }

// As fontes vão embutidas na página (a página em branco não pode abrir arquivo do disco).
const mime = { woff2: 'font/woff2', ttf: 'font/ttf', otf: 'font/otf' };
const font = (family, file, weight = '400') => `@font-face{font-family:'${family}';src:url(data:${mime[file.split('.').pop()]};base64,${readFileSync(join(pub, file)).toString('base64')});font-weight:${weight};}`;
const css = [
  ...[400, 500, 600, 700, 800, 900].map((w) => font('PC Sans', `fonts/pc/pc-sans-${w}.woff2`, w)),
  ...[700, 800, 900].map((w) => font('PC Display', `fonts/pc/pc-display-${w}.woff2`, w)),
  ...['balium.ttf', 'kiwi-soda.ttf', 'matcha-cih.ttf', 'minecraft.ttf', 'cartas-de-abril.otf', 'eastern-rhodopes.otf', 'satyr-sp.otf'].map((f) => font(`FM ${f.split('.')[0]}`, `fonts/pixels-galore/${f}`)),
].join('');

// Escala de cada moldura da base (só pra mostrar na prancha; a que vale é a do arte/gerar.py).
const scales = {};

const browser = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {});
const page = await browser.newPage({ deviceScaleFactor: 1 });
const done = [];
for (const job of jobs) {
  const { w = 1800, h = 600 } = job;
  await page.setViewportSize({ width: w, height: h });
  const big = job.transparent ? { size: 1024, off: 128 } : null; // moldura: desenha com folga em volta pra medir
  if (big) await page.setViewportSize({ width: big.size, height: big.size });
  const shot = async (t) => { const svg = big ? job.svg(t).replace(`viewBox="0 0 ${w} ${h}" width="${w}" height="${h}"`, `viewBox="${-big.off} ${-big.off} ${big.size} ${big.size}" width="${big.size}" height="${big.size}"`) : job.svg(t); await page.setContent(`<style>${css}html,body{margin:0;background:${job.transparent ? 'transparent' : '#000'}}svg{display:block}</style>${svg}`); await page.evaluate(() => document.fonts.ready); return page.screenshot({ type: 'png', omitBackground: !!job.transparent }); };
  const dest = join(outRoot || pub, outRoot ? job.out.replace(/\//g, '__') : job.out);
  mkdirSync(dirname(dest), { recursive: true });
  let info; let cells = null; let png; let scale = job.scale;
  if (big) {
    // Tira todos os quadros, mede até onde o desenho vai e recorta um quadrado
    // centrado que pega tudo: nada sai cortado. Se o desenho passa dos 768, a
    // moldura encolhe e a escala dela sobe na mesma medida (o anel não muda de tamanho na tela).
    const shots = []; for (let k = 0; k < Math.max(1, job.frames); k += 1) shots.push(await shot(job.frames ? k / job.frames : 0));
    const mid = big.size / 2; let half = w / 2;
    for (const s of shots) { const { data, info: i } = await sharp(s).ensureAlpha().extractChannel(3).raw().toBuffer({ resolveWithObject: true }); for (let y = 0; y < i.height; y += 1) for (let x = 0; x < i.width; x += 1) if (data[y * i.width + x] > 12) { const d = Math.max(Math.abs(x + 0.5 - mid), Math.abs(y + 0.5 - mid)); if (d > half) half = d; } }
    half = Math.min(mid, Math.ceil(half) + (half > w / 2 ? 6 : 0));
    if (half >= mid) console.warn(`  atenção: ${job.slug} passa até da folga de medir`);
    scale = Math.round(job.scale * (half / (w / 2)) * 1000) / 1000;
    const cut = (s, size) => sharp(s).extract({ left: mid - half, top: mid - half, width: half * 2, height: half * 2 }).resize(size, size).png().toBuffer();
    png = await cut(shots[0], w);
    if (job.frames) {
      // Moldura animada: os quadros em 400px, juntados num WebP que repete.
      cells = []; for (const s of shots) cells.push(await cut(s, 400));
      info = await sharp(cells, { join: { animated: true } }).webp({ quality: 78, alphaQuality: 88, effort: 5, loop: 0, delay: cells.map(() => Math.round(1000 / job.fps)) }).toFile(dest);
    } else info = await sharp(png).webp({ quality: 90, alphaQuality: 100, effort: 6 }).toFile(dest);
    scales[job.out.replace(/^loja\//, '').replace(/\.webp$/, '')] = scale;
  } else {
    png = await shot(0);
    const img = sharp(png);
    info = await (dest.endsWith('.webp') ? img.webp({ quality: 84, effort: 6, smartSubsample: true }) : img.jpeg({ quality: 88, mozjpeg: true })).toFile(dest);
  }
  done.push({ ...job, w, h, png, cells, scale, kb: Math.round(info.size / 1024) });
  console.log(`${job.out}: ${w}x${h}${job.frames ? `, ${job.frames} quadros` : ''}${big ? `, escala ${scale}` : ''}, ${Math.round(info.size / 1024)} KB`);
}
await browser.close();

// Foto única com todos, separados por parte (pra aprovar de uma vez).
if (sheet) {
  const SW = 1900; const pad = 24; const gap = 14; const label = 30; const head = 64;
  const esc = (x) => String(x).replace(/&/g, '&amp;').replace(/</g, '&lt;');
  const text = (str, w, h, size, fill, weight = 400) => Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><text x="2" y="${Math.round(h * 0.7)}" font-family="DejaVu Sans, sans-serif" font-size="${size}" font-weight="${weight}" fill="${fill}">${esc(str)}</text></svg>`);
  const groups = [...new Set(done.map((d) => d.group || 'Banners'))];
  const tiles = []; let y = pad;
  for (const g of groups) {
    const list = done.filter((d) => (d.group || 'Banners') === g);
    const clear = !!list[0].transparent;
    const cols = clear ? 8 : list[0].w / list[0].h > 2 ? 3 : 4; const cw = Math.floor((SW - pad * 2 - (cols - 1) * gap) / cols);
    tiles.push({ input: text(`${g}  (${list.length})`, SW - pad * 2, head, 30, '#ffffff', 700), left: pad, top: y }); y += head;
    // Moldura: mostra em cima de uma foto de exemplo, do tamanho que fica no app.
    const sampleFor = async (sc) => { const av = Math.round(cw / (sc || 1.5)); return sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${cw}" height="${cw}"><defs><linearGradient id="a" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#5b8def"/><stop offset="1" stop-color="#8a5cf6"/></linearGradient><clipPath id="c"><circle cx="${cw / 2}" cy="${cw / 2}" r="${av / 2}"/></clipPath></defs><rect width="${cw}" height="${cw}" rx="14" fill="#1b1e26"/><g clip-path="url(#c)"><rect width="${cw}" height="${cw}" fill="url(#a)"/><circle cx="${cw / 2}" cy="${cw / 2 - av * 0.1}" r="${av * 0.2}" fill="#fff" opacity="0.9"/><ellipse cx="${cw / 2}" cy="${cw / 2 + av * 0.46}" rx="${av * 0.36}" ry="${av * 0.3}" fill="#fff" opacity="0.9"/></g></svg>`)).png().toBuffer(); };
    let col = 0; let rowH = 0;
    for (const d of list) {
      const th = Math.round(cw * d.h / d.w);
      if (col === cols) { col = 0; y += rowH + label + gap; rowH = 0; }
      const x = pad + col * (cw + gap);
      if (clear) tiles.push({ input: await sampleFor(d.scale), left: x, top: y });
      tiles.push({ input: await sharp(d.png).resize({ width: cw }).png().toBuffer(), left: x, top: y }, { input: text(d.label || d.slug, cw, label, clear ? 13 : 17, '#c9cdd6'), left: x, top: y + th + 2 });
      rowH = Math.max(rowH, th); col += 1;
    }
    y += rowH + label + pad;
  }
  await sharp({ create: { width: SW, height: y, channels: 3, background: '#0e1014' } }).composite(tiles).jpeg({ quality: 86, mozjpeg: true }).toFile(sheet);
  console.log(`prancha: ${sheet} (${SW}x${y})`);
}
