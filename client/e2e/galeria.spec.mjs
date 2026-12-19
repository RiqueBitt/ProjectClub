import { test, expect } from '@playwright/test';
import { handler, imageHandler } from './mock-api.mjs';

// Canal do tipo Galeria (components/GalleryChannelView.jsx): abre sem travar,
// publica um álbum com 2 fotos, curte, abre, vê em tela cheia e comenta. O
// canal "mídias" (ch4) do servidor de mentira vira uma galeria neste teste.

const now = Date.now();
const author = { id: '1', username: 'riquebitt', displayName: 'RiqueBitt', avatarUrl: null };
const pic = (color, w = 300, h = 400) => `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><rect width="100%" height="100%" fill="${color}"/></svg>`)}`;
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64');
const asGallery = (v) => {
  if (Array.isArray(v)) return v.map(asGallery);
  if (!v || typeof v !== 'object') return v;
  const o = Object.fromEntries(Object.entries(v).map(([k, x]) => [k, asGallery(x)]));
  return o.id === 'ch4' && 'type' in o ? { ...o, type: 'GALLERY' } : o;
};

test.beforeEach(async ({ page }) => {
  const albums = [
    { id: 'ga1', channelId: 'ch4', authorId: '1', author, title: 'Pôr do sol', description: 'Tirei ontem', coverUrl: pic('#f39c12'), photoCount: 1, likes: 1, commentCount: 0, liked: false, createdAt: new Date(now - 3600000).toISOString() },
  ];
  const photos = { ga1: [{ id: 'p1', albumId: 'ga1', url: pic('#f39c12'), caption: 'Na praia', position: 0 }] };
  const comments = { ga1: [] };
  let up = 0;

  await page.addInitScript(() => {
    try { localStorage.setItem('theme', 'dark'); localStorage.setItem('layoutStyle', 'normal2'); sessionStorage.setItem('inicio-redirect-done', '1'); } catch { /* */ }
  });
  await page.route('**/socket.io/**', (r) => r.abort());
  await page.route('**/mock-img/**', imageHandler);
  await page.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  await page.route('**/api/**', async (route) => {
    const req = route.request();
    const p = new URL(req.url()).pathname.replace(/^\/api/, '');
    const json = (body, status = 200) => route.fulfill({ status, contentType: 'application/json', body: JSON.stringify(body) });
    if (p === '/posts/upload-image') { up += 1; return json({ url: pic(up === 1 ? '#3498db' : '#2ecc71') }); }
    if (p === '/channel-gallery/channels/ch4/albums' && req.method() === 'GET') return json({ albums });
    if (p === '/channel-gallery/channels/ch4/albums' && req.method() === 'POST') {
      const b = req.postDataJSON();
      const id = `ga${albums.length + 1}`;
      const album = { id, channelId: 'ch4', authorId: '1', author, title: b.title || null, description: b.description || null, coverUrl: b.photos[0].url, photoCount: b.photos.length, likes: 0, commentCount: 0, liked: false, createdAt: new Date().toISOString() };
      albums.unshift(album);
      photos[id] = b.photos.map((x, i) => ({ id: `${id}-${i}`, albumId: id, url: x.url, caption: x.caption || null, position: i }));
      comments[id] = [];
      return json({ album }, 201);
    }
    let m = p.match(/^\/channel-gallery\/albums\/([^/]+)\/like$/);
    if (m) { const a = albums.find((x) => x.id === m[1]); a.liked = !a.liked; a.likes += a.liked ? 1 : -1; return json({ likes: a.likes, liked: a.liked }); }
    m = p.match(/^\/channel-gallery\/albums\/([^/]+)\/comments$/);
    if (m) {
      const c = { id: `c${Date.now()}`, albumId: m[1], authorId: '1', author, content: req.postDataJSON().content, createdAt: new Date().toISOString() };
      comments[m[1]].push(c);
      return json({ comment: c }, 201);
    }
    m = p.match(/^\/channel-gallery\/albums\/([^/]+)$/);
    if (m) return json({ album: albums.find((x) => x.id === m[1]), photos: photos[m[1]], comments: comments[m[1]] });
    return handler({
      request: () => req,
      fulfill: (o) => { try { return route.fulfill({ ...o, body: JSON.stringify(asGallery(JSON.parse(o.body))) }); } catch { return route.fulfill(o); } },
      continue: (...a) => route.continue(...a), abort: (...a) => route.abort(...a), fetch: (...a) => route.fetch(...a),
    });
  });
});

test('galeria: publica álbum, curte, abre em tela cheia e comenta', async ({ page }) => {
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('/channels/ch4');
  const first = page.locator('.gc-card').first();
  await expect(first).toBeVisible({ timeout: 20_000 });
  await expect(page.getByText('Essa parte travou')).toHaveCount(0);

  // Publica um álbum com 2 fotos.
  await page.getByRole('button', { name: '+ Publicar fotos' }).click();
  await page.locator('.gc-drop input[type=file]').setInputFiles([
    { name: 'a.png', mimeType: 'image/png', buffer: PNG },
    { name: 'b.png', mimeType: 'image/png', buffer: PNG },
  ]);
  await expect(page.getByText('2 foto(s) pronta(s)')).toBeVisible();
  await page.getByPlaceholder('Nome do álbum (opcional)').fill('Viagem');
  await page.getByRole('button', { name: 'Publicar', exact: true }).click();
  const novo = page.locator('.gc-card', { has: page.locator('.gc-count') }).first();
  await expect(novo).toBeVisible();
  await expect(novo.locator('.gc-count')).toContainText('2');

  // Curtir pelo cartão.
  const like = novo.locator('.gc-like');
  await like.click({ force: true });
  await expect(like).toHaveClass(/on/);
  await expect(like).toContainText('1');

  // Abre o álbum, vê as 2 fotos, abre em tela cheia e passa pra próxima.
  await novo.click();
  await expect(page.locator('.gc-title')).toHaveText('Viagem');
  await expect(page.locator('.gc-photo')).toHaveCount(2);
  await page.locator('.gc-photo').first().click();
  await expect(page.locator('.gc-lightbox')).toBeVisible();
  await expect(page.locator('.gc-lightbox figcaption')).toContainText('1 / 2');
  await page.keyboard.press('ArrowRight');
  await expect(page.locator('.gc-lightbox figcaption')).toContainText('2 / 2');
  await page.keyboard.press('Escape');
  await expect(page.locator('.gc-lightbox')).toHaveCount(0);

  // Comenta.
  await page.getByPlaceholder('Escreva um comentário').fill('Que lindo!');
  await page.getByRole('button', { name: 'Comentar' }).click();
  await expect(page.locator('.gc-comment', { hasText: 'Que lindo!' })).toBeVisible();
  await page.getByRole('button', { name: '← Voltar à galeria' }).click();
  await expect(page.locator('.gc-card')).toHaveCount(2);
  expect(errors).toEqual([]);
});
