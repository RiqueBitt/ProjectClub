import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext.jsx';
import { useVoice } from '../context/VoiceContext.jsx';
import UserAvatar from '../components/UserAvatar.jsx';
import BlackoutMesa from '../components/voice/BlackoutMesa.jsx';
import '../styles/mesa-page.css';

// Mesa do BLACKOUT (/mesa/<id>), aberta pelo site do compêndio.
// A tela inteira é a Mesa do site; embaixo fica só a barra da chamada
// (voz e câmera — sem compartilhar tela). Quem abriu é o mestre e convida
// amigos (convite no privado). A câmera de cada um aparece no lugar da arte
// da classe, na aba Grupo. Servidor: services/blackoutTables.js.
function InviteModal({ mesa, onClose, onDone }) {
  const [amigos, setAmigos] = useState(null);
  const [pick, setPick] = useState(() => new Set());
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const inMesa = useMemo(() => new Set(mesa.members.map((m) => m.id)), [mesa]);
  useEffect(() => {
    api.get(`/blackout/mesas/${mesa.id}/amigos`).then((r) => setAmigos(r.data.amigos || [])).catch(() => setErr('Não deu pra carregar seus amigos.'));
  }, [mesa.id]);
  const toggle = (id) => setPick((p) => { const n = new Set(p); if (n.has(id)) n.delete(id); else n.add(id); return n; });
  const send = async () => {
    setBusy(true); setErr('');
    try {
      const r = await api.post(`/blackout/mesas/${mesa.id}/convidar`, { userIds: [...pick] });
      onDone(r.data);
    } catch (e) {
      setErr(e.response?.data?.error || 'Não deu pra mandar os convites.');
    } finally { setBusy(false); }
  };
  return (
    <div className="mesa-modal-bg" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="mesa-modal" role="dialog" aria-modal="true" aria-label="Convidar amigos">
        <h2>Convidar amigos pra mesa</h2>
        <p>Quem você escolher recebe o convite no privado e já pode entrar na mesa <strong>{mesa.name}</strong>.</p>
        {err && <p className="mesa-err" role="alert">{err}</p>}
        <div className="mesa-amigos">
          {!amigos && !err && <p className="mesa-dim">Carregando…</p>}
          {amigos && !amigos.length && <p className="mesa-dim">Você ainda não tem amigos no Project Club.</p>}
          {(amigos || []).map((a) => {
            const ja = inMesa.has(a.id);
            return (
              <label key={a.id} className={`mesa-amigo${ja ? ' is-in' : ''}${pick.has(a.id) ? ' is-on' : ''}`}>
                <input type="checkbox" disabled={ja} checked={ja || pick.has(a.id)} onChange={() => toggle(a.id)} />
                <UserAvatar user={a} size={32} />
                <span className="mesa-amigo-n"><strong>{a.displayName || a.username}</strong>{a.username && <small>@{a.username}</small>}</span>
                {ja && <span className="mesa-tag">Na mesa</span>}
              </label>
            );
          })}
        </div>
        <div className="mesa-modal-ac">
          <button type="button" className="mesa-bt" onClick={onClose}>Agora não</button>
          <button type="button" className="mesa-bt is-pri" disabled={busy || !pick.size} onClick={send}>{busy ? 'Enviando…' : `Convidar${pick.size ? ` (${pick.size})` : ''}`}</button>
        </div>
      </div>
    </div>
  );
}

export default function MesaPage() {
  const { id } = useParams();
  const [qs, setQs] = useSearchParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const voice = useVoice();
  const [mesa, setMesa] = useState(null);
  const [err, setErr] = useState('');
  const [inviting, setInviting] = useState(qs.get('convidar') === '1');
  const [vista, setVista] = useState(() => { try { return localStorage.getItem('pc-mesa-vista') === '2d' ? '2d' : '3d'; } catch { return '3d'; } });
  const pickVista = (v) => { setVista(v); try { localStorage.setItem('pc-mesa-vista', v); } catch { /* ok */ } };

  useEffect(() => {
    setMesa(null); setErr('');
    api.get(`/blackout/mesas/${id}`).then((r) => setMesa(r.data)).catch((e) => setErr(e.response?.data?.error || 'Mesa não encontrada.'));
  }, [id]);

  // Só a barra da chamada fica à mostra (styles/mesa-page.css).
  useEffect(() => {
    document.body.classList.add('pc-mesa-open');
    return () => document.body.classList.remove('pc-mesa-open');
  }, []);

  // Entra na voz da mesa.
  const room = `bomesa:${id}`;
  const joined = useRef('');
  useEffect(() => {
    if (!mesa || !voice?.joinChannel || joined.current === room) return;
    joined.current = room;
    if (voice.call?.channelId !== room) voice.joinChannel(null, room, mesa.name, 'VOICE');
  }, [mesa, room]); // eslint-disable-line react-hooks/exhaustive-deps

  const camsRef = useRef({});
  const inCall = voice?.call?.channelId === room;
  camsRef.current = inCall
    ? { ...(voice.remoteCameraStreams || {}), ...(voice.cameraOn && voice.localCameraStream ? { [user.id]: voice.localCameraStream } : {}) }
    : {};

  const closeInvite = () => { setInviting(false); if (qs.get('convidar')) { qs.delete('convidar'); setQs(qs, { replace: true }); } };

  if (err) {
    return (
      <div className="mesa-page is-msg">
        <p>{err}</p>
        <button type="button" className="mesa-bt" onClick={() => navigate('/jogos')}>Voltar</button>
      </div>
    );
  }
  if (!mesa) return <div className="mesa-page is-msg"><p>Abrindo a mesa…</p></div>;
  const nameOf = (uid) => { const m = mesa.members.find((x) => x.id === uid); return m?.displayName || m?.username || 'Jogador'; };
  return (
    <div className="mesa-page">
      <div className="mesa-top">
        <span className="mesa-top-n" title={mesa.name}>🎲 {mesa.name}</span>
        <span className="mesa-top-who">
          {mesa.members.slice(0, 8).map((m) => <span key={m.id} title={`${m.displayName || m.username}${m.id === mesa.masterId ? ' · Mestre' : ''}`} className={m.id === mesa.masterId ? 'is-dm' : ''}><UserAvatar user={m} size={22} /></span>)}
        </span>
        <span className="mesa-vista" role="group" aria-label="Visão da mesa">
          <button type="button" className={vista === '3d' ? 'is-on' : ''} aria-pressed={vista === '3d'} onClick={() => pickVista('3d')}>3D</button>
          <button type="button" className={vista === '2d' ? 'is-on' : ''} aria-pressed={vista === '2d'} onClick={() => pickVista('2d')}>2D</button>
        </span>
        {mesa.isMaster && <button type="button" className="mesa-bt is-sm" onClick={() => setInviting(true)}>+ Convidar</button>}
        <button type="button" className="mesa-bt is-sm" onClick={() => navigate('/compendio-blackout')}>Sair da mesa</button>
      </div>
      <BlackoutMesa channelId={id} master={mesa.masterId} nameOf={nameOf} videos={() => camsRef.current} vista={vista} />
      {inviting && mesa.isMaster && <InviteModal mesa={mesa} onClose={closeInvite} onDone={(m) => { setMesa(m); closeInvite(); }} />}
    </div>
  );
}
