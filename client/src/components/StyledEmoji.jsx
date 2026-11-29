import { useEffect, useRef, useState } from 'react';
import { useStore } from '../store/useStore';
import { emojiAtlasState, emojiAtlasStyle, emojiImageUrl, isEmojiUrlLoaded, markEmojiUrlLoaded, useEmojiSet } from '../utils/emojiStyle';
import '../styles/styled-emoji.css';

// Item pedido: "5 variantes de visual dos meus emoji" — usado no lugar
// de {emoji} puro em qualquer lugar que precisa respeitar o estilo
// escolhido pela pessoa.
//
// BUG CORRIGIDO ("tem tema de emoji que não tem os emojis do tema...
// fica com a imagem corrompida"): alguns emojis raros/recentes não
// existem em todos os conjuntos (Fluent e OpenMoji, em especial, têm
// cobertura incompleta) — a imagem falha ao carregar. Só trocar pro
// texto DEPOIS do erro (onError) deixava o ícone de "imagem quebrada"
// do próprio navegador aparecer por um instante antes disso. Agora
// mostra o texto normal (como se já fosse o resultado final) desde o
// início, e só troca pra imagem quando ela realmente confirma que
// carregou (onLoad) — nunca existe uma janela de tempo em que um
// ícone quebrado pode aparecer na tela.
//
// BUG CORRIGIDO ("o menu de emoji/figurinha tá travando meu PC,
// carregando tudo de uma vez"): o seletor de emoji lista ~1900 emojis
// unicode de uma vez (rolagem contínua, não paginada) — cada um deles
// virando um StyledEmoji tentava baixar sua própria imagem de um CDN
// externo IMEDIATAMENTE ao montar, mesmo os milhares que estão bem
// fora da parte visível da tela. Isso significa ~1900 downloads
// simultâneos de rede toda vez que o seletor abre com qualquer estilo
// diferente de "Padrão do sistema" — exatamente o tipo de coisa que
// trava a máquina. Corrigido com IntersectionObserver: só começa a
// baixar a imagem quando o emoji realmente entra (ou chega perto de
// entrar) na área visível da tela, soltando o observador assim que
// isso acontece uma vez (não precisa ficar observando pra sempre).
// UM IntersectionObserver só pra todos os emojis (antes era um por emoji:
// ~1900 observadores criados toda vez que o seletor abria).
let sharedObserver = null;
const visibleCallbacks = new WeakMap();
function watchVisible(el, onVisible) {
  if (typeof IntersectionObserver === 'undefined') { onVisible(); return () => {}; }
  if (!sharedObserver) {
    sharedObserver = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        const cb = visibleCallbacks.get(entry.target);
        sharedObserver.unobserve(entry.target);
        visibleCallbacks.delete(entry.target);
        cb?.();
      }
    }, { rootMargin: '200px' }); // começa um pouco antes de entrar na tela, pra rolagem ficar suave
  }
  visibleCallbacks.set(el, onVisible);
  sharedObserver.observe(el);
  return () => { visibleCallbacks.delete(el); sharedObserver?.unobserve(el); };
}

// Emoji acima disso (px) usa a imagem avulsa (SVG nítido em qualquer
// tamanho); até isso, a folha de 48px fica perfeita mesmo em tela 2x.
const ATLAS_MAX_SIZE = 40;

export default function StyledEmoji({ emoji, size, className }) {
  const style = useStore((s) => s.emojiStyle);
  useEmojiSet(style); // carrega o índice + a folha do tema e re-renderiza quando chegam
  const sizeStyle = size ? { fontSize: size } : undefined;
  if (style === 'native' || !emoji) return <span className={className} style={sizeStyle}>{emoji}</span>;

  const big = typeof size === 'number' && size > ATLAS_MAX_SIZE;
  if (!big) {
    // Caminho rápido: o emoji sai direto da folha do tema, já baixada — no
    // mesmo quadro, sem rede. O texto continua dentro (transparente) pra
    // copiar/selecionar a mensagem continuar trazendo o emoji de verdade.
    const atlas = emojiAtlasStyle(emoji, style);
    if (atlas) {
      return (
        <span role="img" aria-label={emoji} className={`styled-emoji styled-emoji-atlas ${className || ''}`} style={size ? { ...atlas, fontSize: size } : atlas}>
          {emoji}
        </span>
      );
    }
    // A folha ainda está chegando (só acontece logo ao abrir o app ou ao
    // trocar de tema): espera ela em vez de disparar um download por emoji.
    if (emojiAtlasState(style) === 'loading') return <span className={className} style={sizeStyle}>{emoji}</span>;
  }
  return <ImageEmoji emoji={emoji} size={size} className={className} style={style} />;
}

// Emoji fora da folha (tons de pele, raros) ou grande: imagem avulsa do CDN.
function ImageEmoji({ emoji, size, className, style }) {
  const url = emojiImageUrl(emoji, style);
  const [loaded, setLoaded] = useState(() => isEmojiUrlLoaded(url));
  const [failed, setFailed] = useState(false);
  const [inView, setInView] = useState(false);
  const ref = useRef(null);

  // Reseta ao trocar de emoji/estilo — sem isso, uma instância de
  // componente reaproveitada pra outro emoji ficaria presa no estado
  // (loaded/failed) do emoji anterior até a próxima falha/sucesso.
  useEffect(() => { setLoaded(isEmojiUrlLoaded(url)); setFailed(false); }, [url]);

  useEffect(() => {
    if (!url || loaded || inView || !ref.current) return undefined;
    return watchVisible(ref.current, () => setInView(true));
  }, [url, loaded, inView]);

  if (!url || failed || !loaded) {
    return (
      <span ref={ref} className={className} style={size ? { fontSize: size } : undefined}>
        {emoji}
        {url && !failed && inView && (
          <img src={url} alt="" draggable={false} style={{ position: 'absolute', width: 0, height: 0, opacity: 0, pointerEvents: 'none' }} onLoad={() => { markEmojiUrlLoaded(url); setLoaded(true); }} onError={() => setFailed(true)} />
        )}
      </span>
    );
  }

  const dimension = size ?? '1em';
  return (
    <img
      src={url} alt={emoji} draggable={false}
      className={`styled-emoji ${className || ''}`}
      style={{ width: dimension, height: dimension, verticalAlign: 'middle' }}
      onError={() => setFailed(true)}
    />
  );
}
