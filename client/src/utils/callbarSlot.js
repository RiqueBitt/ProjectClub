// Lugar da barra "Conectado por voz" (dez/2026, revisão de UI/UX): ela fica
// no rodapé da lista de canais, logo acima do seu perfil, como no Discord.
// A ChannelSidebar marca o lugar (CallBarSlot) e o MainApp desenha a CallBar
// lá dentro por portal. Em tela sem lista de canais (Central, DMs, celular)
// não tem lugar marcado e a barra fica onde sempre ficou.
import { useSyncExternalStore } from 'react';

let el = null;
const subs = new Set();

export function setCallbarSlot(node) {
  if (node === el) return;
  el = node;
  subs.forEach((fn) => fn());
}

export function useCallbarSlot() {
  return useSyncExternalStore((fn) => { subs.add(fn); return () => subs.delete(fn); }, () => el, () => null);
}
