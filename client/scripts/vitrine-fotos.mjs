// Fotos da vitrine de aparelhos da página inicial
// (public/apps/projectclub/shots/vitrine-*.jpg). São telas do app de verdade:
//
//  - vitrine-pc.jpg (monitor) e vitrine-celular.jpg (celular): prints que o dono
//    tirou do app do PC e do app de Android. Pra trocar, passe o arquivo novo:
//      node scripts/vitrine-fotos.mjs --pc caminho/print.png --celular caminho/print.jpg
//  - vitrine-notebook.jpg: a tela de call do app, montada com a comunidade de
//    verdade (canais, ícones, conta) e as pessoas que o dono escolheu. Os dados
//    ficam numa pasta FORA do repositório (são perfis de pessoas), no formato
//    descrito em e2e/_club-shots.spec.mjs (CLUB_REAL):
//      npm run build && node scripts/vitrine-fotos.mjs --call ../../pasta-com-dados
//
// A foto da call precisa do navegador do Playwright (`npx playwright install
// chromium`). Pra usar outra configuração: PW_CONFIG=playwright.local.config.mjs.
import { spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const client = join(dirname(fileURLToPath(import.meta.url)), '..');
const out = join(client, 'public/apps/projectclub/shots');
const arg = (name) => { const i = process.argv.indexOf(`--${name}`); return i === -1 ? null : process.argv[i + 1]; };

async function save(src, file, width) {
  const info = await sharp(src).flatten({ background: '#000' }).resize({ width }).jpeg({ quality: 85, mozjpeg: true }).toFile(join(out, file));
  console.log(`${file}: ${info.width}x${info.height}, ${Math.round(info.size / 1024)} KB (acerte width/height no LandingPage.jsx se mudou)`);
}

const pc = arg('pc'); const celular = arg('celular'); const call = arg('call');
if (!pc && !celular && !call) {
  console.error('Diga o que refazer: --pc <print>, --celular <print> e/ou --call <pasta com dados.json, media/ e fonts/>.');
  process.exit(1);
}
if (pc) await save(resolve(pc), 'vitrine-pc.jpg', 1600);
if (celular) await save(resolve(celular), 'vitrine-celular.jpg', 540);
if (call) {
  const real = resolve(call);
  if (!existsSync(join(real, 'dados.json'))) { console.error(`Não achei ${join(real, 'dados.json')}.`); process.exit(1); }
  const tmp = mkdtempSync(join(tmpdir(), 'vitrine-'));
  try {
    const run = spawnSync('npx', ['playwright', 'test', ...(process.env.PW_CONFIG ? ['-c', process.env.PW_CONFIG] : []), 'e2e/_club-shots.spec.mjs', '--project=pc'], {
      cwd: client, stdio: 'inherit', shell: process.platform === 'win32',
      // 1600x858: a mesma proporção do print do app do PC.
      env: { ...process.env, CLUB_SHOTS: tmp, CLUB_VISUAL: 'classic', CLUB_CLEAN: '1', CLUB_ONLY: 'call', CLUB_VIEW: '1600x858', CLUB_REAL: real },
    });
    if (run.status !== 0) throw new Error('A foto da call não saiu.');
    await save(join(tmp, 'pc-call-classic-preto-azul.png'), 'vitrine-notebook.jpg', 1280);
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
}
