import { test } from '@playwright/test';
import { handler, imageHandler } from './mock-api.mjs';

// Foto do tema de Natal (Configurações → Aparência → Estilo de eventos).
// Só roda com NATAL_SHOT=<pasta>: tira as fotos de cada estilo pra conferir.
test.skip(!process.env.NATAL_SHOT, 'só com NATAL_SHOT');

if (process.env.PW_CHROME) test.use({ launchOptions: { executablePath: process.env.PW_CHROME } });

const STYLE = process.env.NATAL_STYLE || 'detalhado';
// NATAL_SEASON troca a data (anonovo, carnaval, halloween, festajunina, aniversario).
const SEASON = process.env.NATAL_SEASON || 'natal';

test('natal', async ({ page }, info) => {
  test.skip(info.project.name !== 'pc' && !process.env.NATAL_MOBILE, 'só no PC');
  await page.addInitScript(([style, season]) => {
    try {
      localStorage.setItem('theme', 'dark');
      sessionStorage.setItem('inicio-redirect-done', '1');
      localStorage.setItem('pc-season-preview', season);
      const p = JSON.parse(localStorage.getItem('pc-layout-prefs') || '{}');
      localStorage.setItem('pc-layout-prefs', JSON.stringify({ ...p, eventStyle: style }));
    } catch { /* */ }
  }, [STYLE, SEASON]);
  await page.route('**/api/**', (route) => handler(route));
  await page.route('**/socket.io/**', (r) => r.abort());
  await page.route('**/mock-img/**', (route) => imageHandler(route));
  await page.goto(process.env.NATAL_PATH || '/channels/ch2');
  await page.locator('.top-search-bar').waitFor({ timeout: 30000 });
  await page.waitForTimeout(2500);
  const dir = process.env.NATAL_SHOT;
  await page.screenshot({ path: `${dir}/${SEASON}-${STYLE}-${info.project.name}.png` });
  if (process.env.NATAL_DUMP) {
    const dump = await page.evaluate(() => {
      const pick = (sel) => [...document.querySelectorAll(sel)].slice(0, 3).map((e) => `${e.tagName}.${[...e.classList].join('.')}`);
      return {
        avatars: pick('[class*="avatar"]'), input: pick('textarea, [contenteditable="true"]'),
        inputParents: [...document.querySelectorAll('textarea, [contenteditable="true"]')].slice(0, 1).map((e) => { const o = []; let n = e; for (let i = 0; i < 6 && n; i++) { o.push(`${n.tagName}.${[...n.classList].join('.')}`); n = n.parentElement; } return o; }),
        banner: pick('.sidebar-banner, [class*="banner"]'), topbar: pick('.top-search-bar *[class*="avatar"], .top-search-bar-brand'),
        html: document.documentElement.getAttribute('data-pc-season') + ' / ' + document.documentElement.getAttribute('data-pc-event-style'),
        shell: document.querySelector('.app-shell')?.className,
      };
    });
    console.log(JSON.stringify(dump, null, 1));
  }
  if (process.env.NATAL_POP) {
    await page.locator('.pc-season-badge').click();
    await page.waitForTimeout(800);
    await page.screenshot({ path: `${dir}/${SEASON}-${STYLE}-cartao.png` });
  }
});

test('natal-config', async ({ page }, info) => {
  test.skip(info.project.name !== 'pc', 'só no PC');
  await page.addInitScript(() => {
    try { localStorage.setItem('theme', 'dark'); sessionStorage.setItem('inicio-redirect-done', '1'); localStorage.setItem('pc-season-preview', 'natal'); } catch { /* */ }
  });
  await page.route('**/api/**', (route) => handler(route));
  await page.route('**/socket.io/**', (r) => r.abort());
  await page.route('**/mock-img/**', (route) => imageHandler(route));
  await page.goto('/channels/ch2');
  await page.locator('.top-search-bar').waitFor({ timeout: 30000 });
  await page.waitForTimeout(1500);
  await page.locator('.top-more-btn').click();
  await page.locator('.top-more-menu').getByRole('menuitem', { name: 'Configurações' }).click();
  await page.locator('.settings-modal-layout').waitFor();
  await page.locator('.settings-modal-layout').getByText('Aparência', { exact: true }).first().click();
  await page.waitForTimeout(800);
  const block = page.locator('.settings-block', { hasText: 'Estilo de eventos' });
  await block.scrollIntoViewIfNeeded();
  await page.waitForTimeout(400);
  await page.screenshot({ path: `${process.env.NATAL_SHOT}/natal-config.png` });
  await block.getByRole('radio', { name: /Minimalista/ }).click();
  await page.waitForTimeout(500);
  const attr = await page.evaluate(() => document.documentElement.getAttribute('data-pc-event-style'));
  console.log('estilo depois do clique:', attr);
  await block.screenshot({ path: `${process.env.NATAL_SHOT}/natal-config-bloco.png` });
});
