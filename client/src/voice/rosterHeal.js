// Lista de quem está em cada call (barra lateral, prévia do canal): regras
// do "conserto sozinho". Só funções puras — quem liga é o VoiceContext.
//
// BUG CORRIGIDO ("saí da call e continuo aparecendo nela, com o tempo
// contando"): a tela dependia 100% de um aviso do servidor chegar, na ordem
// certa. Se ele se perdia (ou se o servidor ainda achava que a pessoa
// estava lá), o fantasma ficava até recarregar. Agora o próprio app:
//   1. me tira da lista na hora em que eu saio;
//   2. avisa o servidor quando me vê numa call em que este aparelho não
//      está (voice:not-here — o servidor só tira se a vaga for desta conexão);
//   3. pede o retrato completo de vez em quando e ao voltar pra janela.

// Tira uma pessoa da lista de um canal. Devolve a lista nova e se o canal
// ficou vazio (aí o tempo da call também some).
export function dropFromRoster(roster, channelId, userId) {
  const list = roster?.[channelId];
  const me = String(userId ?? '');
  if (!me || !Array.isArray(list) || !list.some((p) => String(p?.userId) === me)) {
    return { roster: roster || {}, emptied: false, changed: false };
  }
  const next = list.filter((p) => String(p?.userId) !== me);
  return { roster: { ...roster, [channelId]: next }, emptied: next.length === 0, changed: true };
}

// Canais em que EU apareço na lista sem este aparelho estar na call (nem
// entrando nela). Avisa uma vez por aparição: se eu continuar na lista é
// porque estou na call por outro aparelho (o servidor ignora o aviso) — não
// repete até eu sumir e aparecer de novo.
//   told = Set dos canais já avisados. Devolve { tell: [canais], told: Set novo }.
export function ghostChannelsOfMe({ roster, myId, activeChannelId = null, joiningChannelId = null, told = new Set() } = {}) {
  const me = String(myId ?? '');
  const tell = [];
  const nextTold = new Set();
  if (!me || !roster) return { tell, told: nextTold };
  for (const [channelId, list] of Object.entries(roster)) {
    if (!Array.isArray(list) || !list.some((p) => String(p?.userId) === me)) continue;
    if (channelId === activeChannelId || channelId === joiningChannelId) continue;
    if (!told.has(channelId)) tell.push(channelId);
    nextTold.add(channelId);
  }
  return { tell, told: nextTold };
}

export const ROSTER_RESYNC_MS = 2 * 60 * 1000; // retrato periódico, com a janela à vista
export const ROSTER_RESYNC_MIN_GAP_MS = 30 * 1000; // ao voltar pra janela: no máximo 1 a cada 30s
export const ROSTER_AFTER_LEAVE_MS = 1500; // retrato de confirmação depois que eu saio

// Pode pedir o retrato agora? (conectado, janela visível quando exigido, e
// respeitando o intervalo mínimo)
export function canResyncNow({ connected, visible = true, requireVisible = true, lastAt = 0, now = Date.now(), minGapMs = ROSTER_RESYNC_MIN_GAP_MS } = {}) {
  if (!connected) return false;
  if (requireVisible && !visible) return false;
  return now - lastAt >= minGapMs;
}
