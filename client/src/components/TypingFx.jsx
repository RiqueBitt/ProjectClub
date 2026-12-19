// Indicador de digitação de Assinante (dez/2026): os 3 emojis que a pessoa
// escolheu no lugar dos pontinhos, com a animação dela. Usado no chat
// (ChatWindow, linha do "digitando…") e na prévia das Configurações.
// fx = { e: [{u} | {i, n}] x3, a: 'none'|'bounce'|'wave'|'pulse'|'shake'|'spin', t }
import { proxyImage, sizedMedia } from '../utils/imageProxy';
import StyledEmoji from './StyledEmoji.jsx';
import '../styles/typing-fx.css';

export function TypingFxEmoji({ emoji, size = 16 }) {
  if (!emoji) return null;
  if (emoji.i) return <img src={sizedMedia(proxyImage(emoji.i), 32)} alt={`:${emoji.n}:`} width={size} height={size} draggable="false" />;
  return <StyledEmoji emoji={emoji.u} size={size} />;
}

export default function TypingFx({ fx, size = 16, className = '' }) {
  if (!fx?.e?.length) return null;
  return (
    <span className={`typing-fx anim-${fx.a || 'none'} ${className}`} aria-hidden="true" style={{ '--tfx-size': `${size}px` }}>
      {fx.e.slice(0, 3).map((e, i) => <span key={i} className="typing-fx-emoji" style={{ '--i': i }}><TypingFxEmoji emoji={e} size={size} /></span>)}
    </span>
  );
}
