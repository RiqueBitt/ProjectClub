import { test, expect } from '@playwright/test';
import { handler, imageHandler } from './mock-api.mjs';

// Loja (dez/2026: Economia + Loja numa página só): cartão e baú diário em
// cima, menu de categorias e vitrine embaixo. Filtra, abre o detalhe com
// prévia e pede confirmação com o preço final antes de comprar. Sem vazar na
// horizontal no PC nem no celular.
const SHOTS = process.env.SHOP_SHOTS; // pasta pra salvar prints (opcional)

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

const shot = async (page, name, info) => { if (SHOTS) await page.screenshot({ path: `${SHOTS}/${info.project.name}-${name}.png` }); };

test('loja segue o tema, com cartão, baú, vitrine, filtros, detalhe e confirmação', async ({ page }, info) => {
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('/loja');
  await expect(page.locator('.lj .lj-card').first()).toBeVisible();

  // A Loja segue o tema escolhido: no tema escuro o fundo é escuro.
  const bg = await page.locator('.shop-room').evaluate((el) => getComputedStyle(el).backgroundColor);
  const [r, g, b] = bg.match(/\d+/g).map(Number);
  expect((r + g + b) / 3).toBeLessThan(80);

  // Topo: cartão da carteira e baú diário (a Economia mora aqui agora).
  await expect(page.locator('.lj-wallet .wcard')).toHaveCount(1);
  await expect(page.locator('.lj-daily').getByRole('heading', { name: 'Baú diário' })).toBeVisible();
  await expect(page.locator('.lj-streak li.done')).toHaveCount(3);
  await expect(page.locator('.lj-claim-btn')).toBeEnabled();
  await expect(page.locator('.lj-missions')).toHaveAttribute('href', '/progresso?tab=missoes');
  await expect(page.locator('.lj-bal.coins')).toContainText('2.480');

  await expect(page.getByRole('heading', { name: 'Novidades' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Coleções' })).toBeVisible();
  // Raridade saiu da Loja.
  await expect(page.locator('.rarity-tag')).toHaveCount(0);
  await shot(page, 'inicio', info);

  // Categoria + filtro de disponibilidade.
  await page.locator('.lj-nav-item', { hasText: 'Efeitos de texto' }).click();
  await expect(page.locator('.lj-nav-item', { hasText: 'Efeitos de texto' })).toHaveAttribute('aria-current', 'page');
  await expect(page.getByRole('heading', { level: 1, name: 'Efeitos de texto' })).toBeVisible();
  await page.locator('.room-chip', { hasText: 'Adquiridos' }).click();
  await expect(page.locator('.lj-card')).toHaveCount(1);
  await expect(page.locator('.lj-card').first().locator('.lj-card-state')).toHaveText(/Em uso|Adquirido|Liberado/);
  await page.locator('.room-chip', { hasText: 'Tudo' }).click();
  await shot(page, 'efeitos', info);

  // Detalhe com prévia + modos de visualização.
  await page.locator('.lj-card', { hasText: 'Brasa' }).locator('.lj-card-art').click();
  const dialog = page.getByRole('dialog', { name: 'Brasa' });
  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole('tab', { name: 'Caixinha 3D' })).toHaveCount(0);
  await dialog.getByRole('tab', { name: 'Mini perfil' }).click();
  await expect(dialog.getByRole('tab', { name: 'Mini perfil' })).toHaveAttribute('aria-selected', 'true');
  await expect(dialog.locator('.shop-mock-mini')).toBeVisible();
  await shot(page, 'detalhe', info);

  // Confirmação mostra preço e saldo antes de cobrar.
  await dialog.locator('.room-detail-price.coins').getByRole('button', { name: 'Comprar' }).click();
  const confirm = page.getByRole('alertdialog', { name: 'Confirmar compra' });
  await expect(confirm).toBeVisible();
  await expect(confirm.locator('.room-receipt .total')).toContainText('450');
  await shot(page, 'confirmar', info);
  await confirm.getByRole('button', { name: 'Cancelar' }).click();
  await expect(confirm).toBeHidden();

  // Sem rolagem lateral.
  const overflow = await page.locator('.lj-scroll').evaluate((el) => el.scrollWidth - el.clientWidth);
  expect(overflow).toBeLessThanOrEqual(1);
  expect(errors).toEqual([]);
});

test('link antigo da Economia abre a Loja (e o de Missões vai pro Progresso)', async ({ page }) => {
  await page.goto('/economia');
  await expect(page).toHaveURL(/\/loja$/);
  await expect(page.locator('.lj-daily')).toBeVisible();
  await page.goto('/economia?aba=missoes');
  await expect(page).toHaveURL(/\/progresso\?tab=missoes/);
  await page.goto('/loja/criadores');
  await expect(page).toHaveURL(/\/loja$/);
});

test('busca encontra itens por nome e descrição', async ({ page }) => {
  await page.goto('/loja');
  await page.getByRole('textbox', { name: 'Buscar na loja' }).fill('neon');
  await expect(page.getByRole('heading', { name: /Resultados para/ })).toBeVisible();
  await page.getByRole('textbox', { name: 'Buscar na loja' }).fill('fogo');
  await expect(page.locator('.lj-card', { hasText: 'Brasa' })).toBeVisible();
});

test('painel: gerenciamento de apoio pede motivo e confirma antes de remover', async ({ page }, info) => {
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('/admin?tab=apoio');
  await expect(page.locator('.sup-list button').first()).toBeVisible();
  await page.locator('.sup-list button', { hasText: 'Lia' }).click();
  await page.getByRole('radio', { name: 'Membro' }).click();
  const btn = page.locator('.sup-editor .shop-btn.danger');
  await btn.click();
  await expect(page.locator('.sup-editor .shop-notice.bad')).toContainText('motivo');
  await page.getByPlaceholder(/assinatura encerrada/).fill('Assinatura encerrada');
  await btn.click();
  await expect(page.getByRole('alert')).toContainText('Remover todo o apoio');
  await shot(page, 'painel-apoio', info);
  await page.getByRole('button', { name: 'Confirmar remoção' }).click();
  await expect(page.getByRole('status')).toContainText('agora é Membro');
  expect(errors).toEqual([]);
});

test('loja de conveniência: põe na cestinha pelo detalhe e paga passando o cartão', async ({ page }) => {
  await page.addInitScript(() => { try { localStorage.removeItem('shopBasket:v1'); } catch { /* ok */ } });
  let paidWith = null;
  await page.route('**/api/decorations/checkout', async (r) => {
    paidWith = r.request().postDataJSON();
    await r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, bought: [{ kind: 'textfx', id: paidWith.items[0].id, name: 'Brasa', paid: 450, currency: 'coins' }], coins: 2030, gems: 12 }) });
  });
  await page.goto('/loja');
  await page.locator('.lj-nav-item', { hasText: 'Efeitos de texto' }).click();
  await page.locator('.lj-card', { hasText: 'Brasa' }).locator('.lj-card-art').click();
  await page.getByRole('dialog', { name: 'Brasa' }).getByRole('button', { name: /Pôr na cestinha/ }).click();
  await page.getByRole('dialog', { name: 'Brasa' }).getByRole('button', { name: 'Fechar' }).click();
  const fab = page.locator('.shop-basket-fab');
  await expect(fab.locator('.shop-basket-count')).toHaveText('1');
  await fab.click();
  await expect(page.getByRole('heading', { level: 1, name: 'Checkout' })).toBeVisible();
  await expect(page.locator('.shop-receipt-row')).toHaveCount(1);
  await expect(page.locator('.shop-receipt-total')).toContainText('450');
  await expect(page.locator('.shop-pos-screen')).toContainText('PASSE O CARTÃO');
  // aproxima o cartão da maquininha (pelo teclado: Enter no cartão = aproximação)
  await page.locator('.pos-card').focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('.shop-pos-screen')).toContainText('APROVADO', { timeout: 10_000 });
  expect(paidWith.items).toHaveLength(1);
  expect(paidWith.items[0]).toMatchObject({ kind: 'textfx', currency: 'coins', expectedPrice: 450 });
  await expect(page.getByRole('heading', { level: 1, name: 'Meus itens' })).toBeVisible({ timeout: 5000 });
  await expect(page.locator('.shop-basket-count')).toHaveCount(0);
});

test('loja de conveniência: o card vai arrastado até a cestinha', async ({ page }, info) => {
  test.skip(info.project.name === 'celular', 'no celular é segurar e arrastar (toque); aqui testa o mouse');
  await page.addInitScript(() => { try { localStorage.removeItem('shopBasket:v1'); } catch { /* ok */ } });
  await page.goto('/loja');
  await page.locator('.lj-nav-item', { hasText: 'Efeitos de texto' }).click();
  const card = page.locator('.lj-main .lj-card', { hasText: 'Brasa' }); // o da vitrine (não o que voa)
  await card.scrollIntoViewIfNeeded();
  const from = await card.locator('.lj-card-art').boundingBox();
  const to = await page.locator('.shop-basket-fab').boundingBox();
  await page.mouse.move(from.x + from.width / 2, from.y + from.height / 2);
  await page.mouse.down();
  await page.mouse.move(from.x + from.width / 2 + 30, from.y + from.height / 2 + 10, { steps: 4 });
  // O card fica apagado na vitrine e a cópia "voando" segue o mouse.
  await expect(card).toHaveClass(/is-lifted/);
  await expect(page.locator('.shop-drag-layer .shop-drag-ghost')).toHaveCount(1);
  await page.mouse.move(to.x + to.width / 2, to.y + to.height / 2, { steps: 20 });
  await expect(page.locator('.shop-basket-fab')).toHaveClass(/is-over/);
  await page.mouse.up();
  await expect(page.locator('.shop-basket-fab .shop-basket-count')).toHaveText('1');
  await expect(page.locator('.shop-drag-layer')).toHaveCount(0);
  await expect(card).not.toHaveClass(/is-lifted/);
});

test('painel da staff → Cartões: preço, tirar da Loja e "Dar a alguém" (sem raridade)', async ({ page }, info) => {
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  let items = [
    { id: 'k1', kind: 'CARD', key: 'card:EMERALD', name: 'Cartão Esmeralda', data: { style: 'EMERALD' }, rarity: 'RARA', priceCoins: 1500, priceGems: 15, active: true, sortOrder: 1, stock: null, sold: 0, _count: { owners: 4 } },
    { id: 'k2', kind: 'CARD', key: 'card:RAINBOW', name: 'Cartão Preto e Arco-íris', data: { style: 'RAINBOW' }, rarity: 'ULTRA', priceCoins: null, priceGems: null, exclusiveTier: 'SUPER', active: true, sortOrder: 5, stock: null, sold: 0, _count: { owners: 1 } },
  ];
  const saved = [];
  await page.route('**/api/decorations/admin/items**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ items, styleKeys: [] }) }));
  await page.route('**/api/decorations/admin/items/*', async (r) => {
    if (r.request().method() !== 'PATCH' && r.request().method() !== 'PUT') return r.fallback();
    const id = r.request().url().split('/').pop();
    const body = r.request().postData() || '';
    saved.push({ id, body });
    items = items.map((i) => (i.id === id ? { ...i, priceCoins: /2000/.test(body) ? 2000 : i.priceCoins, active: /active[^a-z]*false/.test(body) ? false : i.active } : i));
    return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ item: items.find((i) => i.id === id) }) });
  });
  await page.route('**/api/decorations/admin/catalog', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ items: [{ id: 'k1', kind: 'card', name: 'Cartão Esmeralda', active: true, stock: null, sold: 0, data: { style: 'EMERALD' } }] }) }));
  await page.goto('/admin?tab=decoracoes');
  await page.getByRole('tab', { name: 'Cartões' }).click();
  const em = page.locator('.shop-card', { hasText: 'Cartão Esmeralda' });
  await expect(em.locator('.wcard--emerald')).toHaveCount(1);
  await expect(page.locator('.rarity-tag')).toHaveCount(0);
  await expect(page.locator('.shop-card', { hasText: 'Arco-íris' })).toContainText('Exclusivo de Super Assinante');
  // Preço direto no cartão (raridade saiu).
  await expect(em.locator('select option', { hasText: 'Automática (pelo preço)' })).toHaveCount(0);
  await em.getByRole('spinbutton').first().fill('2000');
  await em.getByRole('button', { name: 'Salvar' }).click();
  await expect.poll(() => saved.length).toBe(1);
  expect(saved[0].id).toBe('k1');
  expect(saved[0].body).toContain('2000');
  expect(saved[0].body).not.toContain('rarity');
  await shot(page, 'painel-cartoes', info);
  // "Dar a alguém" abre o Dar item com o cartão já escolhido.
  await em.getByRole('button', { name: /Dar a alguém/ }).click();
  await expect(page.getByRole('tab', { name: 'Dar item' })).toHaveAttribute('aria-selected', 'true');
  await expect(page.locator('.shopadm-grant-name').first()).toContainText('Cartão');
  expect(errors).toEqual([]);
});
