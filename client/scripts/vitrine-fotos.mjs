// Refaz as fotos da vitrine de aparelhos da página inicial
// (public/apps/projectclub/shots/vitrine-*.jpg).
//
// São fotos do app de verdade, no visual Clássico, com a conversa de exemplo
// do e2e/_club-shots.spec.mjs — nada desenhado nem gerado. Uso (na pasta client):
//   npm run build && node scripts/vitrine-fotos.mjs
// Precisa do navegador do Playwright (`npx playwright install chromium`). Pra
// usar outro arquivo de configuração: PW_CONFIG=playwright.local.config.mjs.
import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const client = join(dirname(fileURLToPath(import.meta.url)), '..');
const out = join(client, 'public/apps/projectclub/shots');
const tmp = mkdtempSync(join(tmpdir(), 'vitrine-'));

// [arquivo final, largura final, projeto do Playwright, tela, opções extras]
const FOTOS = [
  ['vitrine-pc.jpg', 1600, 'pc', 'chat', { CLUB_VIEW: '1600x1000' }],
  ['vitrine-notebook.jpg', 1280, 'pc', 'call', { CLUB_VIEW: '1600x1000' }],
  ['vitrine-celular.jpg', 540, 'celular', 'chat', { CLUB_MORE: '1' }],
];

try {
  for (const [file, width, project, screen, extra] of FOTOS) {
    const run = spawnSync('npx', ['playwright', 'test', ...(process.env.PW_CONFIG ? ['-c', process.env.PW_CONFIG] : []), 'e2e/_club-shots.spec.mjs', `--project=${project}`], {
      cwd: client, stdio: 'inherit', shell: process.platform === 'win32',
      env: { ...process.env, CLUB_SHOTS: tmp, CLUB_VISUAL: 'classic', CLUB_CLEAN: '1', CLUB_ONLY: screen, ...extra },
    });
    if (run.status !== 0) throw new Error(`A foto "${screen}" (${project}) não saiu.`);
    const png = join(tmp, `${project}-${screen}-classic-preto-azul.png`);
    const info = await sharp(png).resize({ width }).jpeg({ quality: 84, mozjpeg: true }).toFile(join(out, file));
    console.log(`${file}: ${info.width}x${info.height}, ${Math.round(info.size / 1024)} KB`);
  }
} finally {
  rmSync(tmp, { recursive: true, force: true });
}
