import { test, expect } from '@playwright/test';

// Página inicial: seção "Escolha o seu sistema" (public/DownloadPanel.jsx).
// Uma aba por sistema, a do visitante já escolhida, e o arquivo certo em cada uma.

const BASE = 'https://github.com/RiqueBitt/ProjectClub/releases/latest/download/';

test.beforeEach(async ({ page }) => {
  await page.route('**/api/**', (r) => r.fulfill({ status: 401, json: { error: 'sem sessão' } }));
  await page.route('**/socket.io/**', (r) => r.abort());
  await page.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
});

const panel = (page) => page.locator('#dl-painel');
const tab = (page, name) => page.getByRole('tab', { name: new RegExp(`^${name}`) });

test('download: a aba do sistema do visitante já vem escolhida', async ({ page }, info) => {
  await page.goto('/');
  await expect(panel(page)).toBeAttached({ timeout: 20_000 });
  await expect(page.getByRole('tab')).toHaveCount(4);
  // PC do teste: Windows 64 bits; celular do teste: Android.
  const mine = info.project.name === 'celular' ? 'Android' : 'Windows';
  await expect(tab(page, mine)).toHaveAttribute('aria-selected', 'true');
  await expect(tab(page, mine)).toContainText('seu sistema');
  await expect(panel(page).getByRole('heading', { level: 3 })).toHaveText(`Project Club para ${mine}`);
  await expect(panel(page).locator('.lc-dlp-go a')).toHaveAttribute('href', BASE + (mine === 'Android' ? 'ProjectClub.apk' : 'ProjectClub-Setup-Windows.exe'));
});

test('download: cada aba traz o arquivo certo e as outras versões à vista', async ({ page }) => {
  await page.goto('/');
  await expect(panel(page)).toBeAttached({ timeout: 20_000 });
  const main = panel(page).locator('.lc-dlp-go a');
  const alts = () => panel(page).locator('.lc-dlp-alt a').evaluateAll((as) => as.map((a) => a.getAttribute('href')));

  await tab(page, 'Windows').click();
  await expect(main).toHaveAttribute('href', `${BASE}ProjectClub-Setup-Windows.exe`);
  await expect(main).toHaveAttribute('download', '');
  expect(await alts()).toEqual([`${BASE}ProjectClub-Lite-Setup-Windows.exe`]);
  await expect(panel(page).locator('.lc-dlp-steps li')).toHaveCount(3);

  await tab(page, 'Linux').click();
  await expect(panel(page).getByRole('heading', { level: 3 })).toHaveText('Project Club para Linux');
  await expect(main).toHaveAttribute('href', `${BASE}ProjectClub-Linux.AppImage`);
  await expect(panel(page).locator('.lc-dlp-alt')).toHaveCount(0);

  await tab(page, 'Android').click();
  await expect(main).toHaveAttribute('href', `${BASE}ProjectClub.apk`);
  expect(await alts()).toEqual([`${BASE}ProjectClub-arm64.apk`, `${BASE}ProjectClub-arm32.apk`]);

  // Navegador: nada pra baixar, só entrar.
  await tab(page, 'Navegador').click();
  await expect(panel(page).getByRole('heading', { level: 3 })).toHaveText('Project Club no navegador');
  await expect(main).toHaveCount(0);
  await expect(panel(page).getByRole('button', { name: 'Entrar pelo navegador' })).toBeVisible();
  await expect(panel(page)).toHaveAttribute('aria-labelledby', 'dl-aba-browser');

  const overflow = await page.evaluate(() => { const lp = document.querySelector('.lp'); return lp.scrollWidth - lp.clientWidth; });
  expect(overflow).toBe(0);
});

test('download: setas trocam de aba e o aparelho acompanha o sistema', async ({ page }) => {
  await page.goto('/');
  await expect(panel(page)).toBeAttached({ timeout: 20_000 });
  await tab(page, 'Windows').click();
  await expect(panel(page).locator('.lc-dlp-view .lc-dev')).toHaveClass(/is-pc/);
  await page.keyboard.press('ArrowRight');
  await expect(tab(page, 'Linux')).toHaveAttribute('aria-selected', 'true');
  await expect(tab(page, 'Linux')).toBeFocused();
  await page.keyboard.press('ArrowRight');
  await expect(tab(page, 'Android')).toHaveAttribute('aria-selected', 'true');
  await expect(panel(page).locator('.lc-dlp-view .lc-dev')).toHaveClass(/is-phone/);
  await page.keyboard.press('End');
  await expect(tab(page, 'Navegador')).toHaveAttribute('aria-selected', 'true');
  await expect(panel(page).locator('.lc-dlp-view .lc-dev')).toHaveClass(/is-note/);
  // Só a aba escolhida entra na ordem do Tab.
  expect(await page.getByRole('tab').evaluateAll((ts) => ts.map((t) => t.tabIndex))).toEqual([-1, -1, -1, 0]);
});

test('download: baixar avisa o que fazer depois', async ({ page }) => {
  // O arquivo de verdade não é baixado no teste.
  await page.route('**/releases/latest/download/**', (r) => r.fulfill({ status: 200, contentType: 'application/octet-stream', body: 'x' }));
  await page.goto('/');
  await expect(panel(page)).toBeAttached({ timeout: 20_000 });
  await tab(page, 'Linux').click();
  await panel(page).locator('.lc-dlp-go a').click();
  await expect(page.locator('.lc-toast')).toContainText('Download começando: Linux');
});
