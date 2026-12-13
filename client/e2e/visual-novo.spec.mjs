import { test, expect } from '@playwright/test';
import { handler, imageHandler } from './mock-api.mjs';

// Visual Fusão (dez/2026, styles/club.css + styles/fusao.css; por dentro o valor
// "novo"): barra de ícones, a cor da seção aberta, painel "Agora", tema e cor de
// destaque em Configurações → Aparência, e o visual clássico.

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    try {
      localStorage.setItem('layoutStyle', 'normal2');
      sessionStorage.setItem('inicio-redirect-done', '1');
      // O clássico é o padrão: estes testes ligam a Fusão.
      if (!localStorage.getItem('pc-layout-prefs')) localStorage.setItem('pc-layout-prefs', JSON.stringify({ visual: 'novo' }));
    } catch { /* sem storage */ }
  });
  await page.route('**/api/**', handler);
  await page.route('**/socket.io/**', (r) => r.abort());
  await page.route('**/mock-img/**', imageHandler);
});

test('chat: Fusão ligada, canal aberto na cor da seção e painel Agora com o evento ao vivo', async ({ page }, info) => {
  test.skip(info.project.name !== 'pc', 'colunas laterais só no PC');
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('/channels/ch2');
  await expect(page.locator('.chat-header')).toBeVisible({ timeout: 20_000 });
  await expect(page.locator('html')).toHaveAttribute('data-visual', 'club');
  await expect(page.locator('html')).toHaveAttribute('data-fusao', '1');
  await expect(page.locator('.club-rail-btn[data-sec="comunidade"]')).toHaveClass(/is-active/);
  // A barra de ícones marca a seção aberta no <html>, e é ela que pinta o app.
  await expect(page.locator('html')).toHaveAttribute('data-fz-sec', 'comunidade');
  const sec = await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--fz-sec').trim());
  expect(sec.toLowerCase()).toBe('#3ec8f4');
  // Canal aberto: degradê na cor da seção (no Minimalista era uma pílula branca).
  const bg = await page.locator('.n2-sidebar .channel-item.active').evaluate((el) => getComputedStyle(el).backgroundImage);
  expect(bg).toContain('linear-gradient');
  // Fonte própria.
  const font = await page.evaluate(() => getComputedStyle(document.body).fontFamily);
  expect(font).toContain('PC Sans');
  const agora = page.locator('.members-list .agora');
  await expect(agora).toBeVisible();
  await expect(agora.locator('.agora-title')).toHaveText('Agora');
  await expect(agora.locator('.agora-event').first()).toContainText('Evento de figurinhas');
  await expect(page.locator('.members-list-head')).toBeVisible();
  expect(errors).toEqual([]);
});

test('aparência: trocar tema e cor de destaque aplica na hora e salva na conta', async ({ page }, info) => {
  test.skip(info.project.name !== 'pc', 'configurações conferidas no PC');
  const patches = [];
  page.on('request', (r) => { if (r.method() === 'PATCH' && r.url().includes('/users/me/settings')) patches.push(r.postDataJSON()); });
  await page.goto('/inicio');
  await page.locator('.club-rail-btn[aria-label="Configurações"]').click();
  await page.getByText(/^Aparência$/).first().click();
  await expect(page.getByRole('heading', { name: 'Visual', exact: true })).toBeVisible();
  await page.getByRole('radiogroup', { name: 'Tema' }).getByRole('radio', { name: 'Claro' }).click();
  await expect(page.locator('html')).toHaveAttribute('data-club-theme', 'claro');
  await page.getByRole('radio', { name: 'Roxo' }).click();
  await expect(page.locator('html')).toHaveAttribute('data-accent', 'roxo');
  const brand = await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--brand').trim());
  expect(brand.toLowerCase()).toBe('#a970ff');
  await expect.poll(() => patches.some((p) => p.layoutPrefs?.theme === 'claro' && p.layoutPrefs?.accent === 'roxo'), { timeout: 5000 }).toBe(true);
  // Voltando pra "Por seção", a cor volta a ser a da seção aberta (Central).
  await page.getByRole('radio', { name: 'Por seção' }).click();
  await expect.poll(() => page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--brand').trim().toLowerCase())).toBe('#3d82f0');
  // Só existem dois estilos: Clássico e Fusão (o Minimalista saiu).
  await expect(page.getByRole('radiogroup', { name: 'Estilo', exact: true }).getByRole('radio')).toHaveText(['Clássico', 'Fusão']);
  // Visual clássico: tira o atributo; a barra de servidores continua (vale pra todos desde dez/2026).
  await page.getByRole('radiogroup', { name: 'Estilo', exact: true }).getByRole('radio', { name: 'Clássico' }).click();
  await expect(page.locator('html')).not.toHaveAttribute('data-visual', 'club');
  await expect(page.locator('html')).not.toHaveAttribute('data-fusao', '1');
  await expect(page.locator('.club-rail')).toHaveCount(1);
});

test('celular: sem barra de ícones, destaques continuam na gaveta e sem rolagem lateral', async ({ page }, info) => {
  test.skip(info.project.name !== 'celular', 'só no celular');
  await page.goto('/inicio');
  await expect(page.locator('.home-hero')).toBeVisible({ timeout: 20_000 });
  await expect(page.locator('.club-rail')).toBeHidden();
  const overflow = await page.evaluate(() => document.scrollingElement.scrollWidth - document.scrollingElement.clientWidth);
  expect(overflow).toBeLessThanOrEqual(1);
});
