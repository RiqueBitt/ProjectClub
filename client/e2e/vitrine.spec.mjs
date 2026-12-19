import { test, expect } from '@playwright/test';

// Página inicial: vitrine de aparelhos (.lc-stage) e faixa de canais (.lc-run).
// As molduras são CSS e as telas são fotos reais do app
// (public/apps/projectclub/shots/vitrine-*.jpg, ver scripts/vitrine-fotos.mjs).

function watchErrors(page) {
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => {
    if (m.type() === 'error' && /Unhandled render error|TypeError|ReferenceError/.test(m.text())) errors.push(m.text());
  });
  return errors;
}

test.beforeEach(async ({ page }) => {
  // Sem sessão: a raiz mostra a página inicial pública.
  await page.route('**/api/**', (r) => r.fulfill({ status: 401, json: { error: 'sem sessão' } }));
  await page.route('**/socket.io/**', (r) => r.abort());
  await page.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
});

test('vitrine: os aparelhos aparecem com as fotos do app e não vazam pros lados', async ({ page }, info) => {
  const errors = watchErrors(page);
  await page.goto('/');
  const stage = page.locator('.lc-stage');
  await expect(stage).toBeAttached({ timeout: 20_000 });
  await stage.scrollIntoViewIfNeeded();
  // Entrou na tela: os aparelhos sobem e ficam visíveis.
  await expect(stage).toHaveClass(/is-in/);
  const phone = info.project.name === 'celular';
  await expect(page.locator('.lc-stage > .lc-dev.is-pc')).toBeVisible();
  await expect(page.locator('.lc-stage > .lc-dev.is-phone')).toBeVisible();
  // No celular o notebook sai (não cabe); no PC ficam os três.
  if (phone) await expect(page.locator('.lc-stage > .lc-dev.is-note')).toBeHidden();
  else await expect(page.locator('.lc-stage > .lc-dev.is-note')).toBeVisible();

  await expect.poll(() => page.evaluate(() => [...document.querySelectorAll('.lc-stage > .lc-dev')]
    .filter((d) => getComputedStyle(d).display !== 'none')
    .every((d) => { const img = d.querySelector('img'); return img.complete && img.naturalWidth > 0 && getComputedStyle(d).opacity === '1'; }))).toBe(true);

  const info2 = await page.evaluate(() => {
    const lp = document.querySelector('.lp');
    const st = document.querySelector('.lc-stage').getBoundingClientRect();
    const devs = [...document.querySelectorAll('.lc-stage > .lc-dev')].filter((d) => getComputedStyle(d).display !== 'none').map((d) => {
      const r = d.getBoundingClientRect();
      return { left: r.left, right: r.right, top: r.top, bottom: r.bottom, src: d.querySelector('img').getAttribute('src'), alt: d.querySelector('img').alt };
    });
    return { vw: window.innerWidth, overflow: lp.scrollWidth - lp.clientWidth, st: { top: st.top, bottom: st.bottom }, devs };
  });
  expect(info2.overflow).toBe(0);
  for (const d of info2.devs) {
    expect(d.left, d.src).toBeGreaterThanOrEqual(0);
    expect(d.right, d.src).toBeLessThanOrEqual(info2.vw);
    // Todos apoiados na mesma base: nenhum passa do fim da vitrine.
    expect(d.bottom, d.src).toBeLessThanOrEqual(info2.st.bottom + 1);
    expect(d.top, d.src).toBeGreaterThanOrEqual(info2.st.top - 1);
    expect(d.src).toMatch(/^\/apps\/projectclub\/shots\/vitrine-(pc|notebook|celular)\.jpg$/);
    expect(d.alt.length).toBeGreaterThan(10);
  }
  expect(errors).toEqual([]);
});

test('faixa de canais: as duas fileiras andam juntas e é só enfeite', async ({ page }) => {
  await page.goto('/');
  const run = page.locator('.lc-run');
  await expect(run).toBeAttached({ timeout: 20_000 });
  await expect(run).toHaveAttribute('aria-hidden', 'true');
  await run.scrollIntoViewIfNeeded();
  await page.waitForTimeout(700);
  // A pílula azul só "acende" o canal certo se as fileiras estiverem no mesmo ponto.
  const pos = await page.evaluate(() => [...document.querySelectorAll('.lc-run-track')].map((t) => ({
    x: new DOMMatrixReadOnly(getComputedStyle(t).transform).m41, w: t.getBoundingClientRect().width, anim: getComputedStyle(t).animationName,
  })));
  expect(pos).toHaveLength(2);
  expect(pos[0].anim).toBe('lc-run');
  expect(pos[0].x).toBeLessThan(0);
  expect(Math.abs(pos[0].x - pos[1].x)).toBeLessThan(1);
  expect(Math.abs(pos[0].w - pos[1].w)).toBeLessThan(1);
  const overflow = await page.evaluate(() => { const lp = document.querySelector('.lp'); return lp.scrollWidth - lp.clientWidth; });
  expect(overflow).toBe(0);
});

test('reduzir movimento: vitrine já aparece parada e a faixa não anda', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  const stage = page.locator('.lc-stage');
  await expect(stage).toBeAttached({ timeout: 20_000 });
  await expect(stage).not.toHaveClass(/is-wait/);
  const state = await page.evaluate(() => ({
    devs: [...document.querySelectorAll('.lc-stage > .lc-dev')].filter((d) => getComputedStyle(d).display !== 'none').map((d) => getComputedStyle(d).opacity),
    anim: getComputedStyle(document.querySelector('.lc-run-track')).animationName,
    lit: getComputedStyle(document.querySelector('.lc-run-row.is-lit')).display,
  }));
  expect(state.devs.every((o) => o === '1')).toBe(true);
  expect(state.anim).toBe('none');
  expect(state.lit).toBe('none');
});
