import { test, expect } from '@playwright/test';

// Página escondida /2000 (pages/Retro2000Page.jsx): a página de download e o
// Blog no jeito de um portal dos anos 2000. Conteúdo de verdade: os mesmos
// arquivos de download, os artigos do Blog e os números do clube.

const FILES = 'https://github.com/RiqueBitt/ProjectClub/releases/latest/download/';

test.beforeEach(async ({ page }) => {
  await page.route('**/api/**', (r) => r.fulfill({ status: 401, json: { error: 'sem sessão' } }));
  await page.route('**/api/platform/pulse', (r) => r.fulfill({ status: 200, json: { members: 41, online: 3, messagesToday: 57 } }));
  await page.route('**/socket.io/**', (r) => r.abort());
  await page.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
});

const robots = (page) => page.locator('head meta[name="robots"][content*="noindex"]');

test('2000: abre pelo endereço, pede pra não ser indexada e traz os downloads de verdade', async ({ page }, info) => {
  await page.goto('/2000');
  await expect(page.locator('.y2k-word')).toHaveText('Project Club', { timeout: 20_000 });
  await expect(page).toHaveTitle(/Project Club 2000/);
  await expect(robots(page)).toHaveCount(1);
  // Jeito da época: fundo branco, Arial pequena e link azul sublinhado.
  const look = await page.locator('.y2k').evaluate((el) => {
    const a = el.querySelector('.y2k-list a');
    return { bg: getComputedStyle(el).backgroundColor, font: getComputedStyle(el).fontFamily, link: getComputedStyle(a).color, deco: getComputedStyle(a).textDecorationLine };
  });
  expect(look.bg).toBe('rgb(255, 255, 255)');
  expect(look.font).toMatch(/^Arial/);
  expect(look.link).toBe('rgb(0, 0, 204)');
  expect(look.deco).toBe('underline');

  // Todos os arquivos, com os mesmos endereços da página de hoje.
  const table = page.locator('#baixar table');
  for (const file of ['ProjectClub-Setup-Windows.exe', 'ProjectClub-Lite-Setup-Windows.exe', 'ProjectClub-Linux.AppImage', 'ProjectClub.apk', 'ProjectClub-arm64.apk', 'ProjectClub-arm32.apk']) {
    await expect(table.locator(`a[href="${FILES}${file}"]`)).toHaveCount(1);
  }
  // O botão grande é o do sistema de quem visita (PC do teste: Windows; celular: Android).
  const mine = info.project.name === 'celular' ? 'ProjectClub.apk' : 'ProjectClub-Setup-Windows.exe';
  await expect(page.locator('#baixar a.y2k-btn.is-big')).toHaveAttribute('href', FILES + mine);
  await expect(table.locator('tr.is-rec')).toHaveCount(1);
  await expect(table.locator('tr.is-rec')).toContainText('Indicado pra você');

  // Números do clube (só totais) e as seções da página de hoje.
  await expect(page.locator('.y2k-odo')).toHaveAttribute('aria-label', '41');
  await expect(page.getByText('3 pessoas online')).toBeVisible();
  await expect(page.locator('#apps li')).toHaveCount(3);
  await expect(page.locator('#clube tbody tr')).toHaveCount(5);
  await expect(page.locator('#perguntas dt')).toHaveCount(3);
});

test('2000: sem os números do clube a página abre igual, só sem as caixas deles', async ({ page }) => {
  await page.route('**/api/platform/pulse', (r) => r.fulfill({ status: 503, body: 'fora' }));
  await page.goto('/2000');
  await expect(page.locator('#baixar')).toBeVisible({ timeout: 20_000 });
  await expect(page.locator('.y2k-odo')).toHaveCount(0);
});

test('2000: Blog no mesmo jeito, com busca, assunto e artigo', async ({ page }) => {
  await page.goto('/2000/blog');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(/Blog do Project Club/, { timeout: 20_000 });
  const posts = page.locator('.y2k-posts > li');
  expect(await posts.count()).toBeGreaterThan(10);

  // Busca: só os artigos que falam do assunto.
  await page.locator('#y2k-q').fill('voz');
  await page.getByRole('button', { name: 'Buscar' }).click();
  await expect(page).toHaveURL(/\/2000\/blog\?q=voz/);
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Resultados da busca por "voz"');
  await expect(posts.filter({ hasText: 'Voz e chamadas' })).toHaveCount(1);
  expect(await posts.count()).toBeLessThan(10);

  // Assunto.
  await page.goto('/2000/blog?cat=seguranca');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(/Segurança e privacidade/);
  await expect(posts.filter({ hasText: 'Política de privacidade' })).toHaveCount(1);

  // Artigo: o texto de verdade, em Times, e os links do Blog continuam em 2000.
  await page.goto('/2000/blog/mesa-de-rpg-na-call');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Mesa de RPG na call: como jogar');
  expect(await page.locator('.y2k-article').evaluate((el) => getComputedStyle(el).fontFamily)).toMatch(/Times/);
  await expect(robots(page)).toHaveCount(1);
  await page.locator('.y2k-article a[href^="/blog/"]').first().click();
  await expect(page).toHaveURL(/\/2000\/blog\/[a-z0-9-]+/);
  await expect(page.locator('.y2k-article')).toBeVisible();
});

test('2000: endereço que não existe mostra o erro da própria página', async ({ page }) => {
  await page.goto('/2000/nao-existe');
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Erro 404', { timeout: 20_000 });
  await page.goto('/2000/blog/artigo-que-nao-existe');
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Erro 404');
});

test('2000: é escondida (o site de hoje não aponta pra ela) e sair dela desfaz o "não indexar"', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('#download')).toBeAttached({ timeout: 20_000 });
  await expect(page.locator('a[href*="/2000"]')).toHaveCount(0);
  await expect(robots(page)).toHaveCount(0);
  await page.goto('/blog');
  await expect(page.locator('.bl-title')).toBeVisible({ timeout: 20_000 });
  await expect(page.locator('a[href*="/2000"]')).toHaveCount(0);

  await page.goto('/2000');
  await expect(robots(page)).toHaveCount(1, { timeout: 20_000 });
  await page.locator('.y2k-foot a', { hasText: 'Versão de 2026' }).first().click();
  await expect(page.locator('#download')).toBeAttached({ timeout: 20_000 });
  await expect(robots(page)).toHaveCount(0);
  await expect(page).not.toHaveTitle(/2000/);
});
