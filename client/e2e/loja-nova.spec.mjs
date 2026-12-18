import { test, expect } from '@playwright/test';
import { handler, imageHandler } from './mock-api.mjs';

// Loja (dez/2026, desenho do dono): logo que é botão, menu de categorias,
// ícone próprio do Cartão da carteira, cards lisos (prévia, selo, nome, tipo
// e preço), checkout com etapas e linhas animadas — e o menu de amigos novo.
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

test('Loja: logo volta pro início, o menu marca a categoria e o Cartão da carteira tem ícone de cartão', async ({ page }) => {
  await page.goto('/loja');
  await expect(page.locator('.lj-card').first()).toBeVisible({ timeout: 20_000 });
  await expect(page.locator('.lj-nav-item', { hasText: 'Início' })).toHaveAttribute('aria-current', 'page');

  const efeitos = page.locator('.lj-nav-item', { hasText: 'Efeitos de texto' });
  await efeitos.click();
  await expect(efeitos).toHaveAttribute('aria-current', 'page');
  await expect(efeitos).toHaveClass(/active/);

  // O ícone do Cartão da carteira é um cartão (retângulo com a tarja), não a moeda.
  const cartao = page.locator('.lj-nav-item', { hasText: 'Cartão da carteira' });
  const d = await cartao.locator('svg path').first().getAttribute('d');
  expect(d).toContain('M3 9.5h18');
  expect(await cartao.locator('svg circle').count()).toBe(0);

  // A logo é um botão de verdade: leva pro início da Loja.
  await page.getByRole('button', { name: /Loja — voltar ao início/ }).click();
  await expect(page.locator('.lj-nav-item', { hasText: 'Início' })).toHaveAttribute('aria-current', 'page');
  // Passe do clube e Loja dos criadores saíram.
  await expect(page.getByText('Passe do clube')).toHaveCount(0);
  await expect(page.getByText('Criadores', { exact: true })).toHaveCount(0);
});

test('Loja: cards lisos no desenho novo (prévia, selo, nome, tipo e preço), sem caixinha 3D', async ({ page }, testInfo) => {
  await page.goto('/loja');
  const shelf = page.locator('.lj-section', { has: page.getByRole('heading', { name: 'Novidades' }) });
  const cards = shelf.locator('.lj-card');
  await expect(cards.first()).toBeVisible({ timeout: 20_000 });
  expect(await cards.count()).toBeLessThanOrEqual(4);
  const first = cards.first();
  await expect(first.locator('.lj-card-art')).toBeVisible();
  await expect(first.locator('.lj-card-body strong')).not.toBeEmpty();
  await expect(first.locator('.lj-card-body small')).toHaveText(/Efeito de texto|Fonte do nome|Estilo de perfil/);
  await expect(page.locator('.room-pack, .room-hook, canvas.room-pack-3d')).toHaveCount(0);
  await expect(page.locator('.lj-flag.new').first()).toHaveText(/Novo/i);
  if (testInfo.project.name === 'pc') {
    // no PC a prateleira é uma fileira de cards da mesma altura (em tela média cabem 3: o 4º fica escondido)
    const boxes = await cards.evaluateAll((els) => els.filter((el) => el.offsetParent).map((el) => { const r = el.getBoundingClientRect(); return [Math.round(r.top), Math.round(r.height)]; }));
    expect(boxes.length).toBeGreaterThanOrEqual(3);
    expect(new Set(boxes.map((b) => b[0])).size).toBe(1);
    expect(new Set(boxes.map((b) => b[1])).size).toBe(1);
  } else {
    // no celular a prateleira rola de lado e o menu vira pílulas
    const rola = await shelf.locator('.lj-shelf').evaluate((el) => getComputedStyle(el).overflowX);
    expect(rola).toBe('auto');
    await expect(page.locator('.lj-nav-label').first()).toBeHidden();
  }
});

test('Checkout: etapas acompanham o que acontece e a linha some com animação ao tirar', async ({ page }) => {
  await page.addInitScript(() => { try { localStorage.removeItem('shopBasket:v1'); } catch { /* ok */ } });
  await page.goto('/loja');
  await page.locator('.lj-nav-item', { hasText: 'Efeitos de texto' }).click();
  for (const nome of ['Brasa', 'Aurora Boreal']) {
    await page.locator('.lj-main .lj-card', { hasText: nome }).locator('.lj-card-art').click();
    const dlg = page.getByRole('dialog', { name: nome });
    await dlg.getByRole('button', { name: /Pôr na cestinha/ }).click();
    await dlg.getByRole('button', { name: 'Fechar' }).click();
  }
  await page.locator('.shop-basket-fab').click();
  await expect(page.getByRole('heading', { level: 1, name: 'Checkout' })).toBeVisible();
  await expect(page.locator('.shop-receipt-row')).toHaveCount(2);
  // tudo certo na cesta: a etapa 1 fica concluída e a 2 (Pagamento) é a atual
  const etapa = (n) => page.locator('.shop-step').nth(n);
  await expect(etapa(0)).toHaveClass(/done/);
  await expect(etapa(1)).toHaveAttribute('aria-current', 'step');
  await expect(page.locator('.shop-receipt-total')).toContainText('750');

  // tirar um item: a linha encolhe (is-leaving) e depois sai; o total acompanha
  await page.getByRole('button', { name: /Tirar Aurora Boreal da cestinha/ }).click();
  await expect(page.locator('.shop-receipt-row')).toHaveCount(1);
  await expect(page.locator('.shop-receipt-total')).toContainText('450');

  // esvaziou: volta pra etapa 1 e oferece o caminho de volta pros itens
  await page.getByRole('button', { name: 'Esvaziar a cestinha' }).click();
  await expect(page.locator('.shop-receipt-row')).toHaveCount(0);
  await expect(etapa(0)).toHaveAttribute('aria-current', 'step');
  await page.getByRole('button', { name: /Ver os itens da Loja/ }).click();
  await expect(page.locator('.lj-nav-item', { hasText: 'Início' })).toHaveAttribute('aria-current', 'page');
});

test('Amigos: barra no jeito do Discord, abas trocam, linhas limpas e ações funcionando', async ({ page }, testInfo) => {
  await page.goto('/dms?tab=amigos');
  await expect(page.locator('.amg-bar')).toBeVisible({ timeout: 20_000 });
  await expect(page.locator('.amg-count')).toContainText('Online — 2');
  await expect(page.locator('.fx-card')).toHaveCount(2);
  // no PC as ações secundárias (remover, bloquear) só aparecem ao passar o mouse; a de mensagem fica sempre à vista
  const linha = page.locator('.fx-card').first();
  await expect(linha.getByRole('button', { name: 'Enviar mensagem' })).toBeVisible();
  if (testInfo.project.name === 'pc') {
    await page.mouse.move(5, 5);
    const remover = linha.getByRole('button', { name: 'Remover amigo' });
    await expect.poll(() => remover.evaluate((el) => getComputedStyle(el).opacity)).toBe('0');
    await linha.hover();
    await expect.poll(() => remover.evaluate((el) => getComputedStyle(el).opacity)).toBe('1');
  }
  // filtros
  await page.getByRole('tab', { name: /Todos/ }).click();
  await expect(page.locator('.fx-card')).toHaveCount(3);
  await page.getByRole('tab', { name: /Pendentes/ }).click();
  await expect(page.locator('.fx-card.is-incoming')).toHaveCount(1);
  // abas da página
  await page.getByRole('tab', { name: /Mensagens/ }).click();
  await expect(page.locator('.social-content-mensagens')).toBeVisible();
  await expect(page.getByRole('tab', { name: /Clubes/ })).toHaveCount(0);
  // Adicionar amigo (botão verde) abre a busca por nome.
  await page.locator('.amg-add').click();
  await expect(page.locator('.fx-addbox')).toBeVisible();
  // nada vaza pros lados
  const sobra = await page.evaluate(() => { const el = document.querySelector('.social'); return el.scrollWidth - el.clientWidth; });
  expect(sobra).toBeLessThanOrEqual(1);
});
