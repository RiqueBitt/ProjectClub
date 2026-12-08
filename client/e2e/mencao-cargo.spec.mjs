import { test, expect } from '@playwright/test';
import { handler, imageHandler } from './mock-api.mjs';

// 1) Menção a uma pessoa (@Nome) numa mensagem: clicar no selo abre o
//    miniperfil dela (utils/richTextRender.jsx).
// 2) Lista de membros: o título do grupo de um cargo traz o ícone do cargo
//    antes do nome ("👑 RiqueBitt — 1") e, se o cargo pedir (coloredHeader),
//    o nome sai na cor do cargo (MembersList.jsx). O ícone do cargo não
//    aparece mais do lado do nome de cada pessoa.

const now = Date.now();
// Deixa os cargos do servidor de mentira com ícone; só o primeiro pede cor.
const withRoleExtras = (v) => {
  if (Array.isArray(v)) return v.map(withRoleExtras);
  if (!v || typeof v !== 'object') return v;
  const o = Object.fromEntries(Object.entries(v).map(([k, x]) => [k, withRoleExtras(x)]));
  if (o.id === 'r1' && 'hoist' in o) return { ...o, icon: '👑', coloredHeader: true };
  if (o.id === 'r2' && 'hoist' in o) return { ...o, icon: '🤖', coloredHeader: false };
  return o;
};

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    try { localStorage.setItem('theme', 'dark'); localStorage.setItem('layoutStyle', 'normal2'); sessionStorage.setItem('inicio-redirect-done', '1'); } catch { /* */ }
  });
  await page.route('**/socket.io/**', (r) => r.abort());
  await page.route('**/mock-img/**', imageHandler);
  await page.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  await page.route('**/api/**', async (route) => {
    const url = new URL(route.request().url());
    if (url.pathname === '/api/messages' && url.searchParams.get('channelId') === 'ch2') {
      const author = { id: '1', username: 'riquebitt', displayName: 'RiqueBitt', avatarUrl: null, status: 'ONLINE' };
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ messages: [
        { id: 'mm1', authorId: '1', author, content: 'entra na call @Lia e avisa @everyone', createdAt: new Date(now - 60000).toISOString(), channelId: 'ch2', reactions: [], attachments: [] },
      ] }) });
    }
    return handler({
      request: () => route.request(),
      fulfill: (o) => { try { return route.fulfill({ ...o, body: JSON.stringify(withRoleExtras(JSON.parse(o.body))) }); } catch { return route.fulfill(o); } },
      continue: (...a) => route.continue(...a), abort: (...a) => route.abort(...a), fetch: (...a) => route.fetch(...a),
    });
  });
});

test('menção a uma pessoa: clicar no selo abre o miniperfil dela', async ({ page }) => {
  await page.goto('/channels/ch2');
  const chip = page.locator('.message-content button.mention-chip-user');
  await expect(chip).toBeVisible({ timeout: 20_000 });
  await expect(chip).toHaveText('@Lia');
  await expect(chip).toHaveAttribute('data-profile-id', '5');
  // @everyone não é de ninguém: continua só o selo, sem clique.
  await expect(page.locator('.message-content span.mention-chip', { hasText: '@everyone' })).toBeVisible();
  await expect(page.locator('.message-content button.mention-chip', { hasText: '@everyone' })).toHaveCount(0);

  await chip.click();
  const card = page.locator('.mini-profile-card');
  await expect(card).toBeVisible();
  await expect(card).toContainText('Lia');
  // Clicar de novo no mesmo selo fecha (igual à foto de quem mandou).
  await chip.click();
  await expect(card).toBeHidden();
  // Teclado: o selo é um botão.
  await chip.focus();
  await page.keyboard.press('Enter');
  await expect(card).toBeVisible();
});

test('lista de membros: ícone do cargo antes do nome e cor só no cargo que pediu', async ({ page }, info) => {
  test.skip(info.project.name !== 'pc', 'no celular a lista é uma gaveta');
  await page.goto('/channels/ch2');
  const list = page.getByRole('complementary', { name: 'Membros' });
  await expect(list).toBeVisible({ timeout: 20_000 });
  const labels = list.locator('.member-group-label.has-role');
  await expect(labels).toHaveCount(2);
  // "{ícone} Nome — quantidade"
  await expect(labels.nth(0)).toHaveText(/^👑\s*RiqueBitt — 1$/);
  await expect(labels.nth(1)).toHaveText(/^🤖\s*Bots — 3$/);
  const colors = await labels.evaluateAll((els) => els.map((el) => ({ name: getComputedStyle(el.querySelector('.member-group-role')).color, label: getComputedStyle(el).color })));
  // O cargo que pediu sai na cor dele (#ff9b3d); o outro fica no cinza do título.
  expect(colors[0].name).toBe('rgb(255, 155, 61)');
  expect(colors[1].name).toBe(colors[1].label);
  expect(colors[0].name).not.toBe(colors[0].label);
  // Grupos sem cargo (Disponível/Offline) continuam como eram.
  await expect(list.locator('.member-group-label:not(.has-role)').first()).toBeVisible();
  // O ícone fica só no título do cargo: do lado do nome de cada pessoa não tem mais.
  await expect(list.locator('.member-row').first()).toBeVisible();
  await expect(list.locator('.member-row .role-icon-emoji, .member-row .role-icon-inline')).toHaveCount(0);
  await expect(list.locator('.member-row-name').first()).not.toContainText('👑');
});

// Ícones de cargo em traço (client/public/role-icons): um por cargo da comunidade.
test('ícones de cargo prontos: os arquivos existem e são SVG', async ({ page }) => {
  for (const name of ['fundador', 'ia', 'super-assinante', 'assinante', 'apoiador', 'amigos', 'jogatina', 'rpg', 'rockeiro', 'clipes', 'madrugada', 'aniversariante']) {
    const res = await page.request.get(`/role-icons/${name}.svg`);
    expect(res.status(), name).toBe(200);
    const body = await res.text();
    expect(body, name).toContain('<svg');
    expect(body, name).toContain('viewBox="0 0 24 24"');
    expect(body, name).not.toMatch(/<script|href=/i);
  }
});
