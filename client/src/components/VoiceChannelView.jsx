import { useCallback, useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useVoice } from '../context/VoiceContext.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useStore } from '../store/useStore';
import { getMyCommunityPermissions, hasPermission } from '../utils/permissions';
import ScreenShareModal from './modals/ScreenShareModal.jsx';
import UserAvatar from './UserAvatar.jsx';
import { hasCustomNameStyle, nameStyleClassName, nameStyleProps } from '../utils/nameStyle';
import { proxyImage } from '../utils/imageProxy';
import { callTilePref } from '../utils/callTile';
import { CustomIcon, hasCustomIcon } from './ChannelIcon.jsx';
import { usePopoverCoordination } from '../utils/popoverCoordinator';
import { MicTest, MicSilentWarning, QualityDot } from './voice/VoiceExtras.jsx';
import ScreenQualityMenu from './voice/ScreenQualityMenu.jsx';
import { useYouTubeWatch, YouTubeStage, YouTubePicker, ActivitiesButton, YouTubeToast, markYouTubeStageMounted } from './voice/YouTubeWatch.jsx';
import { CallMusicPicker } from '../music/MusicPlayer.jsx';
import { DicePicker, CallDicePopup, useCallDice } from './activities/Dice.jsx';
import RpgTable from './voice/RpgTable.jsx';
import { CallChest, CallTips, CallDuels, TIP_AMOUNTS, DUEL_STAKES, sendCallTip, challengeDuel } from './voice/CallChest.jsx';
import { useSocket } from '../context/SocketContext.jsx';
import { getCommunityGoals } from '../api/community';
import { RecordingBanner, RecordButton, LiveCaptions } from './voice/CallExtras.jsx';
import { getVoicePref, setVoicePref, onVoicePrefsChange } from '../utils/voicePrefs';
import { useContextMenu } from '../context/ContextMenuContext.jsx';
import { buildVoiceModerationItems } from './voice/voiceModerationMenu';
import { useVideoViewport } from '../voice/useVideoViewport';
import { TempVoiceRoomBar } from './voice/TempVoiceRoom.jsx';
import { RadioChip, RadioSettings } from './voice/RadioSettings.jsx';
import { AudioDeviceQuickMenu } from './CallBar.jsx';

// ============================================================
// Canal de voz — visual refeito.
// Toda a lógica de chamada continua no VoiceContext (entrar, sair,
// mutar, câmera, tela, volume por pessoa, palco); aqui só a tela:
// lobby antes de entrar, cabeçalho com contador e tempo, grade de
// participantes (ou destaque quando alguém transmite a tela) e a
// barra de controles flutuante.
// ============================================================

const ICONS = {
  close: 'M6 6l12 12M18 6 6 18',
  play: 'M8 5.5v13l10.5-6.5L8 5.5Z',
  mic: 'M12 3a3 3 0 0 0-3 3v6a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3ZM5 11a7 7 0 0 0 14 0M12 18v3',
  micOff: 'M15 9.3V6a3 3 0 0 0-5.7-1.3M9 9v3a3 3 0 0 0 4.9 2.3M19 11a7 7 0 0 1-1.1 3.8M5 11a7 7 0 0 0 11 5.7M12 18v3M3 3l18 18',
  headphones: 'M4 15v-3a8 8 0 0 1 16 0v3M4 15a2 2 0 0 1 2-2h1v7H6a2 2 0 0 1-2-2v-3Zm16 0a2 2 0 0 0-2-2h-1v7h1a2 2 0 0 0 2-2v-3Z',
  headphonesOff: 'M4 15v-3a8 8 0 0 1 13.7-5.7M20 12v3M4 15a2 2 0 0 1 2-2h1v7H6a2 2 0 0 1-2-2v-3Zm16 0a2 2 0 0 0-2-2h-1v7h1a2 2 0 0 0 2-2M3 3l18 18',
  camera: 'M3 7h12v10H3zM15 10l6-3v10l-6-3',
  screen: 'M3 4h18v12H3zM8 20h8M12 16v4',
  leave: 'M5 15c4.5-3.5 9.5-3.5 14 0l-1.5 3-3-1v-2.2a8 8 0 0 0-5 0V17l-3 1L5 15Z',
  hand: 'M7 11V6a1.5 1.5 0 0 1 3 0v4M10 9V4.5a1.5 1.5 0 0 1 3 0V9M13 9V5.5a1.5 1.5 0 0 1 3 0V12M16 9.5a1.5 1.5 0 0 1 3 0V14a7 7 0 0 1-12.5 4.3L4 14.6a1.5 1.5 0 0 1 2.3-1.9L7 13.5V8',
  speaker: 'M4 9v6h4l5 4V5L8 9H4ZM16 9a4 4 0 0 1 0 6M18.5 6.5a8 8 0 0 1 0 11',
  stage: 'M12 3a3 3 0 0 0-3 3v5a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3ZM6 11a6 6 0 0 0 12 0M12 17v4M8 21h8',
  volume: 'M4 9v6h4l5 4V5L8 9H4ZM16 9a4 4 0 0 1 0 6',
  volumeOff: 'M4 9v6h4l5 4V5L8 9H4ZM17 10l4 4M21 10l-4 4',
  expand: 'M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5',
  shrink: 'M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5',
  people: 'M16 19v-1a4 4 0 0 0-4-4H7a4 4 0 0 0-4 4v1M9.5 10a3 3 0 1 0 0-6 3 3 0 0 0 0 6ZM21 19v-1a4 4 0 0 0-3-3.87M15.5 4.13a3 3 0 0 1 0 5.74',
};
function Icon({ name, size = 20 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={ICONS[name]} />
    </svg>
  );
}

// Tempo desde que a sala ficou ocupada (vem do servidor via roster).
function useElapsed(startedAt) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    if (!startedAt) return undefined;
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, [startedAt]);
  if (!startedAt) return null;
  const s = Math.max(0, Math.floor((now - startedAt) / 1000));
  const h = Math.floor(s / 3600); const m = Math.floor((s % 3600) / 60); const sec = s % 60;
  return h > 0 ? `${h}:${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}` : `${m}:${String(sec).padStart(2, '0')}`;
}

// Meta coletiva da semana de minutos em call (communityGoals.js): todo mundo
// que está em call ajuda a bater; aparece aqui pra turma ver o progresso.
function useVoiceGoal() {
  const { socket } = useSocket() || {};
  const [goal, setGoal] = useState(null);
  useEffect(() => {
    let alive = true;
    const load = () => getCommunityGoals()
      .then((d) => { if (alive) setGoal((d?.goals || []).find((g) => g.metric === 'VOICE_MINUTES') || null); })
      .catch(() => {});
    load();
    const t = setInterval(load, 5 * 60_000);
    socket?.on('goals:reached', load);
    return () => { alive = false; clearInterval(t); socket?.off('goals:reached', load); };
  }, [socket]);
  return goal;
}

function LobbyStatus({ startedAt, count }) {
  const elapsed = useElapsed(count > 0 ? startedAt : null);
  if (!count) return <p className="vc-lobby-status is-empty">Ninguém na sala agora</p>;
  return (
    <p className="vc-lobby-status">
      <span className="vc-live" /> Ao vivo{elapsed && <span className="vc-mono">há {elapsed}</span>}
      <span className="vc-lobby-sep" aria-hidden="true" />
      <span className="vc-lobby-count">{count === 1 ? '1 pessoa' : `${count} pessoas`}</span>
    </p>
  );
}

function CallHeader({ channel, count, isStage, children }) {
  const voice = useVoice();
  const elapsed = useElapsed(voice?.rosterStartedAt?.[channel.id]);
  const goal = useVoiceGoal();
  return (
    <header className="vc-head">
      {/* Ícone personalizado do canal (emoji/imagem da staff) no lugar do genérico. */}
      <span className="vc-head-icon">{hasCustomIcon(channel) ? <CustomIcon item={channel} className="vc-head-custom-icon" /> : <Icon name={isStage ? 'stage' : 'speaker'} size={18} />}</span>
      {/* O nome do canal já está no cabeçalho do chat logo acima. */}
      <p className={`vc-head-text truncate${channel.topic ? '' : ' is-default'}`}>{channel.topic || (isStage ? 'Palco' : 'Canal de voz')}</p>
      <span className="vc-chip vc-chip-on" title="Tempo desde que a call começou">
        <span className="vc-live" /> Ao vivo{elapsed && <span className="vc-mono">{elapsed}</span>}
      </span>
      <span className="vc-chip" title="Pessoas na chamada"><Icon name="people" size={15} /> {count}</span>
      {goal && (
        <span
          className={`vc-chip vc-goal${goal.reached ? ' is-done' : ''}`}
          title={`Meta da semana: ${goal.target.toLocaleString('pt-BR')} minutos em call na comunidade. Quem participou ganha ${goal.rewardCoins} moedas na virada da semana.`}
        >
          <span className="vc-goal-bar" style={{ '--p': `${goal.percent}%` }} aria-hidden="true" />
          {goal.reached ? 'Meta da semana batida!' : `Meta da semana ${goal.percent}%`}
        </span>
      )}
      {channel.tempOwnerId && <span className="vc-chip" title="Some sozinha 1 minuto depois de ficar vazia">Temporária</span>}
      {children}
    </header>
  );
}

export default function VoiceChannelView({ channel }) {
  const voice = useVoice();
  const { user } = useAuth();
  const members = useStore((s) => s.members);
  const roles = useStore((s) => s.roles);

  const inThisCall = voice?.call?.channelId === channel.id;
  // Gorjeta na call (hooks aqui em cima: o lobby retorna antes).
  const { socket } = useSocket() || {};
  const [tipNotice, setTipNotice] = useState('');
  const clearTipNotice = useCallback(() => setTipNotice(''), []);
  const isStage = channel.type === 'STAGE';
  // Veio do aviso "Evento começou! Entrar na call" (?entrar=1): entra sozinho.
  const [params, setParams] = useSearchParams();
  const autoJoin = params.get('entrar') === '1';
  useEffect(() => {
    if (!autoJoin || !voice) return;
    if (!inThisCall) voice.joinChannel(null, channel.id, channel.name, channel.type);
    const next = new URLSearchParams(params); next.delete('entrar'); setParams(next, { replace: true });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoJoin, channel.id]);
  const memberFor = (userId) => members.find((m) => m.user.id === userId)?.user;
  // YouTube "Assistir juntos" (só em canal de voz comum, dentro da chamada).
  const yt = useYouTubeWatch(inThisCall && !isStage ? channel.id : null);
  // Enquanto esta tela da chamada está aberta, o player de fundo da atividade
  // fica quieto (quem toca é o palco); ao sair daqui ele assume.
  useEffect(() => {
    if (!inThisCall || isStage) return undefined;
    markYouTubeStageMounted(channel.id, true);
    return () => markYouTubeStageMounted(channel.id, false);
  }, [inThisCall, isStage, channel.id]);
  const [ytPicker, setYtPicker] = useState(false);
  const closeYtPicker = useCallback(() => setYtPicker(false), []);
  // Rolar dados na call: popup de 2 s pra todo mundo da sala.
  const callDice = useCallDice(inThisCall ? channel.id : null);
  // Modo da tela da chamada (H): 'auto' | 'grid' | 'focus'.
  const [viewMode, setViewMode] = useState(() => getVoicePref('callViewMode') || 'auto');
  useEffect(() => onVoicePrefsChange((p) => setViewMode(p.callViewMode || 'auto')), []);
  const changeViewMode = useCallback((mode) => { setViewMode(mode); setVoicePref('callViewMode', mode); }, []);

  // ---------- Lobby (antes de entrar) ----------
  if (!inThisCall) {
    const rawRoster = voice?.roster?.[channel.id] || [];
    const roster = [...new Map(rawRoster.map((p) => [p.userId, p])).values()];
    const busy = voice?.joiningChannelId === channel.id;
    const inOtherCall = !!voice?.call && !inThisCall;

    const speakingNow = voice?.rosterSpeaking?.[channel.id] || {};
    const canEditRadio = user?.platformRole === 'ADMIN' || hasPermission(getMyCommunityPermissions(roles, members, user?.id, user?.platformRole), 'MANAGE_CHANNELS');
    const showRadio = !isStage && !channel.tempOwnerId;
    const shown = roster.slice(0, 8);

    return (
      <div className="vc vc-lobby">
        <div className="vc-lobby-card">
          <header className="vc-lobby-head">
            <span className="vc-lobby-icon">{hasCustomIcon(channel) ? <CustomIcon item={channel} className="vc-lobby-custom-icon" /> : <Icon name={isStage ? 'stage' : 'speaker'} size={28} />}</span>
            <div className="vc-lobby-title">
              <h2>{channel.name}</h2>
              <LobbyStatus startedAt={voice?.rosterStartedAt?.[channel.id]} count={roster.length} />
            </div>
          </header>
          {channel.topic && <p className="vc-lobby-topic">{channel.topic}</p>}
          <TempVoiceRoomBar channel={channel} myUserId={user?.id} />

          {roster.length > 0 ? (
            <ul className="vc-lobby-people" aria-label="Quem está na sala">
              {shown.map((p) => {
                const person = memberFor(p.userId);
                const speaking = !p.muted && !p.deafened && !!speakingNow[p.userId];
                return (
                  <li key={p.userId} className={`vc-lobby-person${speaking ? ' is-speaking' : ''}`}>
                    <span className="vc-lobby-avatar"><UserAvatar user={person} size={32} /></span>
                    <span className="vc-lobby-name truncate">{person?.displayName || 'Alguém'}</span>
                    {p.screenSharing && <span className="vc-lobby-live" title="Transmitindo a tela"><Icon name="screen" size={12} /> Ao vivo</span>}
                    {p.deafened ? (
                      <span className="vc-lobby-state" title="Ensurdecido" aria-label="Ensurdecido"><Icon name="headphonesOff" size={15} /></span>
                    ) : p.muted ? (
                      <span className="vc-lobby-state" title="Microfone desligado" aria-label="Microfone desligado"><Icon name="micOff" size={15} /></span>
                    ) : null}
                  </li>
                );
              })}
              {roster.length > shown.length && <li className="vc-lobby-more">+{roster.length - shown.length} na sala</li>}
            </ul>
          ) : (
            <p className="vc-lobby-empty">A sala está vazia. Entre e chame o pessoal.</p>
          )}

          <button
            type="button" className="vc-join" disabled={busy}
            onClick={() => voice?.joinChannel(null, channel.id, channel.name, channel.type)}
          >
            <Icon name={isStage ? 'stage' : 'mic'} size={19} />
            {busy ? 'Entrando…' : isStage ? 'Entrar no palco' : 'Entrar na chamada'}
          </button>
          {inOtherCall && <p className="vc-lobby-note">Você vai sair da chamada atual ({voice.call?.channelName || 'outra sala'}).</p>}

          {/* Antes de entrar: testar o microfone (para sozinho ao entrar) e o rádio da sala. */}
          <div className="vc-lobby-tools">
            <MicTest stopSignal={busy} />
            {showRadio && (
              <div className="tvr-bar">
                <RadioChip channelId={channel.id} />
                {canEditRadio && <RadioSettings channelId={channel.id} />}
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  if (isStage) {
    return <StageView roles={roles} members={members} channel={channel} memberFor={memberFor} />;
  }

  // ---------- Dentro da chamada ----------
  const { participants, remoteCameraStreams, remoteScreenStreams, cameraOn, screenOn, muted, volumes, localSpeaking } = voice;
  // Moderação (Silenciar/Ensurdecer no servidor, Mover para…, Desconectar):
  // só aparece com a permissão — o servidor confere de novo.
  const modPerms = getMyCommunityPermissions(roles, members, user.id, user.platformRole);
  // Gorjeta: algumas moedas pra quem está na mesma call (fica no menu da pessoa).
  const tipItems = (uid) => (uid === user.id || !inThisCall || String(channel.id).startsWith('dm:') ? [] : [{
    label: 'Dar gorjeta',
    submenu: TIP_AMOUNTS.map((v) => ({
      label: `${v} moedas`,
      onClick: async () => {
        const r = await sendCallTip(socket, { channelId: channel.id, toUserId: uid, amount: v });
        if (!r?.ok) setTipNotice(r?.reason || 'Não deu pra mandar a gorjeta.');
      },
    })),
  }, {
    label: 'Duelo de dados',
    submenu: DUEL_STAKES.map((v) => ({
      label: `Valendo ${v} moedas`,
      onClick: async () => {
        const r = await challengeDuel(socket, { channelId: channel.id, toUserId: uid, stake: v });
        if (!r?.ok) setTipNotice(r?.reason || 'Não deu pra desafiar.');
      },
    })),
  }]);
  const modItemsFor = (uid, st) => {
    const mod = buildVoiceModerationItems({ voice, channelId: channel.id, target: { userId: uid, ...(st || {}) }, myPerms: modPerms, myUserId: user.id });
    const tip = tipItems(uid);
    return tip.length && mod.length ? [...tip, { divider: true }, ...mod] : [...tip, ...mod];
  };
  const allUserIds = [...new Set([user.id, ...Object.keys(participants)])];

  // Lives dos outros que eu fechei: não aparecem (e nem baixam — ver setScreenClosed).
  const closedScreens = voice.closedScreens || {};
  const closedLives = Object.keys(remoteScreenStreams).filter((uid) => closedScreens[uid]);
  const screens = [
    ...Object.entries(remoteScreenStreams).filter(([uid]) => !closedScreens[uid]).map(([uid, stream]) => ({ key: `screen-${uid}`, uid, stream, mine: false })),
    ...(screenOn && voice.localScreenStream ? [{ key: 'screen-me', uid: user.id, stream: voice.localScreenStream, mine: true }] : []),
  ];
  // Item pedido H: alternar entre "grade" e "focar em quem apresenta".
  // 'auto' (padrão) destaca sozinho quando alguém transmite; 'grid' força
  // a grade; 'focus' sempre tenta destacar.
  const hasPresenter = screens.length > 0 || yt.active;
  const spotlight = hasPresenter && viewMode !== 'grid';
  const viewers = allUserIds.map((uid) => (uid === user.id ? user : memberFor(uid))).filter(Boolean);

  const tiles = allUserIds.map((uid) => {
    const isMe = uid === user.id;
    const person = isMe ? user : memberFor(uid);
    const state = isMe
      ? { muted, video: cameraOn, screenSharing: screenOn, speaking: localSpeaking, serverMuted: voice.serverMuted, serverDeafened: voice.serverDeafened }
      : (participants[uid] || {});
    return (
      <PersonTile
        key={uid} uid={uid} person={person} isMe={isMe} state={state}
        connecting={!isMe && !participants[uid]}
        cameraStream={isMe ? voice.localCameraStream : remoteCameraStreams[uid]}
        volume={volumes[uid] ?? 1}
        onVolume={(v) => voice.setParticipantVolume(uid, v)}
        quality={voice.netQuality?.[uid]}
        menuItems={modItemsFor(uid, state)}
      />
    );
  });

  // A área de apresentação (telas transmitidas + vídeo/música da atividade):
  // no modo normal fica em destaque; no modo RPG é a "transmissão da mesa".
  const screensEl = (
    <div className={`vc-screens vc-screens-${Math.min(screens.length + (yt.active ? 1 : 0), 5)}`}>
      {yt.active && <YouTubeStage yt={yt} viewers={viewers} onAdd={(kind) => setYtPicker(kind || 'youtube')} />}
      {screens.map((s) => {
        // Volume desta transmissão (0–200%): o SOM DA TELA tem volume
        // próprio, separado da voz (igual ao Discord). Sem faixa de som
        // da tela: vale o volume da pessoa. O mesmo controle aparece
        // por cima do vídeo quando a tela está expandida (tela cheia).
        const streamName = memberFor(s.uid)?.displayName || 'transmissão';
        const volumeCtl = s.mine ? null : (voice.remoteScreenAudioStreams?.[s.uid] ? (
          <VolumeControl className="vc-vol-stream" name={streamName} volume={voice.streamVolumes?.[s.uid] ?? 1} onVolume={(v) => voice.setStreamVolume(s.uid, v)} label="Volume da transmissão" />
        ) : (
          <VolumeControl className="vc-vol-stream" name={streamName} volume={volumes[s.uid] ?? 1} onVolume={(v) => voice.setParticipantVolume(s.uid, v)} label="Volume da transmissão" />
        ));
        return (
          <div key={s.key} className="vc-screen">
            {/* Sem tela cheia na própria tela: evita o "espelho infinito". */}
            <VideoTile
              stream={s.stream} muted allowFullscreen={!s.mine} uid={s.mine ? null : s.uid} kind="screen" report={voice.reportVideoViewport}
              fullscreenExtras={volumeCtl && (
                <>
                  <span className="vc-fs-name"><Icon name="screen" size={14} /> {streamName}</span>
                  {volumeCtl}
                </>
              )}
            />
            <span className="vc-label"><Icon name="screen" size={14} /> {s.mine ? 'Sua tela' : streamName}</span>
            {volumeCtl}
            {!s.mine && voice.setScreenClosed && (
              <button
                type="button" className="vc-screen-close" onClick={() => voice.setScreenClosed(s.uid, true)}
                title="Fechar live (para de baixar o vídeo e o som dela)" aria-label={`Fechar a live de ${streamName}`}
              >
                <Icon name="close" size={16} />
              </button>
            )}
          </div>
        );
      })}
    </div>
  );
  const rpgOn = false; // call modo RPG desligada por enquanto (mesas no site do BLACKOUT)
  const cameraFor = (uid) => (uid === user.id ? (cameraOn ? voice.localCameraStream : null) : remoteCameraStreams[uid]);
  const renderCamera = (uid, stream) => <VideoTile stream={stream} muted allowFullscreen={false} uid={uid === user.id ? null : uid} kind="camera" report={voice.reportVideoViewport} />;

  return (
    <div className="vc">
      <CallHeader channel={channel} count={allUserIds.length}>
        {hasPresenter && !rpgOn && <ViewModeToggle mode={viewMode} onChange={changeViewMode} />}
      </CallHeader>
      <RecordingBanner voice={voice} meId={user.id} />
      {closedLives.length > 0 && (
        <div className="vc-closed-lives" role="group" aria-label="Lives fechadas">
          {closedLives.map((uid) => {
            const name = memberFor(uid)?.displayName || 'Alguém';
            return (
              <button key={uid} type="button" className="vc-closed-live" onClick={() => voice.setScreenClosed(uid, false)} title="Abrir a live de novo">
                <span className="vc-closed-live-dot" aria-hidden="true" />
                <span>{name} está ao vivo</span>
                <b><Icon name="play" size={13} /> Assistir</b>
              </button>
            );
          })}
        </div>
      )}
      <ReconnectBanner voice={voice} />
      <div className={`vc-stage${spotlight && !rpgOn ? ' is-spotlight' : ''}${rpgOn ? ' is-rpg' : ''}`}>
        {rpgOn ? (
          // Call modo RPG: a mesa (mestre no topo, 4 jogadores, histórico).
          <RpgTable
            channelId={channel.id} me={user} memberFor={memberFor} participants={participants}
            localSpeaking={localSpeaking} muted={muted} stage={hasPresenter ? screensEl : null}
            cameraFor={cameraFor} renderCamera={renderCamera} rosterKey={allUserIds.join(',')}
            onRollDice={() => setYtPicker('dice')}
          />
        ) : spotlight ? (
          <>
            {screensEl}
            <div className="vc-strip">{tiles}</div>
          </>
        ) : (
          <div className={`vc-grid vc-grid-${Math.min(allUserIds.length, 5)}`}>{tiles}</div>
        )}
        {/* Camada dos emojis flutuantes (I). */}
        {callDice.current && <CallDicePopup key={`${callDice.current.user?.id}-${callDice.current.at}`} event={callDice.current} onDone={callDice.done} />}
        {/* Legendas ao vivo do seu microfone (K). */}
        <LiveCaptions active={inThisCall} />
        {/* Baú da call: aparece de vez em quando, quem abrir primeiro leva. */}
        {inThisCall && <CallChest channelId={channel.id} meId={user?.id} />}
        {inThisCall && <CallTips channelId={channel.id} meId={user?.id} notice={tipNotice} onNoticeDone={clearTipNotice} />}
        {inThisCall && <CallDuels channelId={channel.id} meId={user?.id} />}
      </div>
      <MicSilentWarning voice={voice} />
      <YouTubeToast yt={yt} />
      <VoiceCallControls
        voice={voice} micLocked={false}
        screenLimitReached={!screenOn && Object.keys(remoteScreenStreams).length >= MAX_SCREEN_SHARES}
        onActivity={(kind) => {
          if (kind === 'dice') { setYtPicker('dice'); return; }
          // Só 1 atividade por vez na chamada: com uma rolando, abrir outra
          // diferente não dá (encerre a atual antes).
          const current = yt.active ? (yt.state?.mode === 'music' ? 'music' : 'youtube') : null;
          if (current && current !== (kind || 'youtube')) { yt.setError?.(`Já tem uma atividade na chamada (${current === 'music' ? 'Música' : 'YouTube - Assistir juntos'}). Encerre antes de abrir outra.`); return; }
          setYtPicker(kind || 'youtube');
        }}
        activeActivity={yt.active ? (yt.state?.mode === 'music' ? 'music' : 'youtube') : null}
      />
      {ytPicker === 'music' && <CallMusicPicker yt={yt} onClose={closeYtPicker} />}
      {ytPicker === 'dice' && <DicePicker where="call" onRoll={callDice.roll} onClose={closeYtPicker} />}
      {ytPicker && ytPicker !== 'music' && ytPicker !== 'dice' && <YouTubePicker yt={yt} onClose={closeYtPicker} />}
    </div>
  );
}

// "Reconectando…": a conexão de mídia caiu (wi-fi, 4G, celular bloqueado) e
// o engine está refazendo a sessão sozinho (ou a mídia está sendo refeita com
// credencial nova). A pessoa continua na sala; só avisamos pra ela não achar
// que travou. Some sozinho quando volta.
function ReconnectBanner({ voice }) {
  const r = voice?.reconnecting || (voice?.reconnectingProvider ? { attempt: 1 } : null);
  if (!r) return null;
  return (
    <div className="vc-backup-note vc-reconnect-note" role="status" aria-live="polite">
      <span className="vc-backup-dot" aria-hidden="true" />
      <span>Reconectando a chamada…{r.attempt > 1 ? ` (tentativa ${r.attempt})` : ''}</span>
    </div>
  );
}

// Alternador "Grade / Foco" (H). Aparece só quando há alguém transmitindo.
function ViewModeToggle({ mode, onChange }) {
  return (
    <div className="ce-viewmode" role="group" aria-label="Modo de exibição">
      <button type="button" className={mode !== 'grid' ? 'active' : ''} onClick={() => onChange('auto')} aria-pressed={mode !== 'grid'} title="Focar em quem apresenta">
        <Icon name="screen" size={14} /> Foco
      </button>
      <button type="button" className={mode === 'grid' ? 'active' : ''} onClick={() => onChange('grid')} aria-pressed={mode === 'grid'} title="Ver todo mundo em grade">
        <Icon name="people" size={14} /> Grade
      </button>
    </div>
  );
}

// Controle de volume individual (0% a 200%, lembrado por pessoa).
// Usado no bloco de cada pessoa e em cada transmissão de tela.
function VolumeControl({ name, volume, onVolume, className = '', label = 'Volume' }) {
  const [open, setOpen] = useState(false);
  usePopoverCoordination(open, () => setOpen(false));
  const wrapRef = useRef(null);
  useEffect(() => {
    if (!open) return undefined;
    const onDown = (e) => { if (!wrapRef.current?.contains(e.target)) setOpen(false); };
    const onKey = (e) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => { document.removeEventListener('mousedown', onDown); document.removeEventListener('keydown', onKey); };
  }, [open]);
  const pct = Math.round(volume * 100);
  return (
    <div ref={wrapRef} className={`vc-vol ${className}${open ? ' open' : ''}`}>
      <button
        type="button" className="vc-vol-btn" onClick={() => setOpen((v) => !v)}
        aria-label={`${label}: ${name}`} aria-expanded={open} title={`${label} (${pct}%)`}
      >
        <Icon name={volume === 0 ? 'volumeOff' : 'volume'} size={16} />
        {pct !== 100 && <span className="vc-vol-badge">{pct}%</span>}
      </button>
      {open && (
        <div className="vc-vol-pop" role="group" aria-label={`${label}: ${name}`}>
          <span className="vc-vol-value">{pct}%</span>
          <input
            type="range" min="0" max="2" step="0.05" value={volume}
            aria-label={`${label}: ${name}`}
            onChange={(e) => onVolume(parseFloat(e.target.value))}
          />
          <button type="button" className="vc-vol-reset" onClick={() => onVolume(1)} disabled={pct === 100}>100%</button>
        </div>
      )}
    </div>
  );
}

function PersonTile({ uid, person, isMe, state, connecting, cameraStream, volume, onVolume, extra, quality, menuItems }) {
  const tile = callTilePref(person);
  const color = tile.bg === 'plain' ? 'var(--bg-tertiary, #2b2d31)' : (person?.profileColor || 'var(--brand)');
  const banner = cameraStream ? null : tile.bg === 'image' ? tile.img : (tile.bg === 'banner' && person?.bannerUrl ? person.bannerUrl : null);
  const styledName = person && tile.name && hasCustomNameStyle(person);
  const report = useVoice()?.reportVideoViewport;
  const { openMenu } = useContextMenu();
  const hasMenu = Array.isArray(menuItems) && menuItems.length > 0;
  const modState = state.serverDeafened ? 'Ensurdecido no servidor' : state.serverMuted ? 'Silenciado no servidor' : null;
  return (
    <div
      className={`vc-tile${state.speaking && !state.muted ? ' is-speaking' : ''}${cameraStream ? ' has-video' : ''}${connecting ? ' is-connecting' : ''}${banner ? ' has-banner' : ''}${tile.bg === 'color' && !cameraStream ? ' is-colored' : ''}${tile.frame !== 'none' ? ` vc-frame-${tile.frame}${tile.frameColor ? ' has-frame-color' : ''}` : ''}${tile.dim && banner ? ' is-dimmed' : ''}`}
      style={{ '--tile-color': color, ...(tile.ring ? { '--tile-ring': tile.ring } : {}), ...(tile.wave ? { '--tile-wave': tile.wave } : {}), ...(tile.frameColor ? { '--tile-frame': tile.frameColor } : {}), ...(banner ? { '--tile-banner': `url(${JSON.stringify(proxyImage(banner))})` } : {}) }}
      onContextMenu={hasMenu ? (e) => openMenu(e, menuItems) : undefined}
    >
      {cameraStream && !connecting ? (
        <VideoTile stream={cameraStream} muted={isMe} uid={isMe ? null : uid} kind="camera" report={report} />
      ) : (
        <div className="vc-tile-avatar">
          <UserAvatar user={person || { displayName: uid }} size={84} />
        </div>
      )}
      {connecting && <span className="vc-tile-connecting">Conectando…</span>}

      {/* Sem a placa de identificação atrás do nome (pedido do dono, nov/2026:
          na call ficava feio). A placa continua na lista de membros e no perfil. */}
      <span className="vc-label">
        {modState ? (
          <span className="vc-label-muted vc-label-servermuted" title={modState} aria-label={modState}><Icon name="micOff" size={14} /></span>
        ) : state.muted ? <span className="vc-label-muted"><Icon name="micOff" size={14} /></span> : null}
        <span className={`truncate ${styledName ? nameStyleClassName(person, { fullEffect: true }) : ''}`} style={styledName ? nameStyleProps(person, { fullEffect: true }) : undefined}>{person?.displayName || uid}</span>
        {isMe && <span className="vc-label-me">(você)</span>}
        {state.screenSharing && <Icon name="screen" size={14} />}
        {!connecting && <QualityDot quality={quality} />}
      </span>

      {extra}

      {hasMenu && (
        <button
          type="button" className="vc-tile-mod" title="Moderação" aria-label={`Moderação de ${person?.displayName || 'participante'}`}
          onClick={(e) => openMenu(e, menuItems)}
        >
          ⋯
        </button>
      )}

      {!isMe && !connecting && (
        <VolumeControl name={person?.displayName || 'participante'} volume={volume} onVolume={onVolume} />
      )}
    </div>
  );
}

function StageView({ roles, members, channel, memberFor }) {
  const voice = useVoice();
  const { user } = useAuth();
  const { participants, remoteCameraStreams, cameraOn, muted, myRole, handsRaised, volumes, localSpeaking } = voice;

  const myPerms = getMyCommunityPermissions(roles, members, user.id, user.platformRole);
  const isModerator = user.platformRole === 'ADMIN'
    || hasPermission(myPerms, 'MUTE_MEMBERS') || hasPermission(myPerms, 'MOVE_MEMBERS') || hasPermission(myPerms, 'MANAGE_CHANNELS');

  const allIds = [...new Set([user.id, ...Object.keys(participants)])];
  const roleOf = (uid) => (uid === user.id ? myRole : (participants[uid]?.role || 'audience'));
  const speakers = allIds.filter((uid) => roleOf(uid) === 'speaker');
  const audience = allIds.filter((uid) => roleOf(uid) === 'audience');

  return (
    <div className="vc">
      <CallHeader channel={channel} count={allIds.length} isStage />
      <div className="vc-stage vc-stage-scroll">
        <h3 className="vc-section">No palco · {speakers.length}</h3>
        {speakers.length === 0 && <p className="vc-muted">Ninguém no palco ainda.</p>}
        <div className={`vc-grid vc-grid-${Math.min(speakers.length || 1, 5)}`}>
          {speakers.map((uid) => {
            const isMe = uid === user.id;
            const person = isMe ? user : memberFor(uid);
            const state = isMe ? { muted, video: cameraOn, speaking: localSpeaking, serverMuted: voice.serverMuted, serverDeafened: voice.serverDeafened } : (participants[uid] || {});
            return (
              <PersonTile
                key={uid} uid={uid} person={person} isMe={isMe} state={state} connecting={false}
                menuItems={buildVoiceModerationItems({ voice, channelId: channel.id, target: { userId: uid, ...state }, myPerms, myUserId: user.id })}
                cameraStream={isMe ? voice.localCameraStream : remoteCameraStreams[uid]}
                volume={volumes[uid] ?? 1} onVolume={(v) => voice.setParticipantVolume(uid, v)}
                quality={voice.netQuality?.[uid]}
                extra={(isMe || isModerator) && (
                  <button
                    type="button" className="vc-tile-action"
                    onClick={() => (isMe ? voice.stepDownFromStage() : voice.setParticipantRole(uid, 'audience'))}
                  >
                    {isMe ? 'Descer do palco' : 'Tirar do palco'}
                  </button>
                )}
              />
            );
          })}
        </div>

        <h3 className="vc-section">Plateia · {audience.length}</h3>
        <ul className="vc-audience">
          {audience.map((uid) => {
            const isMe = uid === user.id;
            const person = isMe ? user : memberFor(uid);
            return (
              <li key={uid} className={handsRaised[uid] ? 'has-hand' : ''}>
                <UserAvatar user={person || { displayName: uid }} size={32} />
                <span className={`truncate ${person && hasCustomNameStyle(person) ? nameStyleClassName(person, { fullEffect: true }) : ''}`} style={person && hasCustomNameStyle(person) ? nameStyleProps(person, { fullEffect: true }) : undefined}>{person?.displayName || uid}</span>
        {isMe && <span className="vc-label-me">(você)</span>}
                {handsRaised[uid] && <span className="vc-hand" title="Pediu para falar"><Icon name="hand" size={15} /></span>}
                {isModerator && !isMe && (
                  <button type="button" className="vc-link" onClick={() => voice.setParticipantRole(uid, 'speaker')}>Convidar</button>
                )}
              </li>
            );
          })}
        </ul>

        {myRole === 'audience' && (
          <button type="button" className={`vc-hand-btn${handsRaised[user.id] ? ' active' : ''}`} onClick={() => voice.raiseHand(!handsRaised[user.id])}>
            <Icon name="hand" size={18} /> {handsRaised[user.id] ? 'Mão levantada · cancelar' : 'Pedir para falar'}
          </button>
        )}
      </div>
      {myRole !== 'audience' && <MicSilentWarning voice={voice} />}
      <VoiceCallControls voice={voice} micLocked={myRole === 'audience'} />
    </div>
  );
}

function ControlButton({ icon, label, onClick, disabled, active, danger, title }) {
  return (
    <button
      type="button" onClick={onClick} disabled={disabled} title={title || label} aria-label={label} aria-pressed={active || undefined}
      className={`vc-ctrl${active ? ' is-active' : ''}${danger ? ' is-danger' : ''}`}
    >
      <Icon name={icon} size={21} />
      <span className="vc-ctrl-label">{label}</span>
    </button>
  );
}

// Telas ao mesmo tempo numa chamada (o servidor de mídia recusa a 4ª).
const MAX_SCREEN_SHARES = 3;

function VoiceCallControls({ voice, micLocked, onActivity, screenLimitReached = false, activeActivity = null }) {
  const { muted, micMissing, deafened, cameraOn, screenOn } = voice;
  const [showScreenShareMenu, setShowScreenShareMenu] = useState(false);
  const isNativeApp = typeof window !== 'undefined' && !!window.Capacitor?.isNativePlatform?.();
  const screenShareSupported = !isNativeApp && typeof navigator !== 'undefined' && !!navigator.mediaDevices?.getDisplayMedia;
  const lockedTitle = 'Você está na plateia: peça para falar';

  return (
    <div className="vc-dock-wrap">
      <div className="vc-dock" role="toolbar" aria-label="Controles da chamada">
        <div className={`vc-ctrl-split${muted || micMissing ? ' is-danger' : ''}`}>
          <ControlButton
            icon={micLocked ? 'hand' : (muted || micMissing ? 'micOff' : 'mic')}
            label={micLocked ? 'Plateia' : micMissing ? 'Sem microfone' : muted ? 'Ativar mic' : 'Silenciar'}
            title={micLocked ? lockedTitle : micMissing ? 'Microfone não encontrado: clique para tentar de novo' : undefined}
            onClick={voice.toggleMute} disabled={micLocked} danger={muted || micMissing}
          />
          {!micLocked && <AudioDeviceQuickMenu voice={voice} />}
        </div>
        <ControlButton
          icon={deafened ? 'headphonesOff' : 'headphones'}
          label={deafened ? 'Voltar a ouvir' : 'Ensurdecer'}
          onClick={voice.toggleDeafen} danger={deafened}
        />
        <span className="vc-dock-sep" aria-hidden="true" />
        <ControlButton
          icon="camera" label={cameraOn ? 'Desligar câmera' : 'Câmera'}
          title={micLocked ? lockedTitle : undefined}
          onClick={voice.toggleCamera} disabled={micLocked} active={cameraOn}
        />
        <ControlButton
          icon="screen" label={screenOn ? 'Parar tela' : (screenLimitReached ? 'Limite de telas' : 'Transmitir tela')}
          title={micLocked ? lockedTitle
            : !screenShareSupported ? (isNativeApp ? 'Transmitir tela ainda não funciona no app Android: use o navegador' : 'Este navegador não permite transmitir a tela')
              : screenLimitReached ? `A chamada já tem ${MAX_SCREEN_SHARES} telas sendo transmitidas` : undefined}
          onClick={() => (screenOn ? voice.toggleScreenShare() : setShowScreenShareMenu(true))}
          disabled={micLocked || !screenShareSupported || screenLimitReached} active={screenOn}
        />
        {/* Transmitindo: troca 720p/1080p e 15/30/60 FPS sem parar. */}
        {screenOn && <ScreenQualityMenu voice={voice} className="vc-sqm" />}
        {/* Soundboard: agora dentro de Atividades (nov/2026). */}
        {/* Sala de estudos (Pomodoro na call) REMOVIDA da chamada (pedido do dono,
            nov/2026) — o código fica em voice/FocusRoom.jsx e server/src/sockets/focusRoom.js. */}
        {(onActivity || !micLocked) && <span className="vc-dock-sep" aria-hidden="true" />}
        {onActivity && <ActivitiesButton onPick={onActivity} active={activeActivity} channelId={!micLocked ? voice?.call?.channelId : null} />}
        {!micLocked && <RecordButton voice={voice} />}
        <span className="vc-dock-sep" aria-hidden="true" />
        <button type="button" className="vc-ctrl vc-leave" onClick={voice.leaveChannel} aria-label="Sair da chamada" title="Sair da chamada">
          <Icon name="leave" size={22} />
          <span className="vc-ctrl-label">Sair</span>
        </button>
      </div>
      {showScreenShareMenu && (
        <ScreenShareModal
          onClose={() => setShowScreenShareMenu(false)}
          onShare={(options) => voice.toggleScreenShare(options)}
        />
      )}
    </div>
  );
}

// uid/kind/report: vídeo REMOTO — conta pro engine se está visível e o
// tamanho (pausa o que ninguém vê; camada do simulcast pelo tamanho).
// `fullscreenExtras`: controles que precisam continuar à mão com a tela
// expandida (o volume da transmissão fica FORA do elemento que vai pra tela
// cheia, então sumia) — entram por cima do vídeo só nesse modo.
function VideoTile({ stream, muted, allowFullscreen, uid = null, kind = 'camera', report = null, fullscreenExtras = null }) {
  const ref = useRef(null);
  const wrapRef = useRef(null);
  const [isFullscreen, setIsFullscreen] = useState(false);
  useVideoViewport(wrapRef, { uid, kind, report, enabled: !!uid && !!stream });

  useEffect(() => {
    if (ref.current) ref.current.srcObject = stream;
  }, [stream]);

  useEffect(() => {
    if (!allowFullscreen) return undefined;
    const onChange = () => setIsFullscreen(document.fullscreenElement === wrapRef.current);
    document.addEventListener('fullscreenchange', onChange);
    return () => document.removeEventListener('fullscreenchange', onChange);
  }, [allowFullscreen]);

  const toggleFullscreen = () => {
    if (document.fullscreenElement === wrapRef.current) {
      document.exitFullscreen().catch(() => {});
    } else if (wrapRef.current?.requestFullscreen) {
      wrapRef.current.requestFullscreen().catch(() => {});
    }
  };

  return (
    <div ref={wrapRef} className="video-tile-wrap vc-video">
      <video ref={ref} autoPlay playsInline muted={muted} />
      {isFullscreen && fullscreenExtras && <div className="vc-fs-extras">{fullscreenExtras}</div>}
      {allowFullscreen && (
        <button
          type="button" className="vc-fullscreen" onClick={toggleFullscreen}
          aria-label={isFullscreen ? 'Sair da tela cheia' : 'Tela cheia'} title={isFullscreen ? 'Sair da tela cheia' : 'Tela cheia'}
        >
          <Icon name={isFullscreen ? 'shrink' : 'expand'} size={18} />
        </button>
      )}
    </div>
  );
}
