import { useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { useStore } from '../store/useStore';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext.jsx';
import { useVoice } from '../context/VoiceContext.jsx';
import UserAvatar from '../components/UserAvatar.jsx';
import BlackoutMesa from '../components/voice/BlackoutMesa.jsx';
import '../styles/mesa-page.css';
import UiIcon from '../components/UiIcon.jsx';

// Mesa do BLACKOUT (/mesa/<id>), aberta pelo site do compêndio.
// A tela inteira é a Mesa do site; embaixo fica só a barra da chamada
// (voz e câmera — sem compartilhar tela). Quem abriu é o mestre e convida
// amigos (convite no privado). A câmera de cada um aparece no lugar da arte
// da classe, na aba Grupo. Servidor: services/blackoutTables.js.
function InviteModal({ mesa, onClose, onDone, onChanged }) {
  const [amigos, setAmigos] = useState(null);
  const [pick, setPick] = useState(() => new Set());
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const inMesa = useMemo(() => new Set(mesa.members.map((m) => m.id)), [mesa]);
  useEffect(() => {
    api.get(`/blackout/mesas/${mesa.id}/amigos`).then((r) => setAmigos(r.data.amigos || [])).catch(() => setErr('Não deu pra carregar seus amigos.'));
  }, [mesa.id]);
  const [rmBusy, setRmBusy] = useState('');
  const remove = async (uid) => {
    setRmBusy(uid); setErr('');
    try { const r = await api.post(`/blackout/mesas/${mesa.id}/remover`, { userIds: [uid] }); onChanged(r.data); }
    catch (e) { setErr(e.response?.data?.error || 'Não deu pra tirar da mesa.'); }
    finally { setRmBusy(''); }
  };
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
        <h2>Convidados da mesa</h2>
        {mesa.members.filter((m) => m.id !== mesa.masterId).length > 0 && (
          <div className="mesa-amigos is-in-mesa">
            {mesa.members.filter((m) => m.id !== mesa.masterId).map((m) => (
              <div key={m.id} className="mesa-amigo is-row">
                <UserAvatar user={m} size={28} />
                <span className="mesa-amigo-n"><strong>{m.displayName || m.username}</strong></span>
                <button type="button" className="mesa-bt is-sm" disabled={rmBusy === m.id} onClick={() => remove(m.id)}>{rmBusy === m.id ? 'Tirando…' : 'Tirar da mesa'}</button>
              </div>
            ))}
          </div>
        )}
        <h3 className="mesa-h3">Convidar amigos</h3>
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

// /mesa/<id>: só marca qual mesa está aberta; quem desenha é o MesaHost
// (sempre montado no app), pra mesa não recarregar ao minimizar.
export default function MesaPage() {
  const { id } = useParams();
  const [qs] = useSearchParams();
  useEffect(() => {
    const cur = useStore.getState().mesaAtiva;
    useStore.setState({ mesaAtiva: { ...(cur?.id === id ? cur : {}), id, min: false, convidar: qs.get('convidar') === '1' } });
  }, [id]); // eslint-disable-line react-hooks/exhaustive-deps
  return null;
}

// A mesa aberta: tela cheia (só a barra da chamada embaixo) ou minimizada
// numa janelinha, com a comunidade à mostra. Sair da chamada = sair da mesa.
export function MesaHost() {
  const at = useStore((st) => st.mesaAtiva);
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useAuth();
  const voice = useVoice();
  const [mesa, setMesa] = useState(null);
  const [err, setErr] = useState('');
  const [inviting, setInviting] = useState(false);
  const [vista, setVista] = useState(() => { try { return localStorage.getItem('pc-mesa-vista') === '2d' ? '2d' : '3d'; } catch { return '3d'; } });
  const pickVista = (v) => { setVista(v); try { localStorage.setItem('pc-mesa-vista', v); } catch { /* ok */ } };
  const id = at?.id || null;
  const min = !!at?.min;
  const onRoute = !!id && location.pathname === `/mesa/${id}`;

  useEffect(() => {
    if (!id) { setMesa(null); return; }
    setMesa(null); setErr('');
    api.get(`/blackout/mesas/${id}`).then((r) => {
      setMesa(r.data);
      useStore.setState((st) => ({ mesaAtiva: st.mesaAtiva?.id === id ? { ...st.mesaAtiva, masterId: r.data.masterId, name: r.data.name } : st.mesaAtiva }));
    }).catch((e) => setErr(e.response?.data?.error || 'Mesa não encontrada.'));
  }, [id]);
  useEffect(() => { if (at?.convidar) setInviting(true); }, [at?.convidar]);

  // Tela cheia só na rota da mesa; fora dela, a mesa minimiza.
  useEffect(() => { if (id && !min && !onRoute) useStore.setState((st) => ({ mesaAtiva: { ...st.mesaAtiva, min: true } })); }, [id, min, onRoute]);
  const full = !!id && !min && onRoute;
  useEffect(() => {
    document.body.classList.toggle('pc-mesa-open', full);
    return () => document.body.classList.remove('pc-mesa-open');
  }, [full]);

  // Voz da mesa: entra ao abrir; saiu da chamada = saiu da mesa.
  const room = id ? `bomesa:${id}` : null;
  const callId = voice?.call?.channelId || null;
  const joined = useRef('');
  const wasIn = useRef(false);
  useEffect(() => {
    if (!mesa || !room || !voice?.joinChannel || joined.current === room) return;
    joined.current = room; wasIn.current = false;
    if (callId !== room) voice.joinChannel(null, room, mesa.name, 'VOICE');
  }, [mesa, room]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!room) return;
    if (callId === room) { wasIn.current = true; return; }
    if (wasIn.current) { // estava na voz da mesa e saiu
      wasIn.current = false; joined.current = '';
      useStore.setState({ mesaAtiva: null });
      if (location.pathname.startsWith('/mesa/')) navigate('/compendio-blackout');
    }
  }, [callId, room]); // eslint-disable-line react-hooks/exhaustive-deps

  const camsRef = useRef({});
  camsRef.current = callId && callId === room
    ? { ...(voice.remoteCameraStreams || {}), ...(voice.cameraOn && voice.localCameraStream ? { [user.id]: voice.localCameraStream } : {}) }
    : {};

  if (!id) return null;
  const close = () => { useStore.setState({ mesaAtiva: null }); if (callId === room) voice.leaveChannel?.(); if (onRoute) navigate('/compendio-blackout'); };
  const minimize = () => { useStore.setState((st) => ({ mesaAtiva: { ...st.mesaAtiva, min: true } })); if (onRoute) navigate('/'); };
  const expand = () => navigate(`/mesa/${id}`);
  const closeInvite = () => { setInviting(false); useStore.setState((st) => ({ mesaAtiva: st.mesaAtiva ? { ...st.mesaAtiva, convidar: false } : null })); };

  if (err) {
    return (
      <div className="mesa-page is-msg">
        <p>{err}</p>
        <button type="button" className="mesa-bt" onClick={() => { useStore.setState({ mesaAtiva: null }); navigate('/jogos'); }}>Voltar</button>
      </div>
    );
  }
  if (!mesa) return full ? <div className="mesa-page is-msg"><p>Abrindo a mesa…</p></div> : null;
  const nameOf = (uid) => { const m = mesa.members.find((x) => x.id === uid); return m?.displayName || m?.username || 'Jogador'; };
  return (
    <div className={`mesa-page${min || !onRoute ? ' is-min' : ''}`}>
      {/* Minimizada: só um dado no canto (a chamada continua); a mesa fica
          guardada escondida pra não recarregar ao voltar. */}
      {(min || !onRoute) && (
        <div className="mesa-mini" role="group" aria-label={`Mesa ${mesa.name} minimizada`}>
          <button type="button" className="mesa-mini-dado" onClick={expand} title={`Voltar pra mesa ${mesa.name}`} aria-label={`Voltar pra mesa ${mesa.name}`}>
            <svg viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" aria-hidden="true"><path d="M12 2 21 7v10l-9 5-9-5V7z" /><path d="M12 2 7.5 9.5h9zM3 7l4.5 2.5M21 7l-4.5 2.5M7.5 9.5 12 17l4.5-7.5M7.5 9.5 3 17M16.5 9.5 21 17M12 17v5M3 17h18" /></svg>
          </button>
          <button type="button" className="mesa-mini-x" onClick={close} title="Sair da mesa e da chamada" aria-label="Sair da mesa e da chamada">×</button>
        </div>
      )}
      <div className="mesa-top">
        <span className="mesa-top-n" title={mesa.name}><UiIcon name="dice" size={14} /> {mesa.name}</span>
        {!min && (
          <span className="mesa-top-who">
            {mesa.members.slice(0, 8).map((m) => <span key={m.id} title={`${m.displayName || m.username}${m.id === mesa.masterId ? ' · Mestre' : ''}`} className={m.id === mesa.masterId ? 'is-dm' : ''}><UserAvatar user={m} size={22} /></span>)}
          </span>
        )}
        {!min && (
          <span className="mesa-vista" role="group" aria-label="Visão da mesa">
            <button type="button" className={vista === '3d' ? 'is-on' : ''} aria-pressed={vista === '3d'} onClick={() => pickVista('3d')}>3D</button>
            <button type="button" className={vista === '2d' ? 'is-on' : ''} aria-pressed={vista === '2d'} onClick={() => pickVista('2d')}>2D</button>
          </span>
        )}
        {!min && mesa.isMaster && <button type="button" className="mesa-bt is-sm" onClick={() => setInviting(true)}>Convidados</button>}
        {min
          ? <button type="button" className="mesa-bt is-sm" onClick={expand} title="Voltar pra mesa">Abrir</button>
          : <button type="button" className="mesa-bt is-sm" onClick={minimize} title="Ver a comunidade com a mesa pequena">Minimizar</button>}
        <button type="button" className="mesa-bt is-sm" onClick={close} title="Sair da mesa e da chamada">{min ? <UiIcon name="x" size={14} /> : 'Sair da mesa'}</button>
      </div>
      <BlackoutMesa channelId={id} master={mesa.masterId} nameOf={nameOf} videos={() => camsRef.current} vista={vista} />
      {inviting && mesa.isMaster && !min && <InviteModal mesa={mesa} onClose={closeInvite} onDone={(m) => { setMesa(m); closeInvite(); }} onChanged={setMesa} />}
    </div>
  );
}
