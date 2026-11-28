import { useState } from 'react';
import { setCallTile } from '../../api/endpoints';
import UserAvatar from '../UserAvatar.jsx';
import { hasCustomNameStyle, nameStyleClassName, nameStyleProps } from '../../utils/nameStyle';
import { proxyImage } from '../../utils/imageProxy';
import { callTilePref } from '../../utils/callTile';

// Personalização de perfil → "Quadradinho da call": o que aparece no seu
// cartão quando você está numa chamada (fundo e nome).
const BG = [
  { id: 'banner', label: 'Banner', hint: 'Seu banner no fundo' },
  { id: 'color', label: 'Cor do perfil', hint: 'Um brilho na sua cor' },
  { id: 'plain', label: 'Simples', hint: 'Fundo neutro' },
];

export default function CallTileSettings({ user, setUser }) {
  const pref = callTilePref(user);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const save = async (patch) => {
    setBusy(true); setErr('');
    try { const r = await setCallTile({ ...pref, ...patch }); setUser?.(r.user); }
    catch { setErr('Não foi possível salvar.'); }
    finally { setBusy(false); }
  };
  const banner = pref.bg === 'banner' && user?.bannerUrl ? proxyImage(user.bannerUrl) : null;
  const styled = pref.name && hasCustomNameStyle(user);
  const color = pref.bg === 'plain' ? '#2b2d31' : (user?.profileColor || '#1877F2');
  return (
    <div className="settings-block ctile">
      <h4>Quadradinho da call</h4>
      <p className="dim">Como o seu cartão aparece pra todo mundo quando você está numa chamada de voz.</p>
      <div className="ctile-row">
        <div
          className={`ctile-preview${banner ? ' has-banner' : ''}`}
          style={{ '--ct-color': color, ...(banner ? { '--ct-banner': `url(${JSON.stringify(banner)})` } : {}) }}
          aria-label="Prévia do quadradinho"
        >
          <UserAvatar user={user} size={56} />
          <span className={`ctile-name ${styled ? nameStyleClassName(user, { fullEffect: true }) : ''}`} style={styled ? nameStyleProps(user, { fullEffect: true }) : undefined}>{user?.displayName}</span>
        </div>
        <div className="ctile-opts">
          <span className="ctile-label">Fundo</span>
          <div className="ctile-chips" role="radiogroup" aria-label="Fundo">
            {BG.map((o) => (
              <button key={o.id} type="button" role="radio" aria-checked={pref.bg === o.id} disabled={busy}
                className={`ctile-chip${pref.bg === o.id ? ' is-on' : ''}`} onClick={() => save({ bg: o.id })} title={o.hint}>
                {o.label}
              </button>
            ))}
          </div>
          {pref.bg === 'banner' && !user?.bannerUrl && <span className="dim ctile-note">Você ainda não tem banner: vai aparecer a cor do perfil.</span>}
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
