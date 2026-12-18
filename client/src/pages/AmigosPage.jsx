import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { useStore, isConversationUnread } from '../store/useStore';
import FriendsPanel from '../components/FriendsPanel.jsx';
import ActiveNowPanel from '../components/ActiveNowPanel.jsx';
import DMConversationsList from '../components/DMConversationsList.jsx';
import SocialIcon from '../components/SocialIcons.jsx';
import '../styles/amigos.css';

// Amigos no jeito do Discord (dez/2026, pedido do dono): uma barra só no topo
// com as abas (Online, Todos, Pendentes, Bloqueados, Mensagens) e o botão
// verde "Adicionar amigo"; embaixo a lista em linhas e, no PC largo, o
// "Ativo agora" do lado. Os Clubes saíram por completo.
const TABS = [
  { key: 'ONLINE', label: 'Online' },
  { key: 'ALL', label: 'Todos' },
  { key: 'PENDING', label: 'Pendentes' },
  { key: 'BLOCKED', label: 'Bloqueados' },
  { key: 'mensagens', label: 'Mensagens' },
];
const KEYS = new Set([...TABS.map((t) => t.key), 'ADD']);

export default function AmigosPage() {
  const { user } = useAuth();
  const [params] = useSearchParams();
  const friends = useStore((s) => s.friends);
  const conversations = useStore((s) => s.conversations);

  const pendingIncoming = friends.filter((f) => f.status === 'PENDING' && f.isIncoming).length;
  const unread = conversations.filter((c) => isConversationUnread(c, user.id)).length;

  // Aba inicial: ?tab= (amigos/mensagens ou uma das abas), senão a última
  // usada; com mensagem não lida, abre em Mensagens.
  const [view, setViewState] = useState(() => {
    const q = params.get('tab');
    if (q === 'amigos') return 'ONLINE';
    if (q && KEYS.has(q)) return q;
    if (unread) return 'mensagens';
    try { const v = localStorage.getItem('pc-amigos-view'); if (v && KEYS.has(v) && v !== 'ADD') return v; } catch { /* ignora */ }
    return 'ONLINE';
  });
  const setView = (v) => { setViewState(v); try { localStorage.setItem('pc-amigos-view', v); } catch { /* ignora */ } };

  const badge = (key) => {
    if (key === 'PENDING') return pendingIncoming;
    if (key === 'mensagens') return unread;
    return 0;
  };

  return (
    <div className="social amg">
      <header className="amg-bar">
        <span className="amg-title"><SocialIcon name="friends" size={20} /> Amigos</span>
        <span className="amg-divider" aria-hidden="true" />
        <nav className="amg-tabs" role="tablist" aria-label="Seções de Amigos">
          {TABS.map((t) => {
            const n = badge(t.key);
            return (
              <button
                key={t.key} type="button" role="tab" aria-selected={view === t.key}
                className={`amg-tab${view === t.key ? ' active' : ''}`} onClick={() => setView(t.key)}
              >
                {t.label}
                {n > 0 && <span className="amg-badge">{n > 99 ? '99+' : n}</span>}
              </button>
            );
          })}
        </nav>
        <button
          type="button" className={`amg-add${view === 'ADD' ? ' active' : ''}`} onClick={() => setView('ADD')}
        >
          <SocialIcon name="add" size={16} /> Adicionar amigo
        </button>
      </header>

      <div className="amg-body">
        <main className="amg-main">
          <div key={view} className={`social-content social-content-${view === 'mensagens' ? 'mensagens' : 'amigos'}`}>
            {view === 'mensagens'
              ? <DMConversationsList />
              : <FriendsPanel filter={view} onFilter={setView} />}
          </div>
        </main>
        <aside className="amg-side" aria-label="Ativo agora"><ActiveNowPanel /></aside>
      </div>
    </div>
  );
}
