// Pingu pesquisando na internet (services/pingu/web.js): quando pesquisa,
// limpeza da busca, leitura do DuckDuckGo, ordem dos buscadores, contexto
// curto, fontes no fim e o fluxo do pinguBot ("🔎 Pesquisando…" → resposta
// com as fontes). Nada de rede: fetch de mentira.
const test = require('node:test');
const assert = require('node:assert');

const web = require('../src/services/pingu/web');
const prompt = require('../src/services/pingu/prompt');
const bot = require('../src/services/pinguBot');

const DDG_HTML = `
<div class="result results_links results_links_deep result--ad"><a class="result__a" href="https://duckduckgo.com/y.js?ad=1">Anúncio</a></div>
<div class="result results_links results_links_deep web-result ">
  <h2 class="result__title"><a rel="nofollow" class="result__a" href="//duckduckgo.com/l/?uddg=https%3A%2F%2Fge.globo.com%2Ffutebol%2Fbrasileirao&amp;rut=abc">Brasileirão: <b>tabela</b> &amp; jogos</a></h2>
  <a class="result__snippet" href="//duckduckgo.com/l/?uddg=x">O <b>Palmeiras</b> lidera o campeonato com 70 pontos&#x27;s.</a>
</div>
<div class="result results_links results_links_deep web-result ">
  <h2 class="result__title"><a rel="nofollow" class="result__a" href="https://pt.wikipedia.org/wiki/Brasileir%C3%A3o">Campeonato Brasileiro - Wikipédia</a></h2>
  <a class="result__snippet">Torneio de futebol do Brasil.</a>
</div>`;

const res = (body, { ok = true, status = 200, json = false } = {}) => ({
  ok, status, text: async () => body, json: async () => (json ? body : JSON.parse(body)),
});

test('web: pesquisa quando precisa de coisa de fora e não pesquisa conversa, criativo nem o site', () => {
  const yes = ['quem ganhou o jogo do flamengo ontem?', 'qual o preço do dólar hoje', 'pesquisa sobre o novo gta 6', 'quem é o presidente da França?', 'qual a previsão do tempo em Belo Horizonte', 'me procura na internet a data de lançamento do minecraft 2'];
  for (const q of yes) assert.equal(web.shouldSearch(q).search, true, q);
  const no = ['oi pingu tudo bem?', 'me conta uma piada', 'como ganho moedas no project club', 'quanto custa a assinatura?', 'obrigado!', '2+2'];
  for (const q of no) assert.equal(web.shouldSearch(q).search, false, q);
  // A wiki já respondeu: só pesquisa se pedirem.
  assert.equal(web.shouldSearch('quem é o dono?', { wikiHit: true }).search, false);
  assert.equal(web.shouldSearch('pesquisa quem é o dono do youtube', { wikiHit: true }).search, true);
  assert.equal(web.shouldSearch('pesquisa sobre o gta 6').explicit, true);
});

test('web: a busca sai sem o "pesquisa aí pra mim", menções e pontuação', () => {
  assert.equal(web.searchQuery('pesquisa aí pra mim na internet sobre o novo GTA 6?'), 'o novo GTA 6');
  assert.equal(web.searchQuery('<@123> me procura o preço do dólar hoje!!'), 'o preço do dólar hoje');
  assert.equal(web.searchQuery('quem ganhou a copa de 2022?'), 'quem ganhou a copa de 2022');
});

test('web: lê o HTML do DuckDuckGo (sem anúncio, link de verdade, texto limpo)', () => {
  const list = web._test.parseDuckDuckGo(DDG_HTML);
  assert.equal(list.length, 2);
  assert.equal(list[0].url, 'https://ge.globo.com/futebol/brasileirao');
  assert.equal(list[0].host, 'ge.globo.com');
  assert.equal(list[0].title, 'Brasileirão: tabela & jogos');
  assert.equal(list[0].snippet, "O Palmeiras lidera o campeonato com 70 pontos's.");
  assert.equal(list[1].host, 'pt.wikipedia.org');
});

test('web: buscadores em ordem — sem chave pula, erro cai pro próximo, resultado fica em cache', async (t) => {
  const calls = [];
  web._test.clearCache();
  delete process.env.PINGU_SEARXNG_URL;
  delete process.env.PINGU_BRAVE_KEY;
  web._test.setFetch(async (url) => {
    calls.push(String(url));
    if (String(url).includes('duckduckgo')) return res('', { ok: false, status: 503 });
    if (String(url).includes('list=search')) return res(JSON.stringify({ query: { search: [{ title: 'Alan Turing', snippet: 'matemático <span>britânico</span>' }] } }));
    if (String(url).includes('page/summary')) return res(JSON.stringify({ extract: 'Alan Turing foi um matemático britânico, pai da computação.' }));
    return res('', { ok: false, status: 404 });
  });
  t.after(() => { web._test.setFetch(null); web._test.clearCache(); });
  const warn = console.warn; console.warn = () => {}; t.after(() => { console.warn = warn; });
  const found = await web.search('quem foi alan turing');
  assert.equal(found.provider, 'wikipedia');
  assert.equal(found.results[0].url, 'https://pt.wikipedia.org/wiki/Alan_Turing');
  assert.match(found.results[0].snippet, /pai da computação/);
  const n = calls.length;
  await web.search('Quem foi Alan Turing');
  assert.equal(calls.length, n, 'segunda vez sai do cache');
  assert.ok(calls[0].includes('duckduckgo'));
});

test('web: SearXNG configurado vem primeiro; contexto curto e fontes com link de verdade', async (t) => {
  web._test.clearCache();
  process.env.PINGU_SEARXNG_URL = 'https://busca.exemplo.com/';
  t.after(() => { delete process.env.PINGU_SEARXNG_URL; web._test.setFetch(null); web._test.clearCache(); });
  web._test.setFetch(async (url) => {
    assert.ok(String(url).startsWith('https://busca.exemplo.com/search?format=json'));
    return res({ results: Array.from({ length: 6 }, (_, i) => ({ title: `Título ${i}`, content: 'x'.repeat(400), url: `https://site${i}.com/a?b=${i}` })) }, { json: true });
  });
  const found = await web.search('notícias de hoje');
  assert.equal(found.provider, 'searxng');
  assert.equal(found.results.length, 3);
  const ctx = web.buildContext(found);
  assert.ok(ctx.length <= 640, `contexto com ${ctx.length} letras`);
  assert.match(ctx, /^1\. Título 0 \(site0\.com\)/);
  assert.equal(web.sourcesLine(found), '\n🔎 Fontes: https://site0.com/a?b=0 · https://site1.com/a?b=1');
  assert.equal(web.sourcesLine(null), '');
});

test('prompt: resultado da internet vai no fim com a data; system prompt continua fixo', () => {
  const turn = prompt.buildUserTurn({ question: 'quem ganhou?', web: '1. Jogo (ge.globo.com): Palmeiras 2x1', normalized: 'quem ganhou' });
  assert.match(turn, /^\[Internet — busca feita agora\]\n1\. Jogo/);
  assert.match(turn, /\[Agora: .*\(Brasília\)\]\nquem ganhou\?$/);
  assert.deepEqual(prompt.budgetFor('web', 'x'), { numPredict: 170, temperature: 0.2, maxAnswer: 700 });
  assert.equal(prompt.systemPrompt({ name: 'Pingu' }), prompt.systemPrompt({ name: 'Pingu' }));
  assert.match(prompt.BASE_PROMPT('Pingu'), /\[Internet\]/);
});

// ---------- Fluxo no pinguBot ----------
function fakeWorld() {
  const emits = [];
  const rows = new Map();
  let n = 0;
  const io = { to: (room) => ({ emit: (ev, payload) => emits.push({ room, ev, payload }) }), notifyUser: (uid, ev, payload) => emits.push({ room: `user:${uid}`, ev, payload }) };
  const db = {
    message: {
      create: async ({ data }) => { n += 1; const m = { id: `pm${n}`, deleted: false, attachments: [], ...data }; rows.set(m.id, m); return { ...m }; },
      updateMany: async ({ where, data }) => {
        const m = rows.get(where.id);
        if (!m || (where.deleted === false && m.deleted)) return { count: 0 };
        Object.assign(m, data);
        return { count: 1 };
      },
      findUnique: async ({ where }) => (rows.has(where.id) ? { ...rows.get(where.id) } : null),
    },
    reaction: { create: async () => ({}) },
  };
  return { io, db, emits, rows };
}
const waitFor = async (fn, ms = 3000) => {
  const end = Date.now() + ms;
  while (Date.now() < end) {
    if (fn()) return;
    await new Promise((r) => setTimeout(r, 10)); // eslint-disable-line no-await-in-loop
  }
  throw new Error('demorou demais');
};

test('pingu: pergunta de notícia pesquisa antes, manda o resultado pra IA e põe as fontes no fim', async (t) => {
  const world = fakeWorld();
  bot._test.reset();
  bot._test.setIo(world.io);
  bot._test.setDeps({ db: world.db, include: {} });
  bot._test.setPinguId('pingu');
  bot._test.setEnabled(true);
  bot._test.setOnline(true);
  web._test.clearCache();
  web._test.setFetch(async () => res(DDG_HTML));
  t.after(() => {
    web._test.setFetch(null); web._test.clearCache();
    bot._test.setStream(null); bot._test.setDeps({}); bot._test.setIo(null);
    bot._test.setEnabled(false); bot._test.setOnline(false); bot._test.reset();
  });
  const bodies = [];
  bot._test.setStream(async (body, { onDelta }) => {
    bodies.push(body);
    const text = 'O Palmeiras lidera o Brasileirão com 70 pontos.';
    onDelta(text, text);
    return { text, doneReason: 'stop' };
  });
  await bot._test.handleIncoming({
    message: { id: 'q1', channelId: 'c1', authorId: 'u1', content: '@pingu quem está liderando o brasileirão hoje?', author: { displayName: 'Ana' }, replyTo: null },
    channel: { id: 'c1', name: 'geral' }, isDm: false, roomId: 'c:c1:', target: { channelId: 'c1', replyToId: 'q1' },
  });
  await waitFor(() => /Fontes/.test(world.rows.get('pm1')?.content || ''));
  assert.ok(world.emits.some((e) => e.ev === 'message:update' && e.payload.content === '🔎 Pesquisando na internet…'));
  const userTurn = bodies[0].messages.at(-1).content;
  assert.match(userTurn, /\[Internet — busca feita agora\]\n1\. Brasileirão: tabela & jogos \(ge\.globo\.com\): O Palmeiras lidera/);
  assert.equal(bodies[0].options.num_predict, 170);
  assert.equal(world.rows.get('pm1').content, 'O Palmeiras lidera o Brasileirão com 70 pontos.\n🔎 Fontes: https://ge.globo.com/futebol/brasileirao · https://pt.wikipedia.org/wiki/Brasileir%C3%A3o');
});

test('pingu: conversa comum não pesquisa nada', async (t) => {
  const world = fakeWorld();
  bot._test.reset();
  bot._test.setIo(world.io);
  bot._test.setDeps({ db: world.db, include: {} });
  bot._test.setPinguId('pingu');
  bot._test.setEnabled(true);
  bot._test.setOnline(true);
  let fetched = 0;
  web._test.setFetch(async () => { fetched += 1; return res(DDG_HTML); });
  t.after(() => {
    web._test.setFetch(null);
    bot._test.setStream(null); bot._test.setDeps({}); bot._test.setIo(null);
    bot._test.setEnabled(false); bot._test.setOnline(false); bot._test.reset();
  });
  bot._test.setStream(async (body, { onDelta }) => { onDelta('Tudo ótimo!', 'Tudo ótimo!'); return { text: 'Tudo ótimo!', doneReason: 'stop' }; });
  await bot._test.handleIncoming({
    message: { id: 'q2', channelId: 'c1', authorId: 'u2', content: '@pingu me conta uma piada de pinguim', author: { displayName: 'Bia' }, replyTo: null },
    channel: { id: 'c1', name: 'geral' }, isDm: false, roomId: 'c:c1:', target: { channelId: 'c1', replyToId: 'q2' },
  });
  await waitFor(() => world.rows.get('pm1')?.content === 'Tudo ótimo!');
  assert.equal(fetched, 0);
});
