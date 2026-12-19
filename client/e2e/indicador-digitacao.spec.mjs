import { test, expect } from '@playwright/test';
import { handler, imageHandler } from './mock-api.mjs';

// Indicador de digitação de Assinante (dez/2026): Configurações → Indicador
// de digitação. Três emojis, animação e texto; a prévia muda na hora e salva
// sozinho. Quem não assina vê tudo travado e o convite pra Assinatura.

const json = (route, body, status = 200) => route.fulfill({ status, contentType: 'application/json', body: JSON.stringify(body) });
const OPTIONS = {
  animations: [{ id: 'none', label: 'Nenhuma' }, { id: 'bounce', label: 'Pulando' }, { id: 'wave', label: 'Onda' }],
  texts: ['está digitando…', 'está grasnando…', 'está latindo…'],
};

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    try {
      localStorage.setItem('theme', 'dark');
      localStorage.setItem('layoutStyle', 'normal2');
      sessionStorage.setItem('inicio-redirect-done', '1');
    } catch { /* sem storage */ }
  });
  await page.route('**/api/**', handler);
  await page.route('**/socket.io/**', (r) => r.abort());
  await page.route('**/mock-img/**', imageHandler);
  await page.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
});

async function openTab(page) {
  await page.goto('/inicio');
  await expect(page.locator('.home-hero')).toBeVisible({ timeout: 20_000 });
  await page.locator('.top-more-btn').click();
  await page.locator('.top-more-menu').getByRole('menuitem', { name: 'Configurações' }).click();
  await expect(page.locator('.settings-modal-layout')).toBeVisible();
  await page.locator('.settings-modal-layout').getByRole('button', { name: /Indicador de digitação/ }).first().click();
  await expect(page.locator('.tfx-settings')).toBeVisible();
}

test.describe('indicador de digitação (1440px)', () => {
  test.use({ viewport: { width: 1440, height: 900 } });

  test('Assinante escolhe animação e texto: a prévia muda e salva sozinho', async ({ page }) => {
    const puts = [];
    await page.route('**/api/typing-indicator', async (route) => {
      const m = route.request().method();
      if (m === 'GET') return json(route, { canUse: true, value: { e: [{ u: '🐧' }, { u: '🐧' }, { u: '🐧' }], a: 'none', t: 'está digitando…' }, ...OPTIONS });
      if (m === 'PUT') {
        const body = JSON.parse(route.request().postData() || '{}');
        puts.push(body);
        return json(route, { canUse: true, value: { e: body.emojis, a: body.animation, t: body.text } });
      }
      return json(route, { value: null });
    });
    await openTab(page);
    const box = page.locator('.tfx-settings');
    await expect(box.locator('.tfx-badge')).toContainText(/Assinante/i);
    await expect(box.locator('.tfx-slot')).toHaveCount(3);
    await expect(box.locator('.tfx-preview .typing-fx-emoji')).toHaveCount(3);

    await box.getByRole('combobox', { name: 'Animação' }).selectOption('bounce');
    await box.getByRole('combobox', { name: 'Texto' }).selectOption('está grasnando…');
    await expect(box.locator('.tfx-preview .typing-fx')).toHaveClass(/anim-bounce/);
    await expect(box.locator('.tfx-preview-line')).toContainText('está grasnando…');
    await expect.poll(() => puts.length).toBeGreaterThan(0);
    const last = puts[puts.length - 1];
    expect(last.animation).toBe('bounce');
    expect(last.text).toBe('está grasnando…');
    expect(last.emojis).toHaveLength(3);
    await expect(box.locator('.tfx-status')).toContainText('Salvo');
  });

  test('quem não assina vê travado e o convite pra Assinatura', async ({ page }) => {
    await page.route('**/api/typing-indicator', (route) => json(route, { canUse: false, value: null, ...OPTIONS }));
    await openTab(page);
    const box = page.locator('.tfx-settings');
    await expect(box).toHaveClass(/is-locked/);
    await expect(box.locator('.tfx-slot').first()).toBeDisabled();
    await expect(box.getByRole('combobox', { name: 'Animação' })).toBeDisabled();
    await expect(box.getByRole('button', { name: /Ver a Assinatura/ })).toBeVisible();
  });
});
