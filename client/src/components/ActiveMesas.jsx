import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useSocket } from '../context/SocketContext.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useStore } from '../store/useStore';
import UserAvatar from './UserAvatar.jsx';
import '../styles/active-mesas.css';
import UiIcon from './UiIcon.jsx';

// Mesas do BLACKOUT com gente na voz, no topo da lista de canais
// (server: services/blackoutTables.js announce/activeList). Só o mestre e os
// convidados entram; os outros veem com cadeado.
function D20({ size = 18 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
      <path d="M12 2 21 7v10l-9 5-9-5V7z" fill="currentColor" opacity=".18" />
      <path d="M12 2 21 7v10l-9 5-9-5V7zM12 2 7.5 9.5h9zM3 7l4.5 2.5M21 7l-4.5 2.5M7.5 9.5 12 17l4.5-7.5M7.5 9.5 3 17M16.5 9.5 21 17M12 17v5M3 17h18" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round" />
    </svg>
  );
}

export default function ActiveMesas() {
  const { socket } = useSocket() || {};
  const { user } = useAuth();
  const navigate = useNavigate();
  const [mesas, setMesas] = useState({});
  useEffect(() => {
    if (!socket) return undefined;
    const load = () => socket.emit('bomesa:active', {}, (r) => {
      const m = {}; (r?.mesas || []).forEach((x) => { m[x.id] = x; }); setMesas(m);
    });
    const upd = (x) => setMesas((cur) => {
      const n = { ...cur };
      if (!x?.people?.length) delete n[x?.id]; else n[x.id] = x;
      return n;
    });
    load();
    // Confere de tempos em tempos: mesa que esvaziou some da lista.
    const t = setInterval(load, 15000);
    socket.on('connect', load);
    socket.on('bomesa:active-update', upd);
    return () => { clearInterval(t); socket.off('connect', load); socket.off('bomesa:active-update', upd); };
  }, [socket]);
  const list = Object.values(mesas);
  if (!list.length) return null;
  const members = useStore.getState().members || [];
  const memberOf = (uid) => members.find((x) => x.user?.id === uid)?.user || { id: uid };
  return (
    <div className="am-list" aria-label="Mesas de BLACKOUT acontecendo">
      {list.map((m) => {
        const can = m.masterId === user?.id || (m.members || []).includes(user?.id);
        return (
          <button
            key={m.id} type="button" className={`am-mesa${can ? '' : ' is-locked'}`} disabled={!can}
            title={can ? `Entrar na mesa ${m.name}` : 'Só quem foi convidado entra nesta mesa'}
            onClick={() => can && navigate(`/mesa/${m.id}`)}
          >
            <span className="am-ico"><img src="/apps/blackout/icon.png" alt="" onError={(e) => { e.currentTarget.style.display = 'none'; }} /><D20 /></span>
            <span className="am-txt">
              <strong>{m.name}</strong>
              <small>Mesa de BLACKOUT · {m.people.length} na mesa{can ? '' : ' · só convidados'}</small>
            </span>
            <span className="am-who">{m.people.slice(0, 4).map((u) => <UserAvatar key={u} user={memberOf(u)} size={18} />)}</span>
            {!can && <span className="am-lock" aria-hidden="true"><UiIcon name="lock" size={12} /></span>}
          </button>
        );
      })}
    </div>
  );
}
