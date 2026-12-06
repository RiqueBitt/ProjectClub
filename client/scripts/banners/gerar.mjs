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

const sets = [];
for (const file of ['loja.mjs', 'central.mjs', 'apps.mjs']) {
  try { sets.push(...(await import(pathToFileURL(join(here, file)).href)).default); } catch (e) { if (e.code !== 'ERR_MODULE_NOT_FOUND') throw e; }
}
const jobs = sets.filter((j) => !only || only.has(j.slug));
if (!jobs.length) { console.error('Nenhum banner com esse nome.'); process.exit(1); }

// As fontes vão embutidas na página (a página em branco não pode abrir arquivo do disco).
const mime = { woff2: 'font/woff2', ttf: 'font/ttf', otf: 'font/otf' };
const font = (family, file, weight = '400') => `@font-face{font-family:'${family}';src:url(data:${mime[file.split('.').pop()]};base64,${readFileSync(join(pub, file)).toString('base64')});font-weight:${weight};}`;
const css = [
  ...[400, 500, 600, 700, 800, 900].map((w) => font('PC Sans', `fonts/pc/pc-sans-${w}.woff2`, w)),
  ...[700, 800, 900].map((w) => font('PC Display', `fonts/pc/pc-display-${w}.woff2`, w)),
  ...['balium.ttf', 'kiwi-soda.ttf', 'matcha-cih.ttf', 'minecraft.ttf', 'cartas-de-abril.otf', 'eastern-rhodopes.otf', 'satyr-sp.otf'].map((f) => font(`FM ${f.split('.')[0]}`, `fonts/pixels-galore/${f}`)),
].join('');

const browser = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {});
const page = await browser.newPage({ deviceScaleFactor: 1 });
const done = [];
for (const job of jobs) {
  const { w = 1800, h = 600 } = job;
  await page.setViewportSize({ width: w, height: h });
  await page.setContent(`<style>${css}html,body{margin:0;background:#000}svg{display:block}</style>${job.svg()}`);
  await page.evaluate(() => document.fonts.ready);
  const png = await page.screenshot({ type: 'png' });
  const dest = join(outRoot || pub, outRoot ? job.out.replace(/\//g, '__') : job.out);
  mkdirSync(dirname(dest), { recursive: true });
  const img = sharp(png);
  const info = await (dest.endsWith('.webp') ? img.webp({ quality: 84, effort: 6, smartSubsample: true }) : img.jpeg({ quality: 88, mozjpeg: true })).toFile(dest);
  done.push({ ...job, w, h, png, kb: Math.round(info.size / 1024) });
  console.log(`${job.out}: ${w}x${h}, ${Math.round(info.size / 1024)} KB`);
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
    const cols = list[0].w / list[0].h > 2 ? 3 : 4; const cw = Math.floor((SW - pad * 2 - (cols - 1) * gap) / cols);
    tiles.push({ input: text(`${g}  (${list.length})`, SW - pad * 2, head, 30, '#ffffff', 700), left: pad, top: y }); y += head;
    let col = 0; let rowH = 0;
    for (const d of list) {
      const th = Math.round(cw * d.h / d.w);
      if (col === cols) { col = 0; y += rowH + label + gap; rowH = 0; }
      const x = pad + col * (cw + gap);
      tiles.push({ input: await sharp(d.png).resize({ width: cw }).png().toBuffer(), left: x, top: y }, { input: text(d.label || d.slug, cw, label, 17, '#c9cdd6'), left: x, top: y + th + 2 });
      rowH = Math.max(rowH, th); col += 1;
    }
    y += rowH + label + pad;
  }
  await sharp({ create: { width: SW, height: y, channels: 3, background: '#0e1014' } }).composite(tiles).jpeg({ quality: 86, mozjpeg: true }).toFile(sheet);
  console.log(`prancha: ${sheet} (${SW}x${y})`);
}
