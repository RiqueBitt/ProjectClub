import { useEffect, useState } from 'react';
import { applyWardrobe, clearWardrobe, getWardrobe, renameWardrobe, saveWardrobe } from '../../api/endpoints';
import UserAvatar from '../UserAvatar.jsx';
import { hasCustomNameStyle, nameStyleClassName, nameStyleProps } from '../../utils/nameStyle';
import { proxyImage } from '../../utils/imageProxy';

// Armário (Personalização → Exclusivo para assinantes): 6 gavetas, cada uma
// guarda uma aparência inteira do perfil (foto, banners, bio, cores, fonte,
// efeito do nome, estilo, decoração, pingente, placa, quadradinho da call).
// "Vestir" troca tudo de uma vez. Servidor: wardrobe em userController.js.
export default function WardrobeSettings({ user, setUser, locked }) {
  const [state, setState] = useState({ slots: 6, items: [] });
  const [busy, setBusy] = useState(0); // gaveta trabalhando
  const [msg, setMsg] = useState(null); // { slot, text, bad? }
  const [editing, setEditing] = useState(null); // { slot, name }

  useEffect(() => {
    if (locked) return;
    getWardrobe().then(setState).catch(() => {});
  }, [locked]);

  const bySlot = new Map(state.items.map((i) => [i.slot, i]));
  const run = async (slot, fn, ok) => {
    setBusy(slot); setMsg(null);
    try { const r = await fn(); setMsg(ok ? { slot, text: typeof ok === 'function' ? ok(r) : ok } : null); return r; }
    catch (e) { setMsg({ slot, text: e?.response?.data?.error || 'Não deu certo.', bad: true }); return null; }
    finally { setBusy(0); }
  };
  const upsert = (item) => setState((s) => ({ ...s, items: [...s.items.filter((i) => i.slot !== item.slot), item].sort((a, b) => a.slot - b.slot) }));

  const guardar = (slot, nome) => run(slot, () => saveWardrobe(slot, nome).then((r) => { upsert(r.item); return r; }), 'Visual atual guardado aqui.');
  const vestir = (slot) => run(slot, () => applyWardrobe(slot).then((r) => { setUser?.(r.user); return r; }), (r) => (r?.skipped?.length
    ? `Vestido! Ficou de fora (você não tem mais): ${r.skipped.join(', ')}.`
    : 'Vestido! Seu perfil já está com esse visual.'));
  const esvaziar = (slot) => {
    if (!window.confirm('Esvaziar esta gaveta? O visual guardado nela some (o seu perfil atual não muda).')) return;
    run(slot, () => clearWardrobe(slot).then((r) => { setState((s) => ({ ...s, items: s.items.filter((i) => i.slot !== slot) })); return r; }));
  };
  const renomear = (slot, name) => run(slot, () => renameWardrobe(slot, name).then((r) => { upsert({ ...bySlot.get(slot), name: r.name }); setEditing(null); return r; }));

  return (
    <div className="settings-block wardrobe">
      <h4>Armário</h4>
      <p className="dim">Guarde até {state.slots} visuais do seu perfil — foto, banner, bio, cores, fonte e efeito do nome, estilo, decoração, pingente, placa e quadradinho da call — e troque entre eles com um clique.</p>
      <div className="wardrobe-grid">
        {Array.from({ length: state.slots }, (_, i) => i + 1).map((slot) => {
          const it = bySlot.get(slot);
          const p = it?.preview;
          const person = p ? { ...p, id: user?.id, displayName: user?.displayName, username: user?.username } : null;
          const styled = person && hasCustomNameStyle(person);
          const isBusy = busy === slot;
          return (
            <div key={slot} className={`wardrobe-slot${it ? ' is-full' : ''}${isBusy ? ' is-busy' : ''}`}>
              {it ? (
                <>
                  <div className="wardrobe-card" style={{ '--wd-color': p.profileColor || 'var(--brand)', ...(p.bannerUrl ? { '--wd-banner': `url(${JSON.stringify(proxyImage(p.bannerUrl))})` } : {}) }}>
                    <span className="wardrobe-banner" />
                    <span className="wardrobe-avatar"><UserAvatar user={person} size={44} /></span>
                    <span className={`wardrobe-name ${styled ? nameStyleClassName(person) : ''}`} style={styled ? nameStyleProps(person) : undefined}>{user?.displayName}</span>
                  </div>
                  {editing?.slot === slot ? (
                    <form className="wardrobe-rename" onSubmit={(e) => { e.preventDefault(); renomear(slot, editing.name); }}>
                      <input autoFocus maxLength={40} value={editing.name} onChange={(e) => setEditing({ slot, name: e.target.value })} aria-label="Nome do visual" />
                      <button type="submit" className="btn-link" disabled={isBusy || !editing.name.trim()}>OK</button>
                    </form>
                  ) : (
                    <button type="button" className="wardrobe-title" title="Renomear" onClick={() => setEditing({ slot, name: it.name })}>{it.name}</button>
                  )}
                  <div className="wardrobe-actions">
                    <button type="button" className="btn-primary" disabled={locked || isBusy} onClick={() => vestir(slot)}>Vestir</button>
                    <button type="button" className="btn-secondary" disabled={locked || isBusy} onClick={() => guardar(slot, it.name)} title="Trocar pelo visual que você está usando agora">Atualizar</button>
                    <button type="button" className="btn-link danger" disabled={locked || isBusy} onClick={() => esvaziar(slot)} aria-label="Esvaziar gaveta">Esvaziar</button>
                  </div>
                </>
              ) : (
                <button type="button" className="wardrobe-empty" disabled={locked || isBusy} onClick={() => guardar(slot, `Visual ${slot}`)}>
                  <span aria-hidden="true">+</span>
                  <b>Gaveta {slot}</b>
                  <small>Guardar o visual atual</small>
                </button>
              )}
              {msg?.slot === slot && <span className={`wardrobe-msg${msg.bad ? ' bad' : ''}`} role="status">{msg.text}</span>}
            </div>
          );
        })}
      </div>
    </div>
  );
}
