// Quadradinho da call: o que a pessoa escolheu em Personalização de perfil
// (User.callTileStyle, JSON {bg, name}). Sem nada salvo = banner + nome com estilo.
export function callTilePref(person) {
  let p = null;
  try { p = person?.callTileStyle ? JSON.parse(person.callTileStyle) : null; } catch { p = null; }
  return { bg: ['banner', 'color', 'plain'].includes(p?.bg) ? p.bg : 'banner', name: p?.name !== false };
}
