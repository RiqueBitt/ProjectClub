import { test, expect } from '@playwright/test';
import { handler, imageHandler, ME } from './mock-api.mjs';

// "O emoji está carregando lentamente no menu" — com um tema de emoji, o
// seletor desenha tudo da folha do tema (uma imagem do próprio site), sem um
// download por emoji no CDN.
test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    try { localStorage.setItem('theme', 'dark'); localStorage.setItem('layoutStyle', 'normal2'); sessionStorage.setItem('inicio-redirect-done', '1'); } catch { /* ok */ }
  });
  await page.route('**/socket.io/**', (r) => r.abort());
  await page.route('**/mock-img/**', imageHandler);
  await page.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
});

const json = (route, body, status = 200) => route.fulfill({ status, contentType: 'application/json', body: JSON.stringify(body) });

test('seletor de emoji com tema: tudo sai da folha, sem baixar emoji por emoji', async ({ page }) => {
  const me = { ...ME, emojiStyle: 'twemoji' };
  const cdn = [];
  page.on('request', (r) => { if (r.url().includes('cdn.jsdelivr.net')) cdn.push(r.url()); });
  await page.route('**/api/**', (route) => {
    const p = new URL(route.request().url()).pathname.replace(/^\/api/, '');
    if (p === '/auth/refresh') return json(route, { accessToken: 'x', user: me });
    return handler(route);
  });
  await page.goto('/channels/ch2');
  await expect(page.locator('.chat-header')).toBeVisible({ timeout: 20_000 });
  await page.getByRole('button', { name: 'Emojis, figurinhas e GIFs' }).click();
  const grid = page.locator('.emoji-picker-grid').last();
  await expect(grid).toBeVisible();
  // Os emojis do seletor viram a folha do tema (sem esperar cada imagem).
  await expect(grid.locator('.styled-emoji-atlas').first()).toBeVisible({ timeout: 5000 });
  const n = await grid.locator('.styled-emoji-atlas').count();
  expect(n).toBeGreaterThan(200);
  // O desenho veio da folha mesmo (posição dentro da imagem grande).
  const bg = await grid.locator('.styled-emoji-atlas').first().evaluate((el) => getComputedStyle(el).backgroundImage);
  expect(bg).toContain('twemoji-atlas');
  // Nenhum download avulso pros emojis do seletor.
  expect(cdn.filter((u) => u.endsWith('.svg')).length).toBeLessThan(5);
});
