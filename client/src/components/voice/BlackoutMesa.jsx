import { useEffect, useRef, useState } from 'react';
import { useSocket } from '../../context/SocketContext.jsx';
import { openBlackoutSession } from '../../api/endpoints';
import '../../styles/blackout-mesa.css';

// A Mesa do site do BLACKOUT (página /mesa/<id>, pages/MesaPage.jsx): mapa 3D com tokens,
// lugares dos jogadores, fichas com trilhas e level up, aba do Mestre,
// rolagens de 2 dados com dificuldade, rerolagem por estresse e a roleta.
//
// O site roda num iframe (/blackout/?pc=mesa&ch=<canal>) e pede um banco
// compartilhado; esta ponte (window.__boMesa) liga esse banco ao servidor
// pela conexão da call (server/src/sockets/blackoutMesa.js).
function makeBridge(socket, channelId, nameOf, videos) {
  const docL = new Set();
  const roomL = new Set();
  const onDoc = (e) => { if (e?.channelId === channelId) docL.forEach((f) => f(e.path, e.data)); };
  const onRoom = (e) => { if (e?.channelId === channelId) roomL.forEach((f) => f(e)); };
  socket.on('bomesa:doc', onDoc);
  socket.on('bomesa:room', onRoom);
  const ask = (evt, body) => new Promise((resolve, reject) => {
    socket.timeout(15000).emit(evt, { channelId, ...body }, (err, r) => {
      if (err) return reject(new Error('Sem resposta do servidor.'));
      if (r?.error) return reject(new Error(r.error));
      return resolve(r);
    });
  });
  return {
    join: () => ask('bomesa:join', {}),
    set: (path, data, merge) => ask('bomesa:set', { path, data, merge }),
    del: (path) => ask('bomesa:del', { path }),
    emit: (evt, data) => ask('bomesa:emit', { evt, data }),
    onDoc: (f) => { docL.add(f); return () => docL.delete(f); },
    onRoom: (f) => { roomL.add(f); return () => roomL.delete(f); },
    profiles: (ids) => Object.fromEntries(ids.map((id) => [id, { name: nameOf(id) }])),
    // Câmeras da call ({ userId: MediaStream }) pro lugar da arte da classe.
    videos: () => videos() || {},
    dispose: () => {
      socket.off('bomesa:doc', onDoc);
      socket.off('bomesa:room', onRoom);
      socket.emit('bomesa:leave', { channelId });
    },
  };
}

export default function BlackoutMesa({ channelId, master, nameOf, videos, vista = '3d' }) {
  const { socket } = useSocket() || {};
  const [gen, setGen] = useState(0);
  const [full, setFull] = useState(false);
  // O compêndio só abre com o cookie dele: pede o passe antes do iframe.
  const [pass, setPass] = useState('wait'); // 'wait' | 'ok' | 'err'
  useEffect(() => {
    let alive = true;
    openBlackoutSession().then(() => { if (alive) setPass('ok'); }).catch(() => { if (alive) setPass('err'); });
    return () => { alive = false; };
  }, []);
  const nameRef = useRef(nameOf);
  nameRef.current = nameOf;
  const videosRef = useRef(videos);
  videosRef.current = videos;
  // Mesa em 3D ou 2D (o site troca na hora, sem recarregar).
  const frameRef = useRef(null);
  const firstVista = useRef(vista);
  useEffect(() => { try { frameRef.current?.contentWindow?.__pcVista?.(vista); } catch { /* ainda carregando */ } }, [vista]);

  useEffect(() => {
    if (!socket || !channelId) return undefined;
    const bridges = [];
    window.__boMesa = (ch) => {
      if (ch !== channelId) return null;
      const b = makeBridge(socket, channelId, (id) => nameRef.current?.(id) || 'Jogador', () => videosRef.current?.());
      bridges.push(b);
      return b;
    };
    // Caiu a conexão: recarrega a mesa pra entrar de novo com tudo em dia.
    const again = () => setGen((g) => g + 1);
    socket.io?.on?.('reconnect', again);
    return () => {
      socket.io?.off?.('reconnect', again);
      bridges.forEach((b) => b.dispose());
      if (window.__boMesa) delete window.__boMesa;
    };
  }, [socket, channelId, gen, master]);

  useEffect(() => {
    if (!full) return undefined;
    const esc = (e) => { if (e.key === 'Escape') setFull(false); };
    window.addEventListener('keydown', esc);
    return () => window.removeEventListener('keydown', esc);
  }, [full]);

  if (!socket || pass === 'wait') return <div className="bo-mesa is-off">Abrindo a mesa…</div>;
  if (pass === 'err') return <div className="bo-mesa is-off">Não deu pra abrir a Mesa do BLACKOUT. Tente sair e entrar na call.</div>;
  return (
    <div className={`bo-mesa${full ? ' is-full' : ''}`}>
      <iframe
        key={`${channelId}:${master || ''}:${gen}`}
        ref={frameRef}
        className="bo-mesa-frame"
        src={`/blackout/?pc=mesa&ch=${encodeURIComponent(channelId)}&vista=${firstVista.current === '2d' ? '2d' : '3d'}#mesa`}
        title="Mesa do BLACKOUT"
        allow="fullscreen; clipboard-write"
      />
      <button type="button" className="bo-mesa-full" onClick={() => setFull((v) => !v)} aria-pressed={full}>
        {full ? 'Sair da tela cheia' : 'Tela cheia'}
      </button>
    </div>
  );
}
