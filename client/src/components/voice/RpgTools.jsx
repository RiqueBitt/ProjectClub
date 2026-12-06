import { useEffect, useState } from 'react';
import { getBlackoutSheets, openBlackoutSession } from '../../api/endpoints';
import UserAvatar from '../UserAvatar.jsx';
import UiIcon from '../UiIcon.jsx';

// Ferramentas da mesa de RPG (nov/2026):
// - Compêndio: o site do BLACKOUT inteiro (poderes, trilhas, níveis, fichas)
//   num painel por cima da mesa, pra todo mundo consultar sem sair da call.
// - Fichas da mesa (quem está sentado): escolher a própria ficha (nome,
//   classe e PV da classe vão pro lugar) e ver as fichas dos aliados.

// Atributos e perícias do BLACKOUT (mesma ordem e cores dos cartões do site).
const ATRIBUTOS = [
  { nome: 'Coordenação', cor: '#ff9f1c', subs: ['Mira', 'Esquiva', 'Furtividade'] },
  { nome: 'Físico', cor: '#ff4d4d', subs: ['Força', 'Atletismo', 'Resistência'] },
  { nome: 'Intelecto', cor: '#4aa3ff', subs: ['Conhecimento', 'Tecnologia', 'Percepção'] },
  { nome: 'Social', cor: '#b57bff', subs: ['Persuasão', 'Intimidação', 'Enganação'] },
];
const dado = (v) => { const n = parseInt(String(v ?? '').replace(/\D/g, ''), 10); return [4, 6, 8, 10, 12, 20].includes(n) ? n : null; };

function FichaResumo({ f }) {
  if (!f) return <p className="rpg-tools-empty">Ainda não escolheu uma ficha no compêndio.</p>;
  const at = f.atributos || {};
  const pe = f.pericias || {};
  return (
    <div className="rpg-ficha" style={f._cor ? { '--cor': f._cor } : undefined}>
      <div className="rpg-ficha-head">
        <span className="rpg-ficha-ret">
          {f._img ? <img src={f._img} alt={`Ilustração de ${f._classe || f.nome || 'personagem'}`} loading="lazy" /> : <span aria-hidden="true">{(f.nome || '?').slice(0, 1).toUpperCase()}</span>}
        </span>
        <div className="rpg-ficha-id">
          <strong>{f.nome || 'Sem nome'}</strong>
          <span className="rpg-ficha-sub">{f._classe || 'Sem classe'}</span>
          <span className="rpg-ficha-tags">
            <b>Nível {f.mesaP?.lv || 1}</b>
            {f._pv ? <b className="pv">{f._pv} PV</b> : null}
          </span>
        </div>
      </div>
      <div className="rpg-attrs">
        {ATRIBUTOS.map((A) => (
          <section key={A.nome} className="rpg-attr" style={{ '--ac': A.cor }}>
            <header><span>{A.nome}</span><i>{dado(at[A.nome]) ? `D${dado(at[A.nome])}` : '—'}</i></header>
            <ul>
              {A.subs.map((sub) => {
                const d = dado(pe[`${A.nome}|${sub}`]);
                return <li key={sub}><i>{d ? `D${d}` : '—'}</i><span>{sub}</span></li>;
              })}
            </ul>
          </section>
        ))}
      </div>
    </div>
  );
}

function FichasDaMesa({ channelId, players, personOf, pinned }) {
  const [data, setData] = useState({});
  const key = players.filter(Boolean).join(',');
  useEffect(() => {
    let alive = true;
    key.split(',').filter(Boolean).forEach((uid) => {
      getBlackoutSheets(uid, channelId)
        .then((d) => { if (alive) setData((m) => ({ ...m, [uid]: d })); })
        .catch(() => { if (alive) setData((m) => ({ ...m, [uid]: { error: true } })); });
    });
    return () => { alive = false; };
  }, [channelId, key]);
  const seated = players.filter(Boolean);
  if (!seated.length) return <p className="rpg-tools-empty">Nenhum jogador sentado ainda.</p>;
  return (
    <div className="rpg-fichas">
      {seated.map((uid) => {
        const d = data[uid];
        const pin = pinned(uid);
        const atual = d?.fichas?.find((f) => f.id === (pin || d.atual)) || d?.fichas?.[0] || null;
        const u = personOf(uid) || { id: uid };
        return (
          <section key={uid} className="rpg-fichas-item">
            <header><UserAvatar user={u} size={24} /> <strong>{u.displayName || 'Jogador'}</strong>{d?.fichas?.length > 1 && <small>{d.fichas.length} fichas</small>}</header>
            {!d ? <p className="rpg-tools-empty">Carregando…</p> : d.error ? <p className="rpg-tools-empty">Não deu pra ver a ficha.</p> : <FichaResumo f={atual} />}
          </section>
        );
      })}
    </div>
  );
}

// O jogador escolhe qual das fichas dele vai pra mesa (nome, classe e PV).
function MinhaFicha({ myChar, onPick }) {
  const [d, setD] = useState(null);
  const [busy, setBusy] = useState(null);
  useEffect(() => { getBlackoutSheets('me').then(setD).catch(() => setD({ fichas: [] })); }, []);
  if (!d) return <p className="rpg-tools-empty">Carregando suas fichas…</p>;
  if (!d.fichas.length) return <p className="rpg-tools-empty">Você ainda não tem fichas. Crie uma no Compêndio (Personagem) e ela aparece aqui.</p>;
  return (
    <div className="rpg-pick">
      <strong className="rpg-pick-title">Sua ficha na mesa</strong>
      <div className="rpg-pick-list">
        {d.fichas.map((f) => (
          <button
            key={f.id} type="button" className={`rpg-pick-item${myChar?.fichaId === f.id ? ' on' : ''}`} disabled={busy === f.id}
            onClick={async () => { setBusy(f.id); await onPick(myChar?.fichaId === f.id ? null : f.id); setBusy(null); }}
          >
            <strong>{f.nome || 'Sem nome'}</strong>
            <small>{f._classe || 'Sem classe'} · Nv {f.mesaP?.lv || 1}{f._pv ? ` · ${f._pv} PV` : ''}</small>
          </button>
        ))}
      </div>
    </div>
  );
}

export default function RpgTools({ channelId, iAmMaster, seated, mySeat, myChar, players, personOf, onPick, charOf }) {
  const [open, setOpen] = useState(null); // 'compendio' | 'fichas' | null
  const [src, setSrc] = useState(null);
  const [err, setErr] = useState('');
  useEffect(() => {
    if (!open || src) return; // a sessão também libera as fotos das classes
    openBlackoutSession().then((d) => setSrc(d?.url || '/blackout/')).catch(() => setErr('Não deu pra abrir o compêndio.'));
  }, [open, src]);
  return (
    <>
      <div className="rpg-tools" role="toolbar" aria-label="Ferramentas da mesa">
        <button type="button" className={open === 'compendio' ? 'on' : ''} onClick={() => setOpen(open === 'compendio' ? null : 'compendio')}><UiIcon name="book" size={15} /> Compêndio</button>
        {seated && <button type="button" className={open === 'fichas' ? 'on' : ''} onClick={() => setOpen(open === 'fichas' ? null : 'fichas')}><UiIcon name="clipboard-list" size={15} /> Fichas da mesa</button>}
      </div>
      {open && (
        <div className={`rpg-drawer is-${open}`} role="dialog" aria-label={open === 'compendio' ? 'Compêndio BLACKOUT' : 'Fichas da mesa'}>
          <div className="rpg-drawer-head">
            <strong>{open === 'compendio' ? 'Compêndio BLACKOUT' : 'Fichas da mesa'}</strong>
            <button type="button" className="rpg-link" onClick={() => setOpen(null)}>Fechar</button>
          </div>
          {open === 'compendio'
            ? (err ? <p className="rpg-tools-empty">{err}</p> : src ? <iframe className="rpg-drawer-frame" src={src} title="Compêndio BLACKOUT" /> : <p className="rpg-tools-empty">Abrindo…</p>)
            : (
              <div className="rpg-fichas-wrap">
                {typeof mySeat === 'number' && mySeat >= 0 && <MinhaFicha myChar={myChar} onPick={onPick} />}
                <FichasDaMesa channelId={channelId} players={players} personOf={personOf} pinned={(uid) => charOf?.(uid)?.fichaId || null} />
              </div>
            )}
        </div>
      )}
    </>
  );
}
