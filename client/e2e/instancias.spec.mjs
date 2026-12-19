import { test, expect } from '@playwright/test';
import { handler, imageHandler } from './mock-api.mjs';

// Instâncias: seletor ao lado de "Comunidade" no topo troca as categorias e
// canais; o Painel da Equipe → Gerenciamento de instâncias libera pessoas.
const INSTANCES = [
  { id: 'publica', name: 'Pública', icon: '🌎', isPublic: true },
  { id: 'amigos', name: 'Amigos', icon: '🤝', isPublic: false },
  { id: 'empresarial', name: 'Empresarial', icon: '💼', isPublic: false },
];

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => { try { localStorage.setItem('theme', 'dark'); sessionStorage.setItem('inicio-redirect-done', '1'); } catch { /* */ } });
  await page.route('**/api/**', handler);
  await page.route('**/socket.io/**', (r) => r.abort());
  await page.route('**/mock-img/**', imageHandler);
  await page.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
});

test('troca de instância pela barra de servidores (PC) ou pelo seletor (celular) e mostra só os canais dela', async ({ page }, testInfo) => {
  const pc = testInfo.project.name === 'pc';
  let current = 'publica';
  const puts = [];
  // Sem pacote de abertura: o app busca /community direto (rota abaixo).
  await page.route('**/api/bootstrap**', (r) => r.fulfill({ status: 404, contentType: 'application/json', body: '{}' }));
  await page.route('**/api/community', async (route) => {
    // Resposta do mock geral, com as instâncias por cima.
    let raw;
    await handler({ request: () => route.request(), fulfill: (o) => { raw = o.body; } });
    const body = JSON.parse(raw);
    const amigos = current === 'amigos';
    return route.fulfill({
      status: 200, contentType: 'application/json',
      body: JSON.stringify({
        ...body,
        categories: amigos
          ? [{ id: 'cat-amg', name: 'Só os amigos', position: 0, instanceId: 'amigos', channels: [{ id: 'ch-amg', name: 'papo-dos-amigos', type: 'TEXT', categoryId: 'cat-amg', instanceId: 'amigos', position: 0 }] }]
          : body.categories,
        community: { ...body.community, instance: current, instances: INSTANCES },
      }),
    });
  });
  await page.route('**/api/community/instance', async (route) => {
    const { instanceId } = route.request().postDataJSON();
    puts.push(instanceId);
    current = instanceId;
    return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ instance: instanceId }) });
  });

  await page.goto('/');
  if (pc) {
    // Barra de servidores (dez/2026): cada instância é um botão à esquerda.
    const servers = page.locator('.server-rail-btn');
    await expect(servers).toHaveCount(3, { timeout: 20_000 });
    await expect(page.locator('.server-rail-btn.is-current')).toHaveAttribute('data-tip', 'Pública');
    await page.locator('.server-rail-btn[data-tip="Amigos"]').click();
    await expect(page.locator('.server-rail-btn.is-current')).toHaveAttribute('data-tip', 'Amigos');
    expect(puts).toEqual(['amigos']);
    await expect(page.getByText('papo-dos-amigos').first()).toBeVisible();
    return;
  }
  const btn = page.locator('.instance-switcher-btn');
  await expect(btn).toBeVisible({ timeout: 20_000 });
  await expect(btn).toContainText('Pública');
  await btn.click();
  const menu = page.getByRole('listbox', { name: 'Escolher instância' });
  await expect(menu.getByRole('option')).toHaveCount(3);
  await menu.getByRole('option', { name: /Amigos/ }).click();

  await expect(btn).toContainText('Amigos');
  expect(puts).toEqual(['amigos']);
  await expect(page.getByText('papo-dos-amigos').first()).toBeVisible();
  await expect(btn).toHaveClass(/is-private/);
});

// Simula as instâncias (e o "mensagem nova" delas) por cima da API de mentira.
async function mockInstances(page, { failSwitch = false, unread = { amigos: true } } = {}) {
  const state = { current: 'publica', puts: [], unreadCalls: 0, read: new Set() };
  await page.route('**/api/bootstrap**', (r) => r.fulfill({ status: 404, contentType: 'application/json', body: '{}' }));
  await page.route('**/api/community', async (route) => {
    let raw;
    await handler({ request: () => route.request(), fulfill: (o) => { raw = o.body; } });
    const body = JSON.parse(raw);
    const amigos = state.current === 'amigos';
    return route.fulfill({
      status: 200, contentType: 'application/json',
      body: JSON.stringify({
        ...body,
        categories: amigos
          ? [{ id: 'cat-amg', name: 'Só os amigos', position: 0, instanceId: 'amigos', channels: [{ id: 'ch-amg', name: 'papo-dos-amigos', type: 'TEXT', categoryId: 'cat-amg', instanceId: 'amigos', position: 0 }] }]
          : body.categories,
        community: { ...body.community, instance: state.current, instances: INSTANCES },
      }),
    });
  });
  await page.route('**/api/community/instances/unread', (r) => {
    state.unreadCalls += 1;
    // Quem já foi aberto (e lido) some da lista, como no servidor.
    const now = { ...unread }; delete now[state.current]; state.read.forEach((id) => delete now[id]);
    return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ unread: now }) });
  });
  await page.route('**/api/community/instance', async (route) => {
    const { instanceId } = route.request().postDataJSON();
    state.puts.push(instanceId);
    if (failSwitch) return route.fulfill({ status: 403, contentType: 'application/json', body: JSON.stringify({ error: 'Você não tem acesso a essa instância.' }) });
    await new Promise((ok) => setTimeout(ok, 250));
    state.current = instanceId;
    state.read.add(instanceId);
    return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ instance: instanceId }) });
  });
  return state;
}

test('PC: duplo clique em um servidor manda um pedido só e a barra segue o estado', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'pc', 'barra de servidores só no PC');
  const st = await mockInstances(page);
  await page.goto('/');
  const amigos = page.locator('.server-rail-btn[data-instance="amigos"]');
  await expect(amigos).toBeVisible({ timeout: 20_000 });
  await amigos.dblclick();
  await expect(page.locator('.server-rail-btn.is-current')).toHaveAttribute('data-instance', 'amigos');
  expect(st.puts).toEqual(['amigos']);
  // O servidor aberto não fica com o "ativo" quadrado atrás do rosto redondo.
  await expect(page.locator('.server-rail-btn.is-active')).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
  await expect(page.locator('.server-rail-btn.is-active .server-rail-face')).toHaveCSS('width', '44px');
});

test('PC: instância que dá erro mostra aviso e continua na que estava', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'pc', 'barra de servidores só no PC');
  await mockInstances(page, { failSwitch: true });
  await page.goto('/');
  await page.locator('.server-rail-btn[data-instance="empresarial"]').click({ timeout: 20_000 });
  await expect(page.locator('.notice-toast-stack')).toContainText('Você não tem acesso a essa instância.');
  await expect(page.locator('.server-rail-btn.is-current')).toHaveAttribute('data-instance', 'publica');
  await expect(page.locator('.server-rail-btn.is-busy')).toHaveCount(0);
});

test('PC: bolinha de mensagem nova some ao abrir a instância e não volta ao sair dela', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'pc', 'barra de servidores só no PC');
  await mockInstances(page);
  await page.goto('/');
  const dot = (id) => page.locator(`.server-rail-btn[data-instance="${id}"] .club-rail-dot`);
  await expect(dot('amigos')).toBeVisible({ timeout: 20_000 });
  await page.locator('.server-rail-btn[data-instance="amigos"]').click();
  await expect(page.locator('.server-rail-btn.is-current')).toHaveAttribute('data-instance', 'amigos');
  await expect(dot('amigos')).toHaveCount(0);
  // Volta pra Pública: Amigos foi lido, então a bolinha não pode reaparecer.
  await page.locator('.server-rail-btn[data-instance="publica"]').click();
  await expect(page.locator('.server-rail-btn.is-current')).toHaveAttribute('data-instance', 'publica');
  await page.waitForTimeout(600);
  await expect(dot('amigos')).toHaveCount(0);
});

test('celular: a gaveta tem a barra de servidores, troca de instância e continua aberta', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'celular', 'gaveta só no celular');
  const st = await mockInstances(page);
  await page.goto('/');
  await expect(page.locator('.top-search-bar')).toBeVisible({ timeout: 20_000 });
  await page.getByRole('button', { name: 'Abrir canais e categorias' }).click();
  const rail = page.locator('.club-rail.has-servers');
  await expect(rail).toBeVisible();
  // Só os servidores aparecem na gaveta (o resto continua nos atalhos da lista).
  await expect(rail.locator('.server-rail-btn')).toHaveCount(3);
  await expect(rail.locator('.club-rail-group:visible')).toHaveCount(1);
  await expect(page.locator('.sidebar-header-instance')).toHaveText('Pública');
  await rail.locator('.server-rail-btn[data-instance="amigos"]').click();
  await expect(rail.locator('.server-rail-btn.is-current')).toHaveAttribute('data-instance', 'amigos');
  expect(st.puts).toEqual(['amigos']);
  await expect(page.locator('.sidebar-header-instance')).toHaveText('Amigos');
  await expect(page.getByText('papo-dos-amigos').first()).toBeVisible();
  // A gaveta não fechou sozinha e o ☰ continua dizendo "fechar".
  await expect(page.getByRole('button', { name: 'Fechar menu' })).toBeVisible();
  await expect(rail).toBeInViewport();
});

test('celular: com uma instância só, a gaveta não ganha barra de servidores', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'celular', 'gaveta só no celular');
  await page.goto('/');
  await expect(page.locator('.top-search-bar')).toBeVisible({ timeout: 20_000 });
  await page.getByRole('button', { name: 'Abrir canais e categorias' }).click();
  await expect(page.locator('.sidebar-header-instance')).toHaveCount(0);
  await expect(page.locator('.club-rail')).toBeHidden();
});

test('painel: gerenciamento de instâncias lista Amigos e Empresarial e libera alguém', async ({ page }) => {
  const added = [];
  let members = [];
  await page.route('**/api/admin/instances**', async (route) => {
    const req = route.request();
    const url = new URL(req.url());
    if (req.method() === 'POST' && url.pathname.endsWith('/members')) {
      const { userId } = req.postDataJSON();
      added.push(userId);
      members = [{ user: { id: userId, username: 'amigo', displayName: 'Amigo' }, addedAt: new Date().toISOString() }];
      return route.fulfill({ status: 201, contentType: 'application/json', body: JSON.stringify({ member: members[0] }) });
    }
    return route.fulfill({
      status: 200, contentType: 'application/json',
      body: JSON.stringify({
        public: { id: 'publica', name: 'Pública', icon: '🌎', isPublic: true, categories: 4, channels: 12 },
        instances: [
          { id: 'amigos', name: 'Amigos', icon: '🤝', position: 1, categories: 0, channels: 0, members },
          { id: 'empresarial', name: 'Empresarial', icon: '💼', position: 2, categories: 0, channels: 0, members: [] },
        ],
      }),
    });
  });

  await page.goto('/admin?tab=instancias');
  await expect(page.getByRole('heading', { name: 'Gerenciamento de instâncias' })).toBeVisible({ timeout: 20_000 });
  await expect(page.locator('.inst-card', { hasText: 'Amigos' })).toBeVisible();
  await expect(page.locator('.inst-card', { hasText: 'Empresarial' })).toBeVisible();
  await expect(page.locator('.inst-card.active')).toContainText('Amigos');

  // Escolhe alguém no seletor de pessoas e libera.
  const firstOption = page.locator('.inst-add-picker').getByRole('option').first();
  await expect(firstOption).toBeVisible({ timeout: 15_000 });
  await firstOption.click();
  await page.getByRole('button', { name: 'Liberar acesso' }).click();
  await expect.poll(() => added.length).toBe(1);
  await expect(page.locator('.inst-members li')).toHaveCount(1);
});

test('lista de membros: fecha pelo X do cabeçalho e reabre pela setinha', async ({ page }) => {
  await page.goto('/');
  const list = page.getByRole('complementary', { name: 'Membros' });
  await expect(list).toBeVisible({ timeout: 20_000 });
  await expect(list.locator('.members-list-title')).toContainText('Membros');
  await list.getByRole('button', { name: 'Fechar lista de membros' }).click();
  await expect(list).toBeHidden();
  await page.getByRole('button', { name: 'Mostrar painel lateral' }).click();
  await expect(page.getByRole('complementary', { name: 'Membros' })).toBeVisible();
});

test('barra do topo: só a barra de busca, sem lupa solta e sem "Ctrl K"', async ({ page }, testInfo) => {
  await page.goto('/');
  const bar = page.locator('.top-search-bar');
  await expect(bar).toBeVisible({ timeout: 20_000 });
  await expect(bar.locator('.top-search-bar-kbd')).toHaveCount(0);
  if (testInfo.project.name === 'pc') {
    await expect(bar.locator('.top-search-bar-form')).toBeVisible();
    await expect(bar.locator('.top-search-mobile-btn')).toBeHidden();
  } else {
    // No celular a barra não cabe: a lupa continua sendo o jeito de buscar.
    await expect(bar.locator('.top-search-mobile-btn')).toBeVisible();
  }
});

test('Game Hub sem o BLACKOUT; BLACKOUT com aba própria (barra no PC, destaque no celular) abre o compêndio', async ({ page }, testInfo) => {
  const pc = testInfo.project.name === 'pc';
  let sessions = 0;
  await page.route('**/api/blackout/session', (r) => { sessions += 1; return r.fulfill({ status: 200, contentType: 'application/json', body: '{"ok":true,"url":"/blackout/"}' }); });
  await page.route(/\/blackout\/$/, (r) => r.fulfill({ status: 200, contentType: 'text/html', body: '<!DOCTYPE html><title>BLACKOUT</title><h1 id="bo">Compêndio BLACKOUT</h1>' }));

  await page.goto('/');
  // BLACKOUT e Mod Manager não são mais itens soltos: ficam dentro de Jogos.
  await expect(page.locator('.featured-blackout')).toHaveCount(0);
  await expect(page.locator('.featured-mods')).toHaveCount(0);
  // No PC o Game Hub mora na barra de servidores (dez/2026); no celular, nos destaques da gaveta.
  if (!pc) await expect(page.locator('.featured-channels')).toBeVisible({ timeout: 20_000 });
  const jogos = pc ? page.locator('.club-rail-btn[data-sec="jogos"]') : page.locator('.featured-jogos');
  await expect(jogos).toBeVisible({ timeout: 20_000 });
  // No celular o item fica numa gaveta que anima e nunca "para": clique direto.
  await jogos.dispatchEvent('click');
  await expect(page).toHaveURL(/\/jogos$/);
  await expect(page.locator('.gh-bar')).toBeVisible();
  await expect(page.locator('.gh-tab', { hasText: 'Mods' })).toBeVisible();
  await expect(page.locator('.jh-hero')).toBeVisible();
  // O BLACKOUT saiu do Game Hub (dez/2026): tem aba própria.
  await expect(page.locator('.jh-tool.t-blackout, .jh-bo')).toHaveCount(0);
  if (pc) {
    await page.locator('.club-rail-btn[data-sec="blackout"]').click();
  } else {
    await page.goto('/');
    const item = page.locator('.featured-blackout');
    await expect(item).toBeAttached({ timeout: 20_000 });
    await item.dispatchEvent('click');
  }
  await expect(page).toHaveURL(/\/rpg-blackout$/);
  await expect(page.locator('.jh-bo-title')).toHaveText('BLACKOUT');
  await page.locator('.jh-bo-btn', { hasText: 'Ver o compêndio' }).click();
  await expect(page).toHaveURL(/\/compendio-blackout$/);
  await expect.poll(() => sessions).toBe(1);
  await expect(page.frameLocator('iframe.blackout-frame').locator('#bo')).toHaveText('Compêndio BLACKOUT');
});

test('PC: ícones das instâncias ficam alinhados com os da barra e a Central rola com a roda do mouse', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'pc', 'barra de servidores só no PC');
  await mockInstances(page);
  await page.goto('/');
  await expect(page.locator('.server-rail-btn')).toHaveCount(3, { timeout: 20_000 });
  // Antes o botão herdava o padding do navegador e o rosto de 44px saía ~3,5px pra direita.
  const centros = await page.evaluate(() => {
    const cx = (el) => { const r = el.getBoundingClientRect(); return r.x + r.width / 2; };
    return { rosto: cx(document.querySelector('.server-rail-face')), icone: cx(document.querySelector('.club-rail .rail-sec')) };
  });
  expect(Math.abs(centros.rosto - centros.icone)).toBeLessThan(1);

  // Central: a moldura (.hub-frame) precisa limitar a altura, senão o .home nunca rola.
  await page.locator('.club-rail .rail-sec').first().click();
  await expect(page).toHaveURL(/\/inicio/);
  const home = page.locator('.home');
  await expect(home).toBeVisible();
  await page.mouse.move(800, 450);
  await page.mouse.wheel(0, 700);
  await expect.poll(() => home.evaluate((el) => el.scrollTop)).toBeGreaterThan(0);
});
