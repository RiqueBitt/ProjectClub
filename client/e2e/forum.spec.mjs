import { test, expect } from '@playwright/test';
import { handler, imageHandler } from './mock-api.mjs';

// Canal do tipo Fórum (components/ForumChannelView.jsx): abre sem travar,
// publica um post, curte, abre o post e responde. O canal "comandos" (ch3)
// do servidor de mentira vira um fórum só neste teste.

const now = Date.now();
const author = { id: '1', username: 'riquebitt', displayName: 'RiqueBitt', avatarUrl: null };
const asForum = (v) => {
  if (Array.isArray(v)) return v.map(asForum);
  if (!v || typeof v !== 'object') return v;
  const o = Object.fromEntries(Object.entries(v).map(([k, x]) => [k, asForum(x)]));
  return o.id === 'ch3' && 'type' in o ? { ...o, type: 'FORUM' } : o;
};

test.beforeEach(async ({ page }) => {
  const posts = [
    { id: 'fp1', channelId: 'ch3', authorId: '1', author, title: 'Qual o melhor mod?', content: 'Me indiquem uns mods bons', imageUrl: null, likes: 2, dislikes: 0, replyCount: 1, pinnedAt: null, myVote: 0, createdAt: new Date(now - 3600000).toISOString() },
  ];
  const replies = { fp1: [{ id: 'r1', postId: 'fp1', authorId: '1', author, content: 'O de mapas!', createdAt: new Date(now - 600000).toISOString() }] };

  await page.addInitScript(() => {
    try { localStorage.setItem('theme', 'dark'); localStorage.setItem('layoutStyle', 'normal2'); sessionStorage.setItem('inicio-redirect-done', '1'); } catch { /* */ }
  });
  await page.route('**/socket.io/**', (r) => r.abort());
  await page.route('**/mock-img/**', imageHandler);
  await page.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  await page.route('**/api/**', async (route) => {
    const req = route.request();
    const url = new URL(req.url());
    const p = url.pathname.replace(/^\/api/, '');
    const json = (body, status = 200) => route.fulfill({ status, contentType: 'application/json', body: JSON.stringify(body) });
    if (p === '/forum/channels/ch3/posts' && req.method() === 'GET') return json({ posts });
    if (p === '/forum/channels/ch3/posts' && req.method() === 'POST') {
      const b = req.postDataJSON();
      const post = { id: `fp${posts.length + 1}`, channelId: 'ch3', authorId: '1', author, title: b.title, content: b.content || null, imageUrl: null, likes: 0, dislikes: 0, replyCount: 0, pinnedAt: null, myVote: 0, createdAt: new Date().toISOString() };
      posts.unshift(post); replies[post.id] = [];
      return json({ post }, 201);
    }
    let m = p.match(/^\/forum\/posts\/([^/]+)\/vote$/);
    if (m) {
      const post = posts.find((x) => x.id === m[1]);
      const v = req.postDataJSON().value;
      const next = post.myVote === v ? 0 : v;
      post.likes += (next === 1) - (post.myVote === 1);
      post.dislikes += (next === -1) - (post.myVote === -1);
      post.myVote = next;
      return json({ likes: post.likes, dislikes: post.dislikes, myVote: next });
    }
    m = p.match(/^\/forum\/posts\/([^/]+)\/replies$/);
    if (m) {
      const reply = { id: `r${Date.now()}`, postId: m[1], authorId: '1', author, content: req.postDataJSON().content, createdAt: new Date().toISOString() };
      replies[m[1]].push(reply);
      posts.find((x) => x.id === m[1]).replyCount += 1;
      return json({ reply }, 201);
    }
    m = p.match(/^\/forum\/posts\/([^/]+)$/);
    if (m) return json({ post: posts.find((x) => x.id === m[1]), replies: replies[m[1]] || [] });
    return handler({
      request: () => req,
      fulfill: (o) => { try { return route.fulfill({ ...o, body: JSON.stringify(asForum(JSON.parse(o.body))) }); } catch { return route.fulfill(o); } },
      continue: (...a) => route.continue(...a), abort: (...a) => route.abort(...a), fetch: (...a) => route.fetch(...a),
    });
  });
});

test('fórum: abre, publica, curte e responde', async ({ page }) => {
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('/channels/ch3');
  const card = page.locator('.fc-card', { hasText: 'Qual o melhor mod?' });
  await expect(card).toBeVisible({ timeout: 20_000 });
  await expect(page.getByText('Essa parte travou')).toHaveCount(0);

  // Curtir: o número sobe e o botão fica marcado; de novo, desfaz.
  const like = card.locator('.fc-vote.up');
  await like.click();
  await expect(like).toHaveClass(/on/);
  await expect(like).toContainText('3');
  await like.click();
  await expect(like).toContainText('2');

  // Novo post.
  await page.getByRole('button', { name: '+ Novo post' }).click();
  await page.getByPlaceholder('Título do post').fill('Post de teste');
  await page.getByRole('button', { name: 'Publicar' }).click();
  await expect(page.locator('.fc-card', { hasText: 'Post de teste' })).toBeVisible();

  // Abre o post e responde.
  await card.click();
  await expect(page.locator('.fc-post-full h2')).toHaveText('Qual o melhor mod?');
  await expect(page.locator('.fc-reply')).toContainText('O de mapas!');
  await page.getByPlaceholder('Escreva uma resposta').fill('Valeu!');
  await page.getByRole('button', { name: 'Responder' }).click();
  await expect(page.locator('.fc-reply', { hasText: 'Valeu!' })).toBeVisible();
  await page.getByRole('button', { name: '← Voltar aos posts' }).click();
  await expect(card).toBeVisible();
  expect(errors).toEqual([]);
});
