import { useSyncExternalStore } from 'react';

// Item pedido: "5 variantes de como vai ser o visual dos meus emoji...
// um deles é o mesmo tema de emoji do Discord" — sem tema, cada pessoa
// vê o desenho da fonte de emoji do próprio sistema. Os outros 4 trocam
// isso por um conjunto de imagens FIXO, igual em qualquer tela (o
// Twemoji é o mesmo conjunto que o Discord usa).
export const EMOJI_STYLE_OPTIONS = [
  { value: 'native', label: 'Padrão do sistema' },
  { value: 'twemoji', label: 'Estilo Discord' },
  { value: 'noto', label: 'Estilo Google' },
  { value: 'fluent', label: 'Estilo Microsoft' },
  { value: 'openmoji', label: 'Estilo OpenMoji' },
];

// BUG CORRIGIDO ("os temas de emoji estão bugados"): os links antigos do
// Discord e da Microsoft apontavam pra repositórios do GitHub que o CDN
// não entrega (grandes demais) e cada conjunto nomeia os arquivos de um
// jeito (com/sem FE0F, com/sem zeros à esquerda, maiúsculo/minúsculo).
// Agora todos vêm de pacotes npm com versão fixa, e o nome exato de
// cada arquivo vem de um índice gerado a partir do próprio pacote
// (public/emoji-sets/<tema>.json). Emoji que o tema não tem cai pro
// emoji do sistema sem nem tentar baixar uma imagem que não existe.
const SETS = {
  twemoji: { base: 'https://cdn.jsdelivr.net/npm/@twemoji/svg@15.0.0/' },
  noto: { base: 'https://cdn.jsdelivr.net/npm/@svgmoji/noto@0.2.0/svg/' },
  openmoji: { base: 'https://cdn.jsdelivr.net/npm/@svgmoji/openmoji@2.0.0/svg/' },
  fluent: { base: 'https://cdn.jsdelivr.net/npm/@lobehub/fluent-emoji-flat@1.1.0/assets/' },
};

// Chave neutra: codepoints em hexa minúsculo, sem FE0F e sem zeros à esquerda.
function keyFromCodepoints(cps) {
  return cps
    .map((cp) => cp.toLowerCase().replace(/^0+(?=.)/, ''))
    .filter((cp) => cp !== 'fe0f')
    .join('-');
}

function emojiKey(emoji) {
  return keyFromCodepoints([...emoji].map((c) => c.codePointAt(0).toString(16)));
}

const indexes = {}; // style -> Map(chave -> nome do arquivo)
const loading = {};
const listeners = new Set();
let version = 0;

function notify() {
  version += 1;
  listeners.forEach((l) => l());
}

export function loadEmojiSet(style) {
  if (!SETS[style] || indexes[style] || loading[style]) return;
  loading[style] = fetch(`${import.meta.env.BASE_URL}emoji-sets/${style}.json`)
    .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
    .then((files) => {
      const map = new Map();
      for (const file of files) {
        const key = keyFromCodepoints(file.split('-'));
        // Se existir com e sem FE0F, tanto faz — é o mesmo desenho.
        if (!map.has(key)) map.set(key, file);
      }
      indexes[style] = map;
      notify();
    })
    .catch(() => {
      // Sem índice (offline etc.): fica no emoji do sistema e tenta de novo depois.
      delete loading[style];
    });
}

// Re-renderiza quem usa emoji quando o índice de um tema termina de carregar.
export function useEmojiSet(style) {
  if (SETS[style] && !indexes[style]) loadEmojiSet(style);
  if (SETS[style] && !atlases[style] && !atlasFailed[style]) loadEmojiAtlas(style);
  return useSyncExternalStore(
    (cb) => { listeners.add(cb); return () => listeners.delete(cb); },
    () => version,
  );
}

// URL da imagem do emoji no tema, ou null (tema nativo, índice ainda
// carregando, ou emoji que esse tema não tem).
export function emojiImageUrl(emoji, style) {
  const set = SETS[style];
  const index = indexes[style];
  if (!set || !index || !emoji) return null;
  const file = index.get(emojiKey(emoji));
  return file ? `${set.base}${file}.svg` : null;
}

// ---------------------------------------------------------------------------
// Folha de emojis (sprite atlas) — "o emoji está carregando lentamente,
// corrija pra carregar instantaneamente".
//
// Antes cada emoji do seletor era uma imagem própria no CDN: ~1900 downloads
// e cada emoji mostrava primeiro o desenho do sistema e só trocava pro tema
// quando a imagem dele chegava. Agora cada tema tem UMA imagem com todos os
// emojis do seletor (scripts/emoji-atlas.mjs), servida pelo próprio site com
// hash no nome (cache de 1 ano). Ela é baixada assim que o app abre (ou na
// hora em que a pessoa troca de tema) e, depois disso, qualquer emoji do
// tema aparece no mesmo quadro — sem rede. Emoji que não está na folha
// (tons de pele, raros) continua usando a imagem avulsa de antes.
const ATLAS_FILES = import.meta.glob('../assets/emoji-atlas/*-atlas.{json,webp}', { query: '?url', import: 'default', eager: true });
const atlasUrl = (style, ext) => ATLAS_FILES[`../assets/emoji-atlas/${style}-atlas.${ext}`] || null;

const atlases = {}; // style -> { step, pad, cell, w, h, url, pos: Map(chave -> [x, y]) }
const atlasLoading = {};
const atlasFailed = {};

// Baixa e decodifica a folha do tema (uma vez por sessão). Também é chamado
// "de leve" ao passar o mouse sobre um tema nas configurações, pra que a
// troca já seja instantânea no clique.
export function loadEmojiAtlas(style) {
  if (!SETS[style] || atlases[style] || atlasLoading[style]) return atlasLoading[style] || Promise.resolve();
  const jsonUrl = atlasUrl(style, 'json');
  const imgUrl = atlasUrl(style, 'webp');
  if (!jsonUrl || !imgUrl) { atlasFailed[style] = true; return Promise.resolve(); }
  loadEmojiSet(style); // o índice das imagens avulsas vem junto (emoji fora da folha)
  atlasLoading[style] = Promise.all([
    fetch(jsonUrl).then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status))))),
    new Promise((resolve, reject) => {
      const img = new Image();
      img.decoding = 'async';
      img.onload = () => { (img.decode ? img.decode().catch(() => {}) : Promise.resolve()).then(() => resolve(img)); };
      img.onerror = reject;
      img.src = imgUrl;
    }),
  ]).then(([meta, img]) => {
    const step = meta.cell + meta.pad * 2;
    const pos = new Map();
    meta.keys.forEach((k, i) => pos.set(k, [(i % meta.cols) * step + meta.pad, Math.floor(i / meta.cols) * step + meta.pad]));
    atlases[style] = { cell: meta.cell, w: meta.width, h: meta.height, url: imgUrl, pos, img };
    delete atlasLoading[style];
    notify();
  }).catch(() => {
    // Sem a folha (offline etc.): fica com as imagens avulsas, como antes.
    delete atlasLoading[style];
    atlasFailed[style] = true;
    notify();
  });
  return atlasLoading[style];
}

// Estado da folha do tema: 'ready', 'loading' ou 'none' (sem folha/falhou).
export function emojiAtlasState(style) {
  if (atlases[style]) return 'ready';
  if (atlasFailed[style] || !SETS[style]) return 'none';
  return 'loading';
}

// Estilo CSS que desenha o emoji direto da folha (em "em", então vale pra
// qualquer tamanho de fonte), ou null se o emoji não está na folha.
export function emojiAtlasStyle(emoji, style) {
  const a = atlases[style];
  if (!a || !emoji) return null;
  const p = a.pos.get(emojiKey(emoji));
  if (!p) return null;
  const c = a.cell;
  return {
    backgroundImage: `url("${a.url}")`,
    backgroundSize: `${a.w / c}em ${a.h / c}em`,
    backgroundPosition: `${-p[0] / c}em ${-p[1] / c}em`,
  };
}

// Imagens avulsas que já carregaram uma vez nesta sessão: na próxima vez o
// emoji vai direto pra imagem, sem passar pelo desenho do sistema.
const loadedUrls = new Set();
export const markEmojiUrlLoaded = (url) => { if (url) loadedUrls.add(url); };
export const isEmojiUrlLoaded = (url) => !!url && loadedUrls.has(url);
