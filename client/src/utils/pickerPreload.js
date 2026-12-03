// Deixa o menu de Emojis / Figurinhas / GIFs pronto antes de alguém abrir:
// "deixe o menu com tudo pré-carregado pra abrir com os emoji etc de uma vez".
//
// Logo depois que o app abre (quando o navegador fica livre) e de novo quando
// o mouse chega perto do botão do menu, isto:
// - busca as categorias de GIF, os "GIFs em alta", as figurinhas pessoais e as
//   da Loja dos criadores e guarda na memória (o seletor já abre com elas);
// - baixa e decodifica as imagens de tudo isso e dos emojis/figurinhas da
//   comunidade, então nada aparece "pipocando" depois que o menu abre.
// Tudo fica no cache do navegador; as listas se renovam sozinhas (ver TTLs).
import { listGifCategories, searchGifsApi, listPersonalStickers } from '../api/endpoints';
import { listCreatorStickers } from '../api/fase8';
import { useStore } from '../store/useStore';

const TRENDING_TTL_MS = 5 * 60 * 1000;
const CREATOR_TTL_MS = 30_000;
const PERSONAL_TTL_MS = 60_000;

export const pickerCache = {
  gifCategories: null, // [{ name, searchterm, image }]
  trending: null, // { at, results }
  personal: null, // { at, data: { stickers, hidden, limit, tier } }
  creator: null, // { at, stickers }
};

// Imagens já pedidas nesta sessão (pra não pedir de novo) — guardamos o
// objeto Image pra o navegador não jogar fora a imagem decodificada.
const warmed = new Map();
function warm(url) {
  if (!url || typeof url !== 'string' || warmed.has(url) || typeof Image === 'undefined') return;
  const img = new Image();
  img.decoding = 'async';
  img.src = url;
  warmed.set(url, img);
  img.decode?.().catch(() => {});
}
// Aquece aos poucos (lotes pequenos quando o navegador está livre), pra não
// disputar a rede com o que a pessoa está vendo agora.
const queue = [];
let pumping = false;
function warmAll(urls) {
  for (const u of urls) if (u && !warmed.has(u)) queue.push(u);
  if (pumping || !queue.length) return;
  pumping = true;
  const ric = window.requestIdleCallback || ((cb) => setTimeout(() => cb({ timeRemaining: () => 8 }), 30));
  const pump = () => {
    for (let i = 0; i < 24 && queue.length; i++) warm(queue.shift());
    if (queue.length) ric(pump, { timeout: 600 }); else pumping = false;
  };
  ric(pump, { timeout: 600 });
}

export async function loadGifCategories() {
  if (pickerCache.gifCategories) return pickerCache.gifCategories;
  const data = await listGifCategories();
  pickerCache.gifCategories = (data.tags || []).slice(0, 12);
  warmAll(pickerCache.gifCategories.map((c) => c.image));
  return pickerCache.gifCategories;
}

export function freshTrending() {
  const t = pickerCache.trending;
  return t && Date.now() - t.at < TRENDING_TTL_MS ? t.results : null;
}
export function saveTrending(results) {
  pickerCache.trending = { at: Date.now(), results };
  warmAll(results.slice(0, 30).map((g) => g.preview));
}
let trendingReq = null;
export function loadTrending() {
  const fresh = freshTrending();
  if (fresh) return Promise.resolve(fresh);
  if (!trendingReq) {
    trendingReq = searchGifsApi('')
      .then((data) => { const results = (data.results || []).filter((g) => g.full); saveTrending(results); return results; })
      .finally(() => { trendingReq = null; });
  }
  return trendingReq;
}

export async function loadPersonalStickers(force = false) {
  const c = pickerCache.personal;
  if (!force && c && Date.now() - c.at < PERSONAL_TTL_MS) return c.data;
  const d = await listPersonalStickers();
  const data = { stickers: d.stickers || [], hidden: d.hidden || 0, limit: d.limit || 0, tier: d.tier };
  pickerCache.personal = { at: Date.now(), data };
  warmAll(data.stickers.map((s) => s.url));
  return data;
}
export function setPersonalStickersCache(data) { pickerCache.personal = { at: Date.now(), data }; }

export async function loadCreatorStickers(force = false) {
  const c = pickerCache.creator;
  if (!force && c && Date.now() - c.at < CREATOR_TTL_MS) return c.stickers;
  const d = await listCreatorStickers();
  pickerCache.creator = { at: Date.now(), stickers: d.stickers || [] };
  warmAll(pickerCache.creator.stickers.map((s) => s.url));
  return pickerCache.creator.stickers;
}
export function invalidateCreatorStickers() { pickerCache.creator = null; }

// Emojis e figurinhas da comunidade (já vêm do servidor junto com o app):
// só falta baixar as imagens.
function warmCommunityAssets() {
  const s = useStore.getState();
  warmAll([
    ...(s.emojiCollections || []).map((c) => c.iconUrl),
    ...(s.stickerCollections || []).map((c) => c.iconUrl),
    ...(s.usableEmojis || []).map((e) => e.url),
    ...(s.usableStickers || []).map((e) => e.url),
    ...(s.favoriteGifs || []).slice(0, 30).map((g) => g.preview || g.url),
  ]);
}

let lastRun = 0;
/** Pré-carrega tudo do seletor. Pode chamar várias vezes: só refaz o que venceu. */
export function preloadPicker() {
  if (typeof window === 'undefined') return;
  const now = Date.now();
  if (now - lastRun < 15_000) return;
  lastRun = now;
  warmCommunityAssets();
  loadGifCategories().catch(() => {});
  loadTrending().catch(() => {});
  loadPersonalStickers().catch(() => {});
  loadCreatorStickers().catch(() => {});
}

// Quando os emojis/figurinhas da comunidade chegam ou mudam, já baixa as imagens.
if (typeof window !== 'undefined') {
  let prev = null;
  useStore.subscribe((s) => {
    const key = [s.usableEmojis, s.usableStickers, s.emojiCollections, s.stickerCollections];
    if (prev && key.every((v, i) => v === prev[i])) return;
    prev = key;
    warmCommunityAssets();
  });
}
