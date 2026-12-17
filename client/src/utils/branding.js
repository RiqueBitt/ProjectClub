// Marca do Project Club escolhida pelo fundador (server/src/services/branding.js):
// logo grande da Central, ícone do site e ícone do Android. Baixa uma vez ao
// abrir o app (main.jsx), troca o ícone da aba e avisa quem estiver ouvindo
// (useBranding). Mudança ao vivo chega pelo socket ("branding:update").
import { useEffect, useState } from 'react';
import { api } from '../api/client';
import { proxyImage } from './imageProxy';

let current = { logoUrl: null, iconUrl: null, androidIconUrl: null, updatedAt: null };
const listeners = new Set();

const DEFAULT_ICON = '/icon.png';

function applyFavicon(iconUrl) {
  if (typeof document === 'undefined') return;
  const href = iconUrl ? proxyImage(iconUrl) : DEFAULT_ICON;
  for (const rel of ['icon', 'apple-touch-icon']) {
    let link = document.head.querySelector(`link[rel="${rel}"]`);
    if (!link) { link = document.createElement('link'); link.rel = rel; document.head.appendChild(link); }
    if (link.getAttribute('href') !== href) {
      link.setAttribute('href', href);
      if (iconUrl) link.removeAttribute('type'); else link.setAttribute('type', 'image/png');
    }
  }
}

export function setBranding(data) {
  if (!data || typeof data !== 'object') return;
  current = { ...current, ...data };
  applyFavicon(current.iconUrl);
  for (const fn of listeners) fn(current);
}

export function getBranding() { return current; }

export async function loadBranding() {
  try {
    const { data } = await api.get('/branding');
    setBranding(data);
  } catch { /* sem rede ou servidor antigo: fica o padrão */ }
}

export function useBranding() {
  const [b, setB] = useState(current);
  useEffect(() => {
    listeners.add(setB);
    setB(current);
    return () => { listeners.delete(setB); };
  }, []);
  return b;
}
