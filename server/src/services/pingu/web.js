// Pesquisa na internet pro Pingu.
//
// Quando a pergunta precisa de coisa de fora (notícia, preço, resultado de
// jogo, "quem é", algo que a IA pequena da VPS não sabe ou pode estar velho),
// o Pingu busca na internet ANTES de responder: os 2-3 melhores resultados
// (título + trecho) vão junto na pergunta como [Internet], e a resposta sai
// com as fontes no fim (quem escreve as fontes é o servidor, não a IA — não
// tem como ela inventar um link).
//
// Buscadores, na ordem (o primeiro que responder vale):
//   PINGU_SEARXNG_URL   SearXNG próprio (ex.: na VPS do Pingu) — /search?format=json
//   PINGU_BRAVE_KEY     Brave Search API (plano grátis)
//   DuckDuckGo (HTML)   sem chave
//   Wikipédia (pt)      sem chave — reserva pra "quem é / o que é"
// PINGU_WEB=0 desliga a pesquisa.
//
// O contexto é CURTO de propósito: a VPS lê ~35 tokens/s do que não está em
// cache, então ~120 tokens de resultado custam ~3-4 s, não mais.
const { normalize, clip } = require('./text');
const { createLru } = require('./cache');

const TIMEOUT_MS = 4500;
const MAX_RESULTS = 3;
const SNIPPET_CHARS = 200;
const CONTEXT_CHARS = 620;
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36 ProjectClub-Pingu';

let fetchImpl = null; // testes
const cache = createLru({ max: 200, ttlMs: 10 * 60 * 1000 });

function enabled() { return process.env.PINGU_WEB !== '0'; }

// ---------- Quando pesquisar ----------
// Pedido explícito ("pesquisa", "procura na internet", "segundo o google").
const ASK_RE = /^(?:pesquis[ae]r?|procur[ae]r?|busc[ae]r?|googl[ae]r?|ve(?:ja)? na internet|olha na internet)\b[\s:,-]*/;
const EXPLICIT_RE = /\b(pesquis[ae]|pesquisar|procur[ae] na (?:internet|web|net)|busc[ae] na (?:internet|web|net)|na internet|na web|no google|googl[ae]|fontes?|link)\b/;
// Coisas que mudam com o tempo (a IA da VPS não sabe o que aconteceu depois do treino).
const FRESH_RE = /\b(hoje|agora|atual(?:mente)?|ultim[oa]s?|recente(?:s|mente)?|noticias?|novidades?|esta semana|este mes|este ano|ontem|20(?:2[4-9]|3\d)|placar|resultado|quem ganhou|ganhou|campeao|tabela|classificacao|jogo d[oa]|preco|precos|custa|cotacao|dolar|euro|bitcoin|valor d[oa]|previsao|clima|tempo em|temperatura|lancamento|lancou|vai lancar|estreia|data de lancamento|eleic(?:ao|oes)|presidente|prefeito|governador|ceo|morreu|faleceu|esta vivo|versao mais nova|ultima versao|update|atualizacao d[oa])\b/;
// Pergunta de fato sobre o mundo ("quem é", "o que é", "onde fica"...).
const FACT_RE = /^(?:quem (?:e|foi|era|sao|criou|inventou|descobriu|fundou|escreveu|canta|dirigiu)|o que (?:e|foi|significa|aconteceu)|oque e|que e|quando (?:foi|e|sera|sai|lanca|comeca|acontece)|onde (?:fica|e|esta|nasceu)|qual (?:e|foi) (?:o|a)|quantos?|quantas?|como (?:esta|ta) (?:o|a))\b/;
// O que NÃO vale pesquisar: conversa, pedido criativo, coisa do próprio Project Club.
const CHAT_RE = /^(?:oi|ola|e ai|eae|bom dia|boa tarde|boa noite|obrigad[oa]|valeu|vlw|tudo bem|blz|beleza|kk+|haha+|rs+|tchau)\b/;
const CREATIVE_RE = /\b(piada|poema|poesia|historia|historinha|conto|rima|charada|cantada|elogio|inventa|invente|imagine|apelido|frase motivacional)\b/;
const SITE_RE = /\b(project club|projectclub|pingu|pc coins?|moedas?|gemas?|loja do (?:site|pc)|guerra das cartas|forum|economia|assinatura|insignia|cargo|canal|servidor do pc|wiki)\b/;

/**
 * Decide se a pergunta vai pra internet. wikiHit = a wiki do Project Club
 * já tem um trecho bom (aí só pesquisa se pedirem).
 * Devolve { search: bool, query, explicit }.
 */
function shouldSearch(question, { wikiHit = false } = {}) {
  const raw = String(question || '').trim();
  const n = normalize(raw);
  if (!enabled() || n.length < 4) return { search: false };
  const explicit = ASK_RE.test(n) || EXPLICIT_RE.test(n);
  const query = searchQuery(raw);
  if (!query || query.length < 3) return { search: false };
  if (explicit) return { search: true, query, explicit: true };
  if (CHAT_RE.test(n) || CREATIVE_RE.test(n)) return { search: false };
  if (SITE_RE.test(n) || wikiHit) return { search: false };
  if (FRESH_RE.test(n) || FACT_RE.test(n)) return { search: true, query, explicit: false };
  return { search: false };
}

/** Tira o "pesquisa aí pra mim" e a pontuação da pergunta pra virar busca. */
function searchQuery(question) {
  let q = String(question || '').replace(/<[@#][^>]*>/g, ' ').replace(/https?:\/\/\S+/g, ' ');
  q = q.replace(/^\s*(?:@?pingu[,:]?\s*)/i, '');
  q = q.replace(/^\s*(?:por favor[,]?\s*)?(?:(?:me\s+)?(?:pesquis[ae]r?|procur[ae]r?|busc[ae]r?|googl[ae]r?)(?:\s+(?:a[ií]|pra mim|pra gente|por favor))*(?:\s+(?:na|no)\s+(?:internet|web|net|google))?)\s*(?:sobre|por|o que|se)?\s*[:,-]?\s*/i, '');
  q = q.replace(/\s+(?:na|no)\s+(?:internet|web|net|google)\b/ig, ' ').replace(/\s+(?:pra mim|por favor|pfv|pf)\b/ig, ' ');
  q = q.replace(/[?!.¿¡]+/g, ' ').replace(/\s+/g, ' ').trim();
  return clip(q, 140);
}

// ---------- Buscadores ----------
function doFetch(url, opts = {}) {
  const f = fetchImpl || globalThis.fetch;
  return f(url, { ...opts, headers: { 'User-Agent': UA, 'Accept-Language': 'pt-BR,pt;q=0.9,en;q=0.6', ...(opts.headers || {}) }, signal: AbortSignal.timeout(opts.timeoutMs || TIMEOUT_MS) });
}

const ENT = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', '#39': "'", '#x27': "'", '#x2F': '/' };
function decodeHtml(s) {
  return String(s || '')
    .replace(/<[^>]+>/g, '')
    .replace(/&(#\d+|#x[0-9a-f]+|[a-z]+);/gi, (m, e) => {
      if (ENT[e] != null) return ENT[e];
      if (e[0] === '#') { const c = e[1] === 'x' || e[1] === 'X' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10); return Number.isFinite(c) ? String.fromCodePoint(c) : m; }
      return m;
    })
    .replace(/\s+/g, ' ').trim();
}

function hostOf(url) {
  try { return new URL(url).hostname.replace(/^www\./, ''); } catch { return ''; }
}

function cleanResult(r) {
  const url = String(r.url || '');
  if (!/^https?:\/\//i.test(url)) return null;
  const title = clip(decodeHtml(r.title), 110);
  const snippet = clip(decodeHtml(r.snippet), SNIPPET_CHARS);
  if (!title && !snippet) return null;
  return { title, snippet, url, host: hostOf(url) };
}

/** HTML do html.duckduckgo.com → resultados (sem anúncios). */
function parseDuckDuckGo(html) {
  const out = [];
  const blocks = String(html || '').split(/<div[^>]+class="[^"]*\bresult\b[^"]*"/i).slice(1);
  for (const b of blocks) {
    if (/result--ad\b|badge--ad/i.test(b.slice(0, 400))) continue;
    const a = b.match(/<a[^>]+class="[^"]*result__a[^"]*"[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/i);
    if (!a) continue;
    let url = decodeHtml(a[1]);
    const ud = url.match(/[?&]uddg=([^&]+)/);
    if (ud) { try { url = decodeURIComponent(ud[1]); } catch { /* fica */ } }
    if (url.startsWith('//')) url = `https:${url}`;
    if (/duckduckgo\.com\/y\.js/.test(url)) continue; // anúncio
    const sn = b.match(/class="[^"]*result__snippet[^"]*"[^>]*>([\s\S]*?)<\/(?:a|div|td)>/i);
    const r = cleanResult({ title: a[2], snippet: sn ? sn[1] : '', url });
    if (r) out.push(r);
    if (out.length >= MAX_RESULTS + 2) break;
  }
  return out;
}

async function searxng(query) {
  const base = String(process.env.PINGU_SEARXNG_URL || '').replace(/\/+$/, '');
  if (!base) return null;
  const r = await doFetch(`${base}/search?format=json&language=pt-BR&safesearch=1&q=${encodeURIComponent(query)}`);
  if (!r.ok) throw new Error(`SearXNG ${r.status}`);
  const j = await r.json();
  return (j.results || []).map((x) => cleanResult({ title: x.title, snippet: x.content, url: x.url })).filter(Boolean);
}

async function brave(query) {
  const key = String(process.env.PINGU_BRAVE_KEY || '').trim();
  if (!key) return null;
  const r = await doFetch(`https://api.search.brave.com/res/v1/web/search?count=5&search_lang=pt-br&country=BR&safesearch=moderate&q=${encodeURIComponent(query)}`, {
    headers: { Accept: 'application/json', 'X-Subscription-Token': key },
  });
  if (!r.ok) throw new Error(`Brave ${r.status}`);
  const j = await r.json();
  return (j.web?.results || []).map((x) => cleanResult({ title: x.title, snippet: [x.description, ...(x.extra_snippets || [])].filter(Boolean).join(' '), url: x.url })).filter(Boolean);
}

async function duckduckgo(query) {
  const r = await doFetch('https://html.duckduckgo.com/html/', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded', Accept: 'text/html' },
    body: `q=${encodeURIComponent(query)}&kl=br-pt`,
  });
  if (!r.ok) throw new Error(`DuckDuckGo ${r.status}`);
  return parseDuckDuckGo(await r.text());
}

async function wikipedia(query) {
  const api = 'https://pt.wikipedia.org/w/api.php';
  const r = await doFetch(`${api}?action=query&list=search&srlimit=2&format=json&utf8=1&srsearch=${encodeURIComponent(query)}`);
  if (!r.ok) throw new Error(`Wikipédia ${r.status}`);
  const j = await r.json();
  const hits = (j.query?.search || []).slice(0, 2);
  const out = [];
  for (const h of hits) {
    let snippet = decodeHtml(h.snippet);
    try {
      const s = await doFetch(`https://pt.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(h.title.replace(/ /g, '_'))}`, { headers: { Accept: 'application/json' } });
      if (s.ok) { const sj = await s.json(); if (sj.extract) snippet = sj.extract; }
    } catch { /* fica o trecho da busca */ }
    const res = cleanResult({ title: `${h.title} — Wikipédia`, snippet, url: `https://pt.wikipedia.org/wiki/${encodeURIComponent(h.title.replace(/ /g, '_'))}` });
    if (res) out.push(res);
  }
  return out;
}

const PROVIDERS = [['searxng', searxng], ['brave', brave], ['duckduckgo', duckduckgo], ['wikipedia', wikipedia]];

/**
 * Pesquisa (nunca lança). Devolve { results: [{title, snippet, url, host}], provider } ou null.
 */
async function search(query) {
  const key = normalize(query);
  if (!key) return null;
  const hit = cache.get(key);
  if (hit) return hit;
  for (const [name, fn] of PROVIDERS) {
    try {
      const list = await fn(query);
      if (list == null) continue; // não configurado
      const seen = new Set();
      const results = list.filter((x) => { const k = x.url.replace(/[#?].*$/, ''); if (seen.has(k)) return false; seen.add(k); return true; }).slice(0, MAX_RESULTS);
      if (!results.length) continue;
      const out = { results, provider: name };
      cache.set(key, out);
      return out;
    } catch (err) {
      console.warn(`[pingu] busca (${name}):`, err?.message || err);
    }
  }
  return null;
}

/** Bloco [Internet] pra ir junto da pergunta (curto). */
function buildContext(found) {
  if (!found?.results?.length) return null;
  const lines = [];
  let used = 0;
  found.results.forEach((r, i) => {
    const line = `${i + 1}. ${r.title} (${r.host}): ${r.snippet}`;
    if (used + line.length > CONTEXT_CHARS && lines.length) return;
    lines.push(clip(line, CONTEXT_CHARS - used));
    used += line.length;
  });
  return lines.join('\n');
}

/** Fontes que o servidor põe no fim da resposta (links de verdade, viram link no chat). */
function sourcesLine(found, { max = 2 } = {}) {
  const list = (found?.results || []).slice(0, max);
  if (!list.length) return '';
  return `\n🔎 Fontes: ${list.map((r) => r.url).join(' · ')}`;
}

module.exports = {
  enabled, shouldSearch, searchQuery, search, buildContext, sourcesLine,
  _test: { parseDuckDuckGo, decodeHtml, setFetch: (f) => { fetchImpl = f; }, clearCache: () => cache.clear() },
};
