// Gera as "folhas" de emoji (sprite atlas) de cada estilo:
//   src/assets/emoji-atlas/<estilo>-atlas.webp  — todos os emojis do seletor numa imagem só
//   src/assets/emoji-atlas/<estilo>-atlas.json  — em que quadradinho está cada emoji
// (em src/assets o Vite põe o hash no nome: o navegador guarda por 1 ano.)
//
// Por quê: antes cada emoji do seletor era uma imagem separada baixada do
// CDN (jsDelivr) — ~1900 downloads, e o emoji só aparecia no tema depois que
// a imagem dele chegava. Com a folha, o site baixa UM arquivo do próprio
// servidor (fica no cache) e todos aparecem de uma vez, na hora.
//
// Rodar (precisa de internet pro npm e do sharp):
//   cd client && node scripts/emoji-atlas.mjs [estilo...]
// Os pacotes são os MESMOS (e na mesma versão) que utils/emojiStyle.js usa
// no CDN, então o desenho é idêntico. Licenças: Twemoji (CC-BY 4.0),
// Noto (Apache 2.0), OpenMoji (CC BY-SA 4.0), Fluent (MIT).
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const sharp = require('sharp');
const here = dirname(fileURLToPath(import.meta.url));
const client = join(here, '..');
const sets = join(client, 'public', 'emoji-sets');
const out = join(client, 'src', 'assets', 'emoji-atlas');

// Mesmo pacote/versão do CDN (utils/emojiStyle.js → SETS).
const PACKAGES = {
  twemoji: { pkg: '@twemoji/svg@15.0.0', dir: '' },
  noto: { pkg: '@svgmoji/noto@0.2.0', dir: 'svg' },
  openmoji: { pkg: '@svgmoji/openmoji@2.0.0', dir: 'svg' },
  fluent: { pkg: '@lobehub/fluent-emoji-flat@1.1.0', dir: 'assets' },
};

// Tamanho de cada desenho na folha (px) e a margem transparente em volta —
// a margem evita que o vizinho "vaze" quando a folha é reduzida na tela.
export const CELL = 48;
export const PAD = 2;
const STEP = CELL + PAD * 2;
const COLS = 48;

// Mesma chave de utils/emojiStyle.js: hexa minúsculo, sem FE0F, sem zeros à esquerda.
const keyFromCodepoints = (cps) => cps
  .map((cp) => cp.toLowerCase().replace(/^0+(?=.)/, ''))
  .filter((cp) => cp !== 'fe0f')
  .join('-');
const emojiKey = (emoji) => keyFromCodepoints([...emoji].map((c) => c.codePointAt(0).toString(16)));

const groups = JSON.parse(readFileSync(require.resolve('unicode-emoji-json/data-by-group.json'), 'utf8'));
const pickerEmojis = groups.flatMap((g) => g.emojis.map((e) => e.emoji));

async function build(style) {
  const { pkg, dir } = PACKAGES[style];
  const work = mkdtempSync(join(tmpdir(), `atlas-${style}-`));
  const tgz = execFileSync('npm', ['pack', pkg, '--silent'], { cwd: work, encoding: 'utf8' }).trim().split('\n').pop();
  execFileSync('tar', ['xzf', tgz], { cwd: work });
  const svgDir = join(work, 'package', dir);

  const files = JSON.parse(readFileSync(join(sets, `${style}.json`), 'utf8'));
  const byKey = new Map();
  for (const f of files) { const k = keyFromCodepoints(f.split('-')); if (!byKey.has(k)) byKey.set(k, f); }

  const keys = [];
  const tiles = [];
  for (const emoji of pickerEmojis) {
    const key = emojiKey(emoji);
    const file = byKey.get(key);
    if (!file || keys.includes(key)) continue;
    const path = join(svgDir, `${file}.svg`);
    if (!existsSync(path)) continue;
    try {
      const png = await sharp(readFileSync(path), { density: 300 })
        .resize(CELL, CELL, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
        .png().toBuffer();
      const i = keys.length;
      keys.push(key);
      tiles.push({ input: png, left: (i % COLS) * STEP + PAD, top: Math.floor(i / COLS) * STEP + PAD });
    } catch { /* SVG que o sharp não lê: esse emoji fica fora da folha (usa a imagem avulsa) */ }
  }

  const rows = Math.ceil(keys.length / COLS);
  const width = COLS * STEP;
  const height = rows * STEP;
  const img = await sharp({ create: { width, height, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } })
    .composite(tiles)
    .webp({ quality: 90, alphaQuality: 100, effort: 6, smartSubsample: true })
    .toBuffer();
  writeFileSync(join(out, `${style}-atlas.webp`), img);
  writeFileSync(join(out, `${style}-atlas.json`), JSON.stringify({ v: 1, cell: CELL, pad: PAD, cols: COLS, width, height, keys }));
  console.log(`${style}: ${keys.length} emojis, ${width}x${height}, ${(img.length / 1024).toFixed(0)} KB`);
}

const wanted = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(PACKAGES);
for (const s of wanted) await build(s);
