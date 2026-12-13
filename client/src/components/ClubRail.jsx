import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useStore, isChannelUnread, useMyRoleIds } from '../store/useStore';
import { useAuth } from '../context/AuthContext.jsx';
import { FEATURED, FeaturedGlyph, useFeaturedVisibility } from './FeaturedChannels.jsx';
import { useCommunityEvents } from '../utils/useCommunityEvents';
import { useSectionBadges, sectionCount, badgeLabel } from '../utils/sectionBadges';
import { useBadges } from '../utils/navBadges';
import { isChannelPath } from '../utils/prettyLinks';
import { api } from '../api/client';
import { switchInstance } from './InstanceSwitcher.jsx';
import StyledEmoji from './StyledEmoji.jsx';
import '../styles/server-rail.css';

// Barra de ícones do visual novo (nov/2026, styles/club.css): as seções do
// app numa coluna fina à esquerda, e a coluna do lado fica só com os canais.
// Mostra as MESMAS entradas dos canais em destaque (FeaturedChannels.jsx) —
// mesma visibilidade, mesmas bolinhas — mais Comunidade e Mod Manager.
// Só no PC: no celular continua a lista de destaques dentro da gaveta.

const EXTRA = {
  chat: 'M7.9 20A9 9 0 1 0 4 16.1L2 22Z',
  cog: 'M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2zM15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0z',
};

function Glyph({ name }) {
  if (!EXTRA[name]) return <FeaturedGlyph name={name} size={20} />;
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">
      <path d={EXTRA[name]} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

const COMUNIDADE = {
  key: 'comunidade', label: 'Comunidade', icon: 'chat', to: '/',
  match: (p) => p === '/' || isChannelPath(p) || p.startsWith('/comunidade/galeria'),
};
// Loja na barra (dez/2026): vai direto pra /loja (o atalho "loja" dos canais é a Economia).
const LOJA = {
  key: 'loja', label: 'Loja', icon: 'store', to: '/loja', merges: ['colecoes'],
  match: (p) => p.startsWith('/loja'),
};
const MODS = {
  key: 'mods', label: 'Mod Manager', icon: 'puzzle', to: '/jogos/mods',
  match: (p) => p.startsWith('/jogos/mods') || p.startsWith('/mod/') || p.startsWith('/modpack/'),
};

export default function ClubRail() {
  const location = useLocation();
  const navigate = useNavigate();
  const { user } = useAuth();
  const myRoleIds = useMyRoleIds(user?.id);
  const isVisible = useFeaturedVisibility();
  const { events } = useCommunityEvents();
  const sectionBadges = useSectionBadges();
  const countFor = useBadges(user);
  const disabledSystems = useStore((s) => s.disabledSystems) || [];
  const instanceId = useStore((s) => s.community?.instance) || 'publica';
  const instanceList = useStore((s) => s.community?.instances) || [];
  const instUnread = useInstanceUnread(instanceList.length > 1);
  const [switching, setSwitching] = useState(null);
  const categories = useStore((s) => s.categories);
  const channels = useStore((s) => s.channels);
  const channelReadAt = useStore((s) => s.channelReadAt);
  const path = location.pathname;

  const featured = FEATURED.filter((f) => (!f.instance || f.instance === instanceId) && isVisible(f.key)
    && !(f.key === 'arena' && disabledSystems.includes('cartas') && user?.platformRole !== 'ADMIN'));
  const byKey = Object.fromEntries(featured.map((f) => [f.key, f]));
  // Central em primeiro (dez/2026, pedido do dono); depois a Comunidade e o resto.
  // Barra de servidores (dez/2026): com mais de uma instância, elas aparecem
  // como servidores no lugar do botão Comunidade.
  const servers = instanceList.length > 1;
  const top = [byKey.inicio].filter(Boolean);
  // Barra estilo Discord (dez/2026, pedido do dono): Central, os servidores
  // (instâncias), Game Hub, Loja e Progresso; a Assinatura fica embaixo com a
  // coroa dourada. Amigos e o resto continuam nos atalhos da lista de canais.
  const main = [...(servers ? [] : [COMUNIDADE])].filter(Boolean);
  const more = [byKey.jogos, LOJA, byKey.progresso].filter(Boolean);
  const live = (events || []).filter((e) => e.status === 'ACTIVE').length;
  const allChannels = [...channels, ...categories.flatMap((c) => c.channels || [])];
  const unreadChannels = allChannels.some((ch) => isChannelUnread(ch, channelReadAt, user?.id, myRoleIds));

  const isActive = (item) => {
    if (item.key === 'jogos') return item.match(path) && !MODS.match(path);
    return item.match(path);
  };

  // Fusão: a seção aberta vai pro <html> (data-fz-sec) — é ela que pinta o app
  // (styles/fusao.css). Sem seção aberta (perfil, configurações…) fica a cor padrão.
  const activeKey = [...top, ...(servers ? [COMUNIDADE] : []), ...main, ...more, byKey.assinatura, byKey.amigos, MODS, byKey.arena].filter(Boolean).find(isActive)?.key || '';
  useEffect(() => {
    const html = document.documentElement;
    if (activeKey) html.setAttribute('data-fz-sec', activeKey); else html.removeAttribute('data-fz-sec');
    return () => html.removeAttribute('data-fz-sec');
  }, [activeKey]);

  // Mesma ordem de prioridade dos destaques: novidade não vista, contagem, "Ao vivo".
  const badgeFor = (item, active) => {
    if (item.key === 'comunidade') return !active && unreadChannels ? { dot: true, title: 'Mensagens novas nos canais' } : null;
    const newKeys = item.merges || [{ loja: 'colecoes' }[item.key] || item.key];
    const fresh = active ? 0 : newKeys.reduce((n, k) => n + sectionCount(sectionBadges, k), 0);
    if (fresh > 0) return { text: badgeLabel(fresh), title: `${fresh} ${fresh === 1 ? 'novidade' : 'novidades'}` };
    const count = item.count ? countFor(item.to) : 0;
    if (count > 0) return { text: count > 99 ? '99+' : String(count), title: `${count} ${count === 1 ? item.count[0] : item.count[1]}` };
    if ((item.merges || []).includes('eventos') && live > 0) return { live: true, title: `${live} evento${live === 1 ? '' : 's'} acontecendo agora` };
    return null;
  };

  const go = (to) => {
    if (path !== to) navigate(to);
  };

  const button = (item) => {
    const active = isActive(item);
    const badge = badgeFor(item, active);
    const label = badge?.title ? `${item.label} — ${badge.title}` : item.label;
    return (
      <button
        key={item.key} type="button"
        className={`club-rail-btn${active ? ' is-active' : ''}${item.key === 'assinatura' ? ' is-gold' : ''}`}
        onClick={() => go(item.to)} aria-label={label} aria-current={active ? 'page' : undefined}
        data-tip={item.label} data-tip-side="right" data-sec={item.key}
      >
        <Glyph name={item.icon} />
        {badge?.dot && <i className="club-rail-dot" aria-hidden="true" />}
        {badge?.live && <i className="club-rail-dot is-live" aria-hidden="true" />}
        {badge?.text && <span className="club-rail-count" aria-hidden="true">{badge.text}</span>}
      </button>
    );
  };

  const onChannels = COMUNIDADE.match(path);
  const serverButton = (inst) => {
    const current = inst.id === instanceId;
    const active = current && onChannels;
    const unread = current ? (!active && unreadChannels) : !!instUnread[inst.id];
    const initials = inst.name.split(/\s+/).map((w) => w[0]).join('').slice(0, 2).toUpperCase();
    const pick = async () => {
      if (current) { go('/'); return; }
      setSwitching(inst.id);
      try { await switchInstance(inst.id); navigate('/'); } catch { /* fica onde estava */ } finally { setSwitching(null); }
    };
    return (
      <button
        key={`inst-${inst.id}`} type="button" onClick={pick} disabled={!!switching}
        className={`club-rail-btn server-rail-btn${active ? ' is-active' : ''}${current ? ' is-current' : ''}${switching === inst.id ? ' is-busy' : ''}`}
        aria-label={`${inst.name}${unread ? ' — mensagens novas' : ''}`} aria-current={active ? 'page' : undefined}
        data-tip={inst.name} data-tip-side="right" data-sec="comunidade"
      >
        <i className="server-rail-pill" aria-hidden="true" />
        <span className="server-rail-face" aria-hidden="true">
          {inst.icon ? <StyledEmoji emoji={inst.icon} size={22} /> : initials}
        </span>
        {unread && <i className="club-rail-dot" aria-hidden="true" />}
      </button>
    );
  };

  return (
    <nav className="club-rail" aria-label="Seções do Project Club">
      {top.length > 0 && <div className="club-rail-group">{top.map(button)}</div>}
      {servers && (
        <>
          <span className="club-rail-sep" role="separator" />
          <div className="club-rail-group" aria-label="Servidores">{instanceList.map(serverButton)}</div>
          <span className="club-rail-sep" role="separator" />
        </>
      )}
      {main.length > 0 && <div className="club-rail-group">{main.map(button)}</div>}
      {main.length > 0 && more.length > 0 && <span className="club-rail-sep" role="separator" />}
      <div className="club-rail-group">{more.map(button)}</div>
      <div className="club-rail-grow" />
      <div className="club-rail-group">
        {byKey.assinatura && <GoldCrownButton item={byKey.assinatura} active={isActive(byKey.assinatura)} onClick={() => go(byKey.assinatura.to)} />}
        <button
          type="button" className="club-rail-btn" onClick={() => useStore.getState().openSettings()}
          aria-label="Configurações" data-tip="Configurações" data-tip-side="right" data-sec="config"
        >
          <Glyph name="cog" />
        </button>
      </div>
    </nav>
  );
}

// Bolinha de mensagem nova nas outras instâncias (server/src/controllers/
// instancesController.js → unreadByInstance). Atualiza a cada 30 s e quando
// a janela volta pro foco; a instância aberta usa o estado ao vivo dos canais.
function useInstanceUnread(enabled) {
  const [unread, setUnread] = useState({});
  useEffect(() => {
    if (!enabled) return undefined;
    let alive = true;
    const load = () => {
      if (document.hidden) return;
      api.get('/community/instances/unread').then((r) => { if (alive) setUnread(r.data?.unread || {}); }).catch(() => {});
    };
    load();
    const t = setInterval(load, 30000);
    window.addEventListener('focus', load);
    return () => { alive = false; clearInterval(t); window.removeEventListener('focus', load); };
  }, [enabled]);
  return unread;
}

// Assinatura: coroa dourada com brilho passando (dez/2026, pedido do dono).
function GoldCrownButton({ item, active, onClick }) {
  return (
    <button
      type="button" className={`club-rail-btn rail-gold-crown${active ? ' is-active' : ''}`}
      onClick={onClick} aria-label={item.label} aria-current={active ? 'page' : undefined}
      data-tip={item.label} data-tip-side="right" data-sec="assinatura"
    >
      <svg width="26" height="26" viewBox="0 0 24 24" aria-hidden="true">
        <defs>
          <linearGradient id="railGold" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#FFF3B0" />
            <stop offset=".45" stopColor="#F5C542" />
            <stop offset="1" stopColor="#C98A12" />
          </linearGradient>
        </defs>
        <path d="M3 8.5l4.5 3.6L12 5l4.5 7.1L21 8.5l-1.8 9H4.8z" fill="url(#railGold)" stroke="#8A5A00" strokeWidth=".9" strokeLinejoin="round" />
        <rect x="4.6" y="18.6" width="14.8" height="2.2" rx="1" fill="url(#railGold)" stroke="#8A5A00" strokeWidth=".7" />
        <circle cx="12" cy="4.4" r="1.3" fill="#FFF3B0" />
        <circle cx="3" cy="8" r="1.1" fill="#FFF3B0" />
        <circle cx="21" cy="8" r="1.1" fill="#FFF3B0" />
      </svg>
      <i className="rail-gold-shine" aria-hidden="true" />
    </button>
  );
}
