import { useEffect, useState } from 'react';
import { api } from '../../api/client';
import { Ico } from '../../pages/gamehub/shared.jsx';
import UiIcon from '../UiIcon.jsx';
import '../../styles/jogos-hub.css';

// Destaque do BLACKOUT (RPG do clube): abrir mesa, compêndio e as suas mesas.
export default function BlackoutFeature({ navigate }) {
  const [mesas, setMesas] = useState(null);
  useEffect(() => {
    let alive = true;
    api.get('/blackout/mesas').then((r) => { if (alive) setMesas(r.data?.mesas || []); }).catch(() => { if (alive) setMesas([]); });
    return () => { alive = false; };
  }, []);
  return (
    <section className="jh-bo" aria-labelledby="jh-bo-h">
      <span className="jh-bo-art" aria-hidden="true"><Ico name="dice" size={230} /></span>
      <div className="jh-bo-main">
        <span className="jh-bo-kicker">RPG do Project Club</span>
        <h2 className="jh-bo-title" id="jh-bo-h">BLACKOUT</h2>
        <p className="jh-bo-sub">Fantasia urbana no Brasil depois do Apagão. Crie seu personagem, abra uma mesa e jogue com os amigos.</p>
        <ul className="jh-bo-feats">
          <li><UiIcon name="map" size={15} /> Mesa em 3D ou 2D, com tokens e neblina</li>
          <li><UiIcon name="script" size={15} /> Fichas com trilhas, poderes e level up</li>
          <li><UiIcon name="dice" size={15} /> Dois dados, dificuldade, estresse e a roleta</li>
          <li><UiIcon name="microphone" size={15} /> Voz e câmera com quem você convidar</li>
        </ul>
        <div className="jh-bo-cta">
          <button type="button" className="jh-bo-btn is-pri" onClick={() => navigate('/compendio-blackout?mesa=1')}>Abrir uma mesa</button>
          <button type="button" className="jh-bo-btn" onClick={() => navigate('/compendio-blackout')}>Ver o compêndio</button>
        </div>
      </div>
      <div className="jh-bo-side">
        <h3>Suas mesas</h3>
        {!mesas && <p className="jh-bo-dim">Carregando…</p>}
        {mesas && !mesas.length && <p className="jh-bo-dim">Nenhuma mesa ainda. Abra uma e convide a galera, ou espere um convite no privado.</p>}
        {(mesas || []).slice(0, 4).map((m) => (
          <button key={m.id} type="button" className="jh-bo-mesa" onClick={() => navigate(`/mesa/${m.id}`)}>
            <strong>{m.name}</strong>
            <small>{m.isMaster ? 'Você é o mestre' : 'Convidado'} · {m.members.length} na mesa</small>
          </button>
        ))}
      </div>
    </section>
  );
}

