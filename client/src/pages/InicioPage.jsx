import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useStore } from '../store/useStore';
import { useSocket } from '../context/SocketContext.jsx';
import { listUpdates, listEvents, listYoutubeVideos, getUserProfile } from '../api/endpoints';
import CentralCarousel from '../components/home/CentralCarousel.jsx';
import CentralLogo from '../components/home/CentralLogo.jsx';
import '../styles/central-logo.css';
import { useAuth } from '../context/AuthContext.jsx';
import { useVoice } from '../context/VoiceContext.jsx';
import UserAvatar from '../components/UserAvatar.jsx';
import AnunciosPage from './AnunciosPage.jsx';
import EventsCalendar from '../components/EventsCalendar.jsx';
import { useMarkSectionSeen } from '../utils/sectionBadges';
import { renderRichContent } from '../utils/richTextRender.jsx';
import { useLiveRefresh, sameData } from '../utils/liveRefresh';
import { bootSection, onBootSection, bootstrapActive } from '../utils/bootstrap';
import ArenaPromo from '../cards/ArenaPromo.jsx';
import MinecraftStatusCard from '../components/MinecraftStatusCard.jsx';
import { isFeatureEnabled } from '../utils/features';
import { channelPath, eventPath } from '../utils/prettyLinks';
import { useCommunityHome, HomeCommunityMain } from '../components/community/HomeCommunity.jsx';

// Central enxuta (dez/2026, pedido do dono: "muita informação e muito bagunçado, deixe mais
// minimalista mas ainda bonito"). Nada saiu: o que era um cartão grande virou uma linha na
// faixa de resumo, e o que é secundário (calendário do mês, lista de quem está online, texto das
// atualizações, vídeos antigos) abre com um clique.
const VIDEOS_SHOWN = 3; // uma fileira; "Ver mais" mostra até VIDEOS_MAX
const VIDEOS_MAX = 6;
const PEOPLE_SHOWN = 5;

// Liga/desliga lembrado neste aparelho (calendário aberto ou fechado).
function useRemembered(key, initial) {
  const [on, setOn] = useState(() => {
    try { const v = localStorage.getItem(key); return v === null ? initial : v === '1'; } catch { return initial; }
  });
  const set = useCallback((next) => setOn((prev) => {
    const value = typeof next === 'function' ? next(prev) : next;
    try { localStorage.setItem(key, value ? '1' : '0'); } catch { /* sem armazenamento: vale só agora */ }
    return value;
  }), [key]);
  return [on, set];
}
const UPDATE_COLLAPSED_LINES = 6;


// Item pedido: "adicione os - ** __ que deixa mais bonito" — o app já
// tem um parser de markdown leve (**negrito**, __sublinhado__, etc —
// ver richTextRender.jsx, reaproveitado aqui) que só NÃO suporta listas
// (linhas com "- item"). Em vez de mexer nesse arquivo compartilhado
// (usado em mensagens de chat e bio de perfil — mudar o comportamento
// dele afetaria essas duas coisas também, fora do escopo daqui), trato
// as linhas de lista aqui mesmo, isolado, e devolvo o resto do texto
// pro renderRichContent normalmente.
function renderUpdateBody(text) {
  const lines = text.split('\n');
  const blocks = [];
  let currentList = null;
  for (const line of lines) {
    const listMatch = line.match(/^-\s+(.*)$/);
    if (listMatch) {
      if (!currentList) { currentList = []; blocks.push({ type: 'list', items: currentList }); }
      currentList.push(listMatch[1]);
    } else {
      currentList = null;
      blocks.push({ type: 'line', text: line });
    }
  }
  return blocks.map((block, i) => {
    if (block.type === 'list') {
      return (
        <ul key={i} className="update-entry-list">
          {block.items.map((item, j) => <li key={j}>{renderRichContent(item)}</li>)}
        </ul>
      );
    }
    return block.text ? <p key={i} className="update-entry-line">{renderRichContent(block.text)}</p> : <br key={i} />;
  });
}

// Item pedido: "se uma descrição tiver mais de 6 linhas, mostra ver
// mais, aí abrindo todas as linhas"
function UpdateEntryBody({ text }) {
  const [expanded, setExpanded] = useState(false);
  const lineCount = text.split('\n').length;
  const isLong = lineCount > UPDATE_COLLAPSED_LINES;
  const shown = expanded || !isLong ? text : text.split('\n').slice(0, UPDATE_COLLAPSED_LINES).join('\n');
  return (
    <div className="update-entry-body">
      {renderUpdateBody(shown)}
      {isLong && (
        <button type="button" className="update-entry-see-more" onClick={() => setExpanded((v) => !v)}>
          {expanded ? 'Ver menos' : 'Ver mais'}
        </button>
      )}
    </div>
  );
}

// Item pedido: "crie uma nova categoria chamada Início... funcionar
// como a página principal de novidades e destaques da plataforma" —
// consolida, numa tela só: atualizações recentes (reaproveita
// listUpdates, mesma API do antigo UpdatesPage.jsx — sem duplicar
// lógica), banner/ícone atual do app (já vinha pronto no store
// global), eventos da staff, vídeos do canal do YouTube (paginados, 12
// por vez), e posts da comunidade em destaque no mês. Cada seção busca
// e falha independente das outras — se o YouTube estiver fora do ar,
// por exemplo, o resto da página continua funcionando normalmente.
// Saudação pela hora local.
function greeting() {
  const h = new Date().getHours();
  if (h < 5) return 'Boa madrugada';
  if (h < 12) return 'Bom dia';
  if (h < 18) return 'Boa tarde';
  return 'Boa noite';
}

// Ícones SVG (traço) das seções e atalhos — sem emoji.
const HOME_ICONS = {
  chat: 'M4 5h16v11H8l-4 4V5Z',
  voice: 'M12 3a3 3 0 0 0-3 3v6a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3ZM5 11a7 7 0 0 0 14 0M12 18v3',
  feed: 'M5 4h14v16H5zM9 8h6M9 12h6M9 16h3',
  social: 'M16 19v-1a4 4 0 0 0-4-4H7a4 4 0 0 0-4 4v1M9.5 10a3 3 0 1 0 0-6 3 3 0 0 0 0 6ZM21 19v-1a4 4 0 0 0-3-3.87M15.5 4.13a3 3 0 0 1 0 5.74',
  star: 'm12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9L12 3Z',
  calendar: 'M4 6h16v14H4zM4 10h16M8 3v4M16 3v4',
  fire: 'M12 3s5 4.5 5 9.5A5 5 0 0 1 7 12.5C7 10 9 8.5 9 8.5s0 2.5 2 3.5c0-4 1-9 1-9Z',
  play: 'M7 5v14l11-7L7 5Z',
  news: 'M4 5h13v14H6a2 2 0 0 1-2-2V5Zm13 4h3v8a2 2 0 0 1-2 2M8 9h5M8 13h5',
  arrow: 'M9 6l6 6-6 6',
  coin: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7.6l1.3 2.65 2.9.42-2.1 2.05.5 2.9L12 14.25l-2.6 1.37.5-2.9-2.1-2.05 2.9-.42z',
  megaphone: 'M3 11v2a1 1 0 0 0 1 1h2l5 4V6L6 10H4a1 1 0 0 0-1 1zM15 9a3 3 0 0 1 0 6M18 6a7 7 0 0 1 0 12',
  check: 'M20 6 9 17l-5-5',
};
function HomeIcon({ name, size = 18 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={HOME_ICONS[name]} />
    </svg>
  );
}

function Section({ icon, title, action, children, className = '' }) {
  return (
    <section className={`home-section ${className}`}>
      <header className="home-section-head">
        <h2><HomeIcon name={icon} size={17} /> {title}</h2>
        {action}
      </header>
      {children}
    </section>
  );
}

function Empty({ children }) {
  return <p className="home-empty">{children}</p>;
}

export default function InicioPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const members = useStore((s) => s.members);
  const presence = useStore((s) => s.presence);
  const categories = useStore((s) => s.categories);
  const channels = useStore((s) => s.channels);
  const voice = useVoice();
  const { socket } = useSocket() || {};

  const [updates, setUpdates] = useState(null);
  const [events, setEvents] = useState(null);
  const [videos, setVideos] = useState(null);
  const [news, setNews] = useState(null);
  const [focusNews, setFocusNews] = useState(null);
  const openNews = useCallback((key) => {
    setFocusNews({ key, at: Date.now() });
  }, []);
  const [me, setMe] = useState(null);
  // A Central mostra as Novidades (anúncios) e o calendário de eventos: abrir
  // a página apaga a bolinha "novo" das duas.
  useMarkSectionSeen('eventos');
  // Fase 4: temporada, metas coletivas, post da semana, aniversários, Clubes.
  const communityHome = useCommunityHome();

  useEffect(() => {
    listUpdates().then((d) => setUpdates(d.updates)).catch(() => setUpdates([]));
    // Eventos: reaproveita o pacote de abertura se ele acabou de chegar (utils/bootstrap.js).
    (bootSection('events') || listEvents()).then((d) => setEvents(d.events)).catch(() => setEvents([]));
    listYoutubeVideos().then((d) => setVideos(d.videos)).catch(() => setVideos([]));
    // Perfil completo traz o progresso do nível (levelProgress).
    if (user?.id) getUserProfile(user.id).then((d) => setMe(d)).catch(() => setMe(null));
  }, [user?.id]);

  // Tempo real (22s): posts em destaque e progresso do nível;
  // novidades/eventos/vídeos já chegam por socket, então só uma
  // ressincronização leve (33s).
  useLiveRefresh(async (ctx) => {
    const { put } = ctx;
    await Promise.allSettled([
      user?.id ? getUserProfile(user.id).then(put(setMe)) : null,
    ]);
  }, { interval: 22000 });
  useLiveRefresh(async (ctx) => {
    const { put } = ctx;
    await Promise.allSettled([
      listUpdates().then((d) => put(setUpdates)(d.updates)),
      // Eventos chegam pela atualização global (pacote de abertura) quando ela está ativa.
      bootstrapActive() ? null : listEvents().then((d) => put(setEvents)(d.events)),
      listYoutubeVideos().then((d) => put(setVideos)(d.videos)),
    ]);
  }, { interval: 33000, realtimeInterval: 120000 });

  useEffect(() => onBootSection('events', (d) => { if (d?.events) setEvents((prev) => (sameData(prev, d.events) ? prev : d.events)); }), []);

  useEffect(() => {
    if (!socket) return;
    const onUpdateNew = (entry) => setUpdates((list) => (list ? [entry, ...list] : list));
    const onUpdateEdit = (entry) => setUpdates((list) => (list ? list.map((u) => (u.id === entry.id ? entry : u)) : list));
    const onEventNew = (entry) => setEvents((list) => (list ? [entry, ...list] : list));
    const onEventUpdate = (entry) => setEvents((list) => (list ? list.map((e) => (e.id === entry.id ? entry : e)) : list));
    const onEventDelete = ({ id }) => setEvents((list) => (list ? list.filter((e) => e.id !== id) : list));
    socket.on('update:new', onUpdateNew);
    socket.on('update:edit', onUpdateEdit);
    socket.on('event:new', onEventNew);
    socket.on('event:update', onEventUpdate);
    socket.on('event:delete', onEventDelete);
    return () => {
      socket.off('update:new', onUpdateNew);
      socket.off('update:edit', onUpdateEdit);
      socket.off('event:new', onEventNew);
      socket.off('event:update', onEventUpdate);
      socket.off('event:delete', onEventDelete);
    };
  }, [socket]);


  const [moreVideos, setMoreVideos] = useState(false);
  const visibleVideos = useMemo(() => videos?.slice(0, moreVideos ? VIDEOS_MAX : VIDEOS_SHOWN) ?? [], [videos, moreVideos]);
  const [calOpen, setCalOpen] = useRemembered('pc-central-calendario', false);
  const [peopleOpen, setPeopleOpen] = useState(false);
  const [openUpdate, setOpenUpdate] = useState(null);

  // O evento que está acontecendo agora ou, sem nenhum, o próximo da fila.
  const nextEvent = useMemo(() => {
    const today = new Date(); today.setHours(0, 0, 0, 0);
    return (events || [])
      .filter((e) => e.status === 'ACTIVE' || (e.startsAt && new Date(e.endsAt || e.startsAt) >= today))
      .sort((a, b) => (b.status === 'ACTIVE') - (a.status === 'ACTIVE') || new Date(a.startsAt || 0) - new Date(b.startsAt || 0))[0] || null;
  }, [events]);

  const allChannels = useMemo(() => [...channels, ...categories.flatMap((c) => c.channels || [])], [channels, categories]);

  // Quem está online (sem contar quem está invisível/offline).
  const online = useMemo(() => members
    .map((m) => ({ ...m.user, live: presence[m.user.id]?.status || m.user.status }))
    .filter((u) => u.live && u.live !== 'OFFLINE' && u.live !== 'INVISIBLE'), [members, presence]);

  // Salas de voz com gente dentro agora.
  const liveCalls = useMemo(() => allChannels
    .filter((c) => ['VOICE', 'STAGE'].includes(c.type))
    .map((c) => ({ channel: c, people: (voice?.roster?.[c.id] || []).map((p) => members.find((m) => m.user.id === p.userId)?.user).filter(Boolean) }))
    .filter((c) => c.people.length > 0), [allChannels, voice?.roster, members]);

  const level = me?.user?.accountLevel ?? user?.accountLevel ?? 1;
  const progress = me?.levelProgress ?? 0;

  const disabledSystems = useStore((st) => st.disabledSystems) || [];

  return (
    <div className="home">
      {/* Logo do Project Club (dez/2026): o fundador clica nela pra trocar a logo e os ícones. */}
      <CentralLogo />
      {/* Topo (nov/2026): carrossel com evento, novidades, coleções da Loja e Assinatura. */}
      <CentralCarousel events={events} news={news} greeting={`${greeting()}, ${user?.displayName || 'membro'}`} onOpenNews={openNews} />



      {/* Resumo: o seu nível, quem está por aqui e o próximo evento, numa faixa só. */}
      <section className="home-strip" aria-label="Resumo">
        <button type="button" className="hs-tile" onClick={() => navigate('/progresso')} title="Abrir o Progresso">
          <span className="hs-ico" aria-hidden="true"><HomeIcon name="star" size={18} /></span>
          <span className="hs-body">
            <span className="hs-label">Seu nível</span>
            <strong className="hs-value">Nível {level}</strong>
            <span className="hs-bar" role="progressbar" aria-valuenow={progress} aria-valuemin={0} aria-valuemax={100} aria-label="Progresso pro próximo nível">
              <span style={{ width: `${progress}%` }} />
            </span>
          </span>
          <span className="hs-side">{progress}%</span>
        </button>

        <div className="hs-tile">
          <span className="hs-ico" aria-hidden="true"><HomeIcon name={liveCalls.length ? 'voice' : 'social'} size={18} /></span>
          <span className="hs-body">
            {liveCalls.length > 0 ? (
              <>
                <span className="hs-label"><span className="home-live-dot" /> Em chamada agora</span>
                {liveCalls.slice(0, 2).map(({ channel, people }) => (
                  <button key={channel.id} type="button" className="hs-call" onClick={() => navigate(channelPath(channel))} title={`Abrir ${channel.name}`}>
                    <strong className="truncate">{channel.name}</strong>
                    <span className="home-avatars">
                      {people.slice(0, 4).map((p) => <UserAvatar key={p.id} user={p} size={22} />)}
                      {people.length > 4 && <span className="home-avatars-more">+{people.length - 4}</span>}
                    </span>
                  </button>
                ))}
                {liveCalls.length > 2 && <span className="hs-sub">e mais {liveCalls.length - 2} {liveCalls.length - 2 === 1 ? 'sala' : 'salas'}</span>}
              </>
            ) : (
              <>
                <span className="hs-label">Online agora</span>
                <strong className="hs-value">{online.length} {online.length === 1 ? 'pessoa' : 'pessoas'}</strong>
              </>
            )}
            {online.length > 0 && (
              <button type="button" className="hs-more" onClick={() => setPeopleOpen((v) => !v)} aria-expanded={peopleOpen}>
                {peopleOpen ? 'Esconder quem está online' : liveCalls.length > 0 ? `${online.length} online · ver quem` : 'Ver quem'}
              </button>
            )}
          </span>
          {liveCalls.length === 0 && online.length > 0 && (
            <span className="home-avatars hs-people" aria-hidden="true">
              {online.slice(0, PEOPLE_SHOWN).map((u) => <UserAvatar key={u.id} user={u} size={28} />)}
              {online.length > PEOPLE_SHOWN && <span className="home-avatars-more">+{online.length - PEOPLE_SHOWN}</span>}
            </span>
          )}
        </div>

        <button type="button" className="hs-tile" onClick={() => navigate(nextEvent ? eventPath(nextEvent) : '/comunidade/eventos')} title={nextEvent ? 'Abrir o evento' : 'Ver os eventos'}>
          <span className="hs-ico" aria-hidden="true"><HomeIcon name="calendar" size={18} /></span>
          <span className="hs-body">
            <span className="hs-label">{nextEvent?.status === 'ACTIVE' ? <><span className="home-live-dot" /> Acontecendo agora</> : 'Próximo evento'}</span>
            <strong className="hs-value truncate">{events === null ? 'Carregando…' : nextEvent ? nextEvent.title : 'Nada marcado'}</strong>
            <span className="hs-sub truncate">
              {nextEvent?.startsAt && nextEvent.status !== 'ACTIVE'
                ? new Date(nextEvent.startsAt).toLocaleDateString('pt-BR', { weekday: 'short', day: 'numeric', month: 'short' }).replace(/\./g, '')
                : nextEvent ? 'Toque pra participar' : 'Veja os eventos da comunidade'}
            </span>
          </span>
        </button>
      </section>
      {peopleOpen && online.length > 0 && (
        <section className="home-card home-people" aria-label="Quem está online">
          <div className="home-online">
            {online.slice(0, 24).map((u) => (
              <button
                key={u.id} type="button" className="home-online-person" title={u.displayName}
                onClick={(e) => useStore.getState().openMiniProfile(u.id, e.currentTarget.getBoundingClientRect(), 'left')}
              >
                <UserAvatar user={u} size={38} />
                <span className="truncate">{u.displayName}</span>
              </button>
            ))}
          </div>
          {online.length > 24 && <p className="home-muted">e mais {online.length - 24}</p>}
        </section>
      )}

      {isFeatureEnabled('cardsWar') && (!disabledSystems.includes('cartas') || user?.platformRole === 'ADMIN') && <ArenaPromo />}

      {isFeatureEnabled('minecraftHome') && <MinecraftStatusCard />}

      <div className="home-grid">
        <div className="home-main">
          {/* Novidade/evento em destaque no topo e o resto em caixinhas (nov/2026). */}
          <section className="home-section home-news">
            <AnunciosPage embedded events={events} onLoaded={setNews} focus={focusNews} />
          </section>
          <HomeCommunityMain home={communityHome} />

          {videos?.length > 0 && (
            <Section
              icon="play" title="Vídeos do MrPinguim"
              action={videos.length > VIDEOS_SHOWN ? <button type="button" className="home-link" onClick={() => setMoreVideos((v) => !v)} aria-expanded={moreVideos}>{moreVideos ? 'Ver menos' : 'Ver mais'}</button> : null}
            >
              <div className="home-videos">
                {visibleVideos.map((v) => (
                  <a key={v.videoId} className="home-video" href={v.url} target="_blank" rel="noreferrer">
                    <span className="home-video-thumb">
                      <img src={v.thumbnailUrl} alt="" loading="lazy" />
                      <span className="home-video-play"><HomeIcon name="play" size={18} /></span>
                    </span>
                    <span className="home-video-title">{v.title}</span>
                  </a>
                ))}
              </div>
            </Section>
          )}
        </div>

        <aside className="home-side">
          {/* Eventos: os próximos em lista; o calendário do mês abre no botão. */}
          <Section
            icon="calendar" title="Eventos" className="home-card"
            action={(
              <span className="home-actions">
                <button type="button" className="home-link" onClick={() => setCalOpen((v) => !v)} aria-expanded={calOpen}>{calOpen ? 'Fechar calendário' : 'Calendário'}</button>
                <button type="button" className="home-link" onClick={() => navigate('/comunidade/eventos')}>Ver todos</button>
              </span>
            )}
          >
            <div className={calOpen ? 'evcal-wrap' : 'evcal-wrap evcal-compact'}>
              <EventsCalendar events={events} />
            </div>
          </Section>

          {/* Atualizações: só o título; o texto abre ao clicar. Sem nenhuma, o cartão nem aparece. */}
          {updates?.length > 0 && (
            <Section icon="news" title="Atualizações" className="home-card">
              <div className="home-updates is-compact">
                {updates.slice(0, 4).map((u) => {
                  const open = openUpdate === u.id;
                  return (
                    <article key={u.id} className={`home-update${open ? ' is-open' : ''}`}>
                      <button type="button" className="home-update-head" onClick={() => setOpenUpdate(open ? null : u.id)} aria-expanded={open}>
                        <h3 className="truncate">{u.title}</h3>
                        {u.version && <span className="home-pill">{u.version}</span>}
                        <time dateTime={u.createdAt}>{new Date(u.createdAt).toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' })}</time>
                        <span className="home-update-chev" aria-hidden="true"><HomeIcon name="arrow" size={14} /></span>
                      </button>
                      {open && <UpdateEntryBody text={u.description} />}
                    </article>
                  );
                })}
              </div>
            </Section>
          )}
        </aside>
      </div>
    </div>
  );
}
