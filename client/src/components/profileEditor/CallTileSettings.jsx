import { useState } from 'react';
import { setCallTile, uploadCallTileImage } from '../../api/endpoints';
import UserAvatar from '../UserAvatar.jsx';
import { hasCustomNameStyle, nameStyleClassName, nameStyleProps } from '../../utils/nameStyle';
import { proxyImage } from '../../utils/imageProxy';
import { callTilePref } from '../../utils/callTile';

// Personalização → Exclusivo para assinantes → "Quadradinho da call": o seu
// cartão quando você está numa chamada (fundo, imagem, moldura, cor ao falar,
// nome). Quem não assina fica com o "Simples" (utils/callTile.js).
const BG = [
  { id: 'banner', label: 'Banner', hint: 'O banner do seu perfil no fundo' },
  { id: 'image', label: 'Imagem minha', hint: 'Uma imagem ou GIF que você escolher' },
  { id: 'color', label: 'Cor do perfil', hint: 'Um brilho na sua cor' },
  { id: 'plain', label: 'Simples', hint: 'Fundo neutro' },
];
const FRAMES = [
  { id: 'none', label: 'Nenhuma' },
  { id: 'glow', label: 'Brilho' },
  { id: 'neon', label: 'Neon' },
  { id: 'gold', label: 'Dourada' },
];

// Cor de cada moldura quando a pessoa não escolheu outra (pro seletor de cor).
const FRAME_DEFAULT = { glow: '#9aa6ff', neon: '#3cf0ff', gold: '#f5c542', none: '#ffffff' };

export default function CallTileSettings({ user, setUser }) {
  const pref = callTilePref(user);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const run = async (fn) => {
    setBusy(true); setErr('');
    try { const r = await fn(); setUser?.(r.user); }
    catch (e) { setErr(e?.response?.data?.error || 'Não foi possível salvar.'); }
    finally { setBusy(false); }
  };
  const save = (patch) => run(() => setCallTile({ bg: pref.bg, name: pref.name, frame: pref.frame, ring: '', dim: pref.dim, wave: pref.wave, frameColor: pref.frameColor, ...patch }));
  const pickImage = (file) => run(() => uploadCallTileImage(file));
  const bgUrl = pref.bg === 'image' ? pref.img : pref.bg === 'banner' ? user?.bannerUrl : null;
  const banner = bgUrl ? proxyImage(bgUrl) : null;
  const styled = pref.name && hasCustomNameStyle(user);
  const color = pref.bg === 'plain' ? '#2b2d31' : (user?.profileColor || '#1877F2');
  return (
    <div className="settings-block ctile">
      <h4>Quadradinho da call</h4>
      <p className="dim">Como o seu cartão aparece pra todo mundo quando você está numa chamada de voz.</p>
      <div className="ctile-row">
        <div
          className={`ctile-preview${banner ? ' has-banner' : ''}${pref.dim && banner ? ' is-dimmed' : ''} ctile-f-${pref.frame}${pref.frameColor && pref.frame !== 'none' ? ' has-frame-color' : ''}`}
          style={{ '--ct-color': color, ...(pref.ring ? { '--ct-ring': pref.ring } : {}), ...(pref.frameColor ? { '--ct-frame': pref.frameColor } : {}), ...(banner ? { '--ct-banner': `url(${JSON.stringify(banner)})` } : {}) }}
          aria-label="Prévia do quadradinho"
        >
          <UserAvatar user={user} size={56} />
          <span className={`ctile-name ${styled ? nameStyleClassName(user, { fullEffect: true }) : ''}`} style={styled ? nameStyleProps(user, { fullEffect: true }) : undefined}>{user?.displayName}</span>
        </div>
        <div className="ctile-opts">
          <span className="ctile-label">Fundo</span>
          <div className="ctile-chips" role="radiogroup" aria-label="Fundo">
            {BG.map((o) => (
              <button key={o.id} type="button" role="radio" aria-checked={pref.bg === o.id} disabled={busy || (o.id === 'image' && !pref.img)}
                className={`ctile-chip${pref.bg === o.id ? ' is-on' : ''}`} onClick={() => save({ bg: o.id })} title={o.id === 'image' && !pref.img ? 'Envie uma imagem primeiro' : o.hint}>
                {o.label}
              </button>
            ))}
          </div>
          <label className={`btn-secondary ctile-upload${busy ? ' is-busy' : ''}`}>
            {pref.img ? 'Trocar a minha imagem' : 'Enviar uma imagem ou GIF'}
            <input type="file" accept="image/png,image/jpeg,image/webp,image/gif" hidden disabled={busy} onChange={(e) => { const f = e.target.files[0]; if (f) pickImage(f); e.target.value = ''; }} />
          </label>
          {pref.bg === 'banner' && !user?.bannerUrl && <span className="dim ctile-note">Você ainda não tem banner: vai aparecer a cor do perfil.</span>}
          <span className="ctile-label">Moldura</span>
          <div className="ctile-chips" role="radiogroup" aria-label="Moldura">
            {FRAMES.map((o) => (
              <button key={o.id} type="button" role="radio" aria-checked={pref.frame === o.id} disabled={busy}
                className={`ctile-chip${pref.frame === o.id ? ' is-on' : ''}`} onClick={() => save({ frame: o.id })}>{o.label}</button>
            ))}
          </div>
          {pref.frame !== 'none' && (
            <div className="ctile-ring">
              <span className="ctile-frame-dot" style={{ '--ct-frame': pref.frameColor || FRAME_DEFAULT[pref.frame] }} aria-hidden="true" />
              <span className="ctile-sublabel">Cor da moldura</span>
              <input type="color" value={pref.frameColor || FRAME_DEFAULT[pref.frame]} disabled={busy} onChange={(e) => save({ frameColor: e.target.value })} aria-label="Cor da moldura" />
              {pref.frameColor && <button type="button" className="btn-link" disabled={busy} onClick={() => save({ frameColor: '' })}>Cor original</button>}
            </div>
          )}
          <span className="ctile-label">Cor quando você fala</span>
          <span className="dim ctile-note">O contorno e as ondas da foto. Com moldura, é a própria moldura que acende.</span>
          <div className="ctile-ring">
            <span className="ctile-wave-demo" style={{ '--ct-wave': pref.wave || '#23a55a' }} aria-hidden="true"><i /><i /></span>
            <input type="color" value={pref.wave || '#23a55a'} disabled={busy} onChange={(e) => save({ wave: e.target.value })} aria-label="Cor quando você fala" />
            {pref.wave && <button type="button" className="btn-link" disabled={busy} onClick={() => save({ wave: '' })}>Voltar pro verde</button>}
          </div>
          <label className="ctile-toggle">
            <input type="checkbox" checked={pref.dim} disabled={busy} onChange={(e) => save({ dim: e.target.checked })} />
            Escurecer a imagem de fundo (o nome aparece melhor)
          </label>
          <label className="ctile-toggle">
            <input type="checkbox" checked={pref.name} disabled={busy} onChange={(e) => save({ name: e.target.checked })} />
            Mostrar o nome com fonte e efeito personalizados
          </label>
          {err && <span className="ctile-err" role="alert">{err}</span>}
        </div>
      </div>
    </div>
  );
}
