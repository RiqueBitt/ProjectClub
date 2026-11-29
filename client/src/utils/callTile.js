// Quadradinho da call (Personalização → Exclusivo para assinantes).
// User.callTileStyle = JSON curto { b, n, f, r, d } (aceita o antigo { bg, name })
// e User.callTileImage = imagem escolhida. Campos:
//   bg    'banner' | 'image' (img = imagem escolhida) | 'color' | 'plain'
//   frame 'none' | 'glow' | 'neon' | 'gold'   (moldura do quadradinho)
//   ring  cor do contorno quando a pessoa fala (#rrggbb ou vazio = verde)
//   dim   escurece o fundo (true/false) pra o nome aparecer melhor
//   wave  cor das ondas que saem da foto quando a pessoa fala (separada do contorno)
// Quem não assina fica sempre com o "Simples".
export const isVipTier = (t) => t === 'SUBSCRIBER' || t === 'SUPER';

export function callTilePref(person) {
  let p = null;
  try { p = person?.callTileStyle ? JSON.parse(person.callTileStyle) : null; } catch { p = null; }
  if (p) p = { bg: p.b ?? p.bg, name: p.n ?? p.name, frame: p.f, ring: p.r, dim: p.d, wave: p.w };
  const name = p?.name !== false && p?.name !== 0;
  if (!isVipTier(person?.supporterTier)) return { bg: 'plain', img: null, name, frame: 'none', ring: '', dim: false, wave: '' };
  const img = typeof person?.callTileImage === 'string' && /^(https?:\/\/|\/)/.test(person.callTileImage) ? person.callTileImage : null;
  let bg = ['banner', 'image', 'color', 'plain'].includes(p?.bg) ? p.bg : 'banner';
  if (bg === 'image' && !img) bg = 'banner';
  return {
    bg, img, name,
    frame: ['none', 'glow', 'neon', 'gold'].includes(p?.frame) ? p.frame : 'none',
    ring: /^#[0-9a-f]{6}$/i.test(p?.ring || '') ? p.ring : '',
    dim: !!p?.dim,
    wave: /^#[0-9a-f]{6}$/i.test(p?.wave || '') ? p.wave : '',
  };
}
