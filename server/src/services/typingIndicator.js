// Indicador de digitação personalizado (dez/2026, exclusivo de Assinante):
// no lugar dos três pontinhos aparecem 3 emojis escolhidos pela pessoa, com
// uma animação, e no lugar de "está digitando…" um dos textos prontos.
// Guardado em User.typingIndicator (JSON {e, a, t}). O socket de digitação
// (sockets/index.js) manda junto com 'typing:start' — só enquanto a
// assinatura vale (effectiveTier em walletCard.js).
const { effectiveTier } = require('./walletCard');

const getPrisma = () => require('../config/prisma');

const ANIMATIONS = [
  { id: 'none', label: 'Nenhuma' },
  { id: 'bounce', label: 'Pulando' },
  { id: 'wave', label: 'Onda' },
  { id: 'pulse', label: 'Pulsando' },
  { id: 'shake', label: 'Tremendo' },
  { id: 'spin', label: 'Girando' },
];

// Textos prontos (sem texto livre: nada pra moderar). O primeiro é o padrão.
const TEXTS = [
  'está digitando…',
  'está grasnando…',
  'está latindo…',
  'está miando…',
  'está pensando…',
  'está escrevendo um livro…',
  'está preparando uma resposta…',
  'está cozinhando algo…',
  'está tramando algo…',
  'está fofocando…',
  'está rabiscando…',
  'está digitando com força…',
  'está caçando as palavras…',
  'está quase lá…',
];

const MAX_EMOJIS = 3;
// Emoji unicode: curto e com pelo menos um pictograma (sem letras soltas).
const UNICODE_RE = /^(?=.*\p{Extended_Pictographic})[\p{Extended_Pictographic}\p{Emoji_Component}\u200d\ufe0f\u20e3\p{M}]{1,16}$/u;
// Emoji da comunidade: só caminho do próprio site (nada de endereço de fora).
const CUSTOM_URL_RE = /^\/(media|uploads|api\/files|emoji-sets)\/[\w\-./%]+$/;
const NAME_RE = /^[\w-]{1,40}$/;

function cleanEmoji(e) {
  if (typeof e === 'string') return UNICODE_RE.test(e) ? { u: e } : null;
  if (e && typeof e === 'object') {
    if (typeof e.u === 'string') return UNICODE_RE.test(e.u) ? { u: e.u } : null;
    const url = String(e.url || e.i || '');
    const name = String(e.name || e.n || '');
    if (CUSTOM_URL_RE.test(url) && !url.includes('..') && NAME_RE.test(name)) return { i: url, n: name };
  }
  return null;
}

// Valida o que veio do app. Devolve { value } ou { error }.
function sanitize(input) {
  const raw = Array.isArray(input?.emojis) ? input.emojis : [];
  const e = raw.slice(0, MAX_EMOJIS).map(cleanEmoji);
  if (e.length !== MAX_EMOJIS || e.some((x) => !x)) return { error: `Escolha ${MAX_EMOJIS} emojis.` };
  const a = ANIMATIONS.some((x) => x.id === input?.animation) ? input.animation : 'none';
  const t = TEXTS.includes(input?.text) ? input.text : TEXTS[0];
  return { value: { e, a, t } };
}

function parse(json) {
  if (!json) return null;
  try {
    const v = typeof json === 'string' ? JSON.parse(json) : json;
    const ok = sanitize({ emojis: v?.e, animation: v?.a, text: v?.t });
    return ok.value || null;
  } catch { return null; }
}

// Cache curtinho por pessoa: o socket pergunta a cada 'typing:start'.
const cache = new Map(); // userId -> { fx, at }
const TTL_MS = 60 * 1000;

function invalidate(userId) { cache.delete(userId); }

// O indicador que os outros devem ver agora (null = o padrão).
async function forUser(userId, { db = getPrisma(), now = Date.now() } = {}) {
  if (!userId) return null;
  const hit = cache.get(userId);
  if (hit && now - hit.at < TTL_MS) return hit.fx;
  const u = await db.user.findUnique({ where: { id: userId }, select: { typingIndicator: true, supporterTier: true, supporterUntil: true } });
  const fx = u && effectiveTier(u, new Date(now)) !== 'NONE' ? parse(u.typingIndicator) : null;
  if (cache.size > 5000) cache.clear();
  cache.set(userId, { fx, at: now });
  return fx;
}

module.exports = { ANIMATIONS, TEXTS, MAX_EMOJIS, sanitize, parse, forUser, invalidate };
