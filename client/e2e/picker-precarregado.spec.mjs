import { test, expect } from '@playwright/test';
import { handler, imageHandler } from './mock-api.mjs';

// "Deixe o menu com tudo pré-carregado pra abrir com os emoji etc de uma vez":
// as listas (categorias de GIF, GIFs em alta, figurinhas pessoais e da Loja
// dos criadores) são buscadas antes de alguém abrir o menu, e ao abrir os
// emojis padrão aparecem todos de uma vez (não mais em lotes).
test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    try { localStorage.setItem('theme', 'dark'); localStorage.setItem('layoutStyle', 'normal2'); sessionStorage.setItem('inicio-redirect-done', '1'); } catch { /* ok */ }
  });
  await page.route('**/socket.io/**', (r) => r.abort());
  await page.route('**/mock-img/**', imageHandler);
  await page.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
});

const json = (route, body) => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(body) });
const img = (n) => `http://localhost:4173/mock-img/${n}.svg`;

test('menu de emoji/figurinha/GIF abre com tudo já carregado', async ({ page }) => {
  const asked = [];
  await page.route('**/api/**', (route) => {
    const p = new URL(route.request().url()).pathname.replace(/^\/api/, '');
    if (p === '/gifs/categories') { asked.push(p); return json(route, { tags: [{ name: 'Feliz', searchterm: 'feliz', image: img(1) }, { name: 'Dança', searchterm: 'danca', image: img(2) }] }); }
    if (p === '/gifs/search') { asked.push(p); return json(route, { results: Array.from({ length: 8 }, (_, i) => ({ id: `g${i}`, preview: img(i + 3), full: img(i + 3) })) }); }
    if (p === '/personal-stickers') { asked.push(p); return json(route, { stickers: [{ id: 'p1', name: 'minha', url: img(20) }], hidden: 0, limit: 5, tier: 'SUPPORTER' }); }
    if (p === '/creator-shop/stickers') { asked.push(p); return json(route, { stickers: [{ id: 'c1', name: 'comprada', url: img(21) }] }); }
    return handler(route);
  });
  await page.goto('/channels/ch2');
  await expect(page.locator('.chat-header')).toBeVisible({ timeout: 20_000 });
  // Sem abrir nada: as listas chegam sozinhas logo depois do app abrir.
  await expect.poll(() => [...new Set(asked)].sort(), { timeout: 15_000 })
    .toEqual(['/creator-shop/stickers', '/gifs/categories', '/gifs/search', '/personal-stickers']);
  const before = asked.length;

  await page.getByRole('button', { name: 'Emojis, figurinhas e GIFs' }).click();
  // Todos os emojis padrão já no primeiro quadro (antes vinham 240 e o resto depois).
  await expect(page.locator('.emoji-picker-grid-all')).toBeVisible();
  const count = await page.locator('.emoji-picker-grid-all > button').count();
  expect(count).toBeGreaterThan(1500);

  // Figurinhas: pessoais e da Loja dos criadores na hora, sem esperar o servidor.
  await page.getByRole('button', { name: 'Figurinhas', exact: true }).click();
  await expect(page.locator('.creator-stickers img')).toHaveCount(1, { timeout: 500 });
  // GIFs: o mural com as categorias aparece na hora.
  await page.getByRole('button', { name: 'GIFs', exact: true }).click();
  await expect(page.locator('.gif-picker-mural-tile', { hasText: 'Dança' })).toBeVisible({ timeout: 500 });
  await expect(page.getByText('Buscando...')).toHaveCount(0);
  // E abrir o menu não pediu nada de novo ao servidor (tudo veio do pré-carregamento).
  expect(asked.slice(before).filter((p) => p.startsWith('/gifs'))).toEqual([]);
});
