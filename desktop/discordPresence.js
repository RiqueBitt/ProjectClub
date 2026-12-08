'use strict';
// Presença no Discord ("Jogando Project Club"): o que a pessoa está fazendo
// no app (chat, Loja, jogos... ou a call em que está, com quantas pessoas e
// se está muda), um ícone colorido pra cada coisa e dois botões (abrir o
// site e baixar o app).
//
// Enquanto o app do PC está aberto, ele conversa com o Discord do próprio
// computador pelo canal local que o Discord abre pra isso (o mesmo que os
// jogos usam): no Windows é o pipe \\?\pipe\discord-ipc-N, no Linux um
// socket discord-ipc-N na pasta temporária. Nada passa pela internet e não
// precisa de senha nem de token: só o número público do aplicativo
// (Application ID) que foi criado no Discord Developer.
//
// Se o Discord estiver fechado, tenta de novo de tempos em tempos, sem
// atrapalhar nada. Quando o app fecha, a presença some sozinha (o Discord
// limpa ao perder a conexão).

const net = require('net');
const path = require('path');

// Application ID do aplicativo "Project Club" no Discord Developer.
// É público (aparece em qualquer link de convite); NÃO é o Client Secret.
const DEFAULT_CLIENT_ID = '1576602436347502732';
const SITE_URL = 'https://projectclub.com.br';
const LOGO_URL = 'https://projectclub.com.br/icon-512.png';
const RETRY_MS = 30000;

const OP = { HANDSHAKE: 0, FRAME: 1, CLOSE: 2, PING: 3, PONG: 4 };

function encode(op, data) {
  const json = Buffer.from(JSON.stringify(data), 'utf8');
  const head = Buffer.alloc(8);
  head.writeInt32LE(op, 0);
  head.writeInt32LE(json.length, 4);
  return Buffer.concat([head, json]);
}

// Junta os pedaços que chegam e devolve as mensagens completas.
function createDecoder(onMessage) {
  let buf = Buffer.alloc(0);
  return (chunk) => {
    buf = Buffer.concat([buf, chunk]);
    while (buf.length >= 8) {
      const op = buf.readInt32LE(0);
      const len = buf.readInt32LE(4);
      if (len < 0 || len > 1 << 20) { buf = Buffer.alloc(0); return; }
      if (buf.length < 8 + len) return;
      const body = buf.subarray(8, 8 + len).toString('utf8');
      buf = buf.subarray(8 + len);
      let data = null;
      try { data = JSON.parse(body); } catch { data = null; }
      onMessage(op, data);
    }
  };
}

function ipcPaths(platform = process.platform, env = process.env) {
  const out = [];
  if (platform === 'win32') {
    for (let i = 0; i < 10; i++) out.push(`\\\\?\\pipe\\discord-ipc-${i}`);
    return out;
  }
  const base = env.XDG_RUNTIME_DIR || env.TMPDIR || env.TMP || env.TEMP || '/tmp';
  // Discord normal, Flatpak e Snap.
  const dirs = [base, path.join(base, 'app', 'com.discordapp.Discord'), path.join(base, 'snap.discord')];
  for (const dir of dirs) for (let i = 0; i < 10; i++) out.push(path.join(dir, `discord-ipc-${i}`));
  return out;
}

// Onde a pessoa está no app → o que aparece no Discord. A ordem importa
// (o primeiro começo de caminho que bate vence). icon = arquivo em
// client/public/discord/<icon>.png (ver desktop/scripts/discord-icones.mjs).
const VIEWS = [
  [['/channels', '/canal'], 'Conversando no chat', 'chat', 'Chat da comunidade'],
  [['/dm', '/dms', '/conversations'], 'Nas mensagens diretas', 'dm', 'Mensagens diretas'],
  [['/loja'], 'Dando uma olhada na Loja', 'loja', 'Loja'],
  [['/economia', '/carteira', '/missoes', '/sorteio'], 'Cuidando da carteira', 'carteira', 'Economia'],
  [['/jogos', '/mod/', '/modpack', '/minijogos', '/mesa', '/partidas'], 'Na central de jogos', 'jogos', 'Jogos'],
  [['/perfil', '/u/', '/profile', '/conquistas', '/progresso', '/rank'], 'Vendo perfis e conquistas', 'perfil', 'Perfis'],
  [['/eventos', '/evento', '/anuncios', '/comunidade/eventos', '/retrospectiva'], 'Vendo os eventos', 'eventos', 'Eventos'],
  [['/forum', '/posts', '/wiki', '/blog'], 'Lendo o fórum', 'forum', 'Fórum'],
  [['/clans'], 'Reunido com o clã', 'cla', 'Clãs'],
  [['/cartas', '/figurinhas'], 'Colecionando figurinhas', 'figurinhas', 'Figurinhas'],
  [['/login', '/register', '/entrar-qr', '/forgot-password'], 'Entrando no clube', 'inicio', 'Entrando'],
];
const DEFAULT_VIEW = { details: 'Na comunidade', icon: 'inicio', text: 'Project Club' };

function viewFromUrl(url) {
  let p = '/';
  try { p = new URL(url).pathname || '/'; } catch { p = typeof url === 'string' && url.startsWith('/') ? url : '/'; }
  for (const [prefixes, details, icon, text] of VIEWS) {
    if (prefixes.some((x) => p === x || p.startsWith(x.endsWith('/') ? x : `${x}/`) || p === x.replace(/\/$/, ''))) return { details, icon, text };
  }
  return DEFAULT_VIEW;
}

// O Discord corta em 128 caracteres e recusa texto com menos de 2.
const fit = (t) => {
  const s = String(t || '').replace(/\s+/g, ' ').trim();
  if (s.length < 2) return undefined;
  return s.length > 128 ? `${s.slice(0, 127)}…` : s;
};

const https = (u) => (typeof u === 'string' && /^https:\/\/\S+$/.test(u) && u.length <= 256 ? u : null);

// voice: o mesmo retrato que vai pra sobreposição de voz do app
// ({ channelName, people: [{ me, muted, deafened }], since }), ou null.
// game: jogo aberto no PC (detector de jogos do app: { name, imageUrl, startedAt }).
// info: dados da conta que o site manda ({ level }).
function buildActivity({ startedAt, view, voice, game, info, siteUrl = SITE_URL, logoUrl = LOGO_URL } = {}) {
  const art = (name) => `${siteUrl}/discord/arte-${name}.png`;
  const level = info && Number.isInteger(info.level) && info.level > 0 ? info.level : null;
  const activity = {
    assets: {
      // O logo fica no círculo pequeno; o quadrado grande mostra o que a
      // pessoa está fazendo agora.
      small_image: logoUrl,
      small_text: level ? `Project Club · Nível ${level}` : 'Project Club',
    },
    buttons: [
      { label: 'Abrir o Project Club', url: siteUrl },
      { label: 'Baixar o app', url: `${siteUrl}/site#download` },
    ],
    instance: false,
  };
  const people = voice && Array.isArray(voice.people) ? voice.people : [];
  const me = people.find((x) => x && x.me) || {};
  const others = Math.max(0, people.length - 1);
  const inCall = !!(voice && voice.channelName);
  const callLine = others === 0 ? 'Esperando a galera chegar' : `Conversando com ${others} ${others === 1 ? 'pessoa' : 'pessoas'}`;
  const gameName = game && fit(game.name);

  if (gameName) {
    activity.details = fit(`Jogando ${gameName}`);
    activity.state = inCall ? fit(`Em call · ${voice.channelName}`) : 'Com a turma do Project Club';
    Object.assign(activity.assets, { large_image: https(game.imageUrl) || art('jogos'), large_text: gameName });
    if (game.startedAt) activity.timestamps = { start: game.startedAt };
  } else if (inCall) {
    const callArt = me.deafened ? 'call-surdo' : me.muted ? 'call-mudo' : 'call';
    const callText = me.deafened ? 'Na call (som desligado)' : me.muted ? 'Na call (microfone desligado)' : 'Na call';
    activity.details = fit(`Em call · ${voice.channelName}`);
    activity.state = callLine;
    Object.assign(activity.assets, { large_image: art(callArt), large_text: callText });
    if (voice.since) activity.timestamps = { start: voice.since };
  } else {
    const v = view || DEFAULT_VIEW;
    activity.details = fit(v.details);
    activity.state = level ? `Nível ${level} · no app do PC` : 'No app do PC';
    Object.assign(activity.assets, { large_image: art(v.icon), large_text: v.text });
  }
  if (!activity.timestamps && startedAt) activity.timestamps = { start: startedAt };
  return activity;
}

function createDiscordPresence({
  clientId = process.env.PC_DISCORD_CLIENT_ID || DEFAULT_CLIENT_ID,
  paths = ipcPaths(),
  connect = (p) => net.createConnection(p),
  retryMs = RETRY_MS,
  pid = process.pid,
  log = (...a) => console.log('[discord]', ...a),
  debounceMs = 1500,
  minGapMs = 4500,
  now = Date.now,
} = {}) {
  let socket = null;
  let ready = false;
  let stopped = true;
  let retryTimer = null;
  let nonce = 0;
  const startedAt = Date.now();
  let view = DEFAULT_VIEW;
  let voice = null; // { channelName, people, since }
  let game = null; // { name, imageUrl, startedAt }
  let info = null; // { level }
  let lastSentKey = '';
  let lastSentAt = 0;
  let pushTimer = null;

  function send(op, data) {
    if (socket && !socket.destroyed) socket.write(encode(op, data));
  }

  function setActivity() {
    const activity = buildActivity({ startedAt, view, voice, game, info });
    lastSentKey = JSON.stringify(activity);
    lastSentAt = now();
    send(OP.FRAME, { cmd: 'SET_ACTIVITY', args: { pid, activity }, nonce: String(++nonce) });
  }

  // O Discord aceita no máximo 5 trocas a cada 20s: junta as mudanças e
  // manda no máximo uma a cada minGapMs (e nada se não mudou).
  function schedulePush() {
    if (!ready || pushTimer) return;
    const wait = Math.max(debounceMs, minGapMs - (now() - lastSentAt));
    pushTimer = setTimeout(() => {
      pushTimer = null;
      if (!ready) return;
      if (JSON.stringify(buildActivity({ startedAt, view, voice, game, info })) !== lastSentKey) setActivity();
    }, wait);
    if (pushTimer.unref) pushTimer.unref();
  }

  function scheduleRetry() {
    if (stopped || retryTimer) return;
    retryTimer = setTimeout(() => { retryTimer = null; tryConnect(0); }, retryMs);
    if (retryTimer.unref) retryTimer.unref();
  }

  function drop() {
    ready = false;
    if (socket) { socket.removeAllListeners(); socket.on('error', () => {}); socket.destroy(); socket = null; }
  }

  function tryConnect(i) {
    if (stopped) return;
    if (i >= paths.length) { scheduleRetry(); return; }
    let s;
    try { s = connect(paths[i]); } catch { tryConnect(i + 1); return; }
    let opened = false;
    s.once('error', () => { if (!opened) { s.destroy(); tryConnect(i + 1); } });
    s.once('connect', () => {
      opened = true;
      socket = s;
      s.on('data', createDecoder((op, data) => {
        if (op === OP.PING) { send(OP.PONG, data); return; }
        if (op === OP.CLOSE) { log('o Discord fechou a conversa:', data?.message || data?.code || ''); drop(); scheduleRetry(); return; }
        if (op !== OP.FRAME || !data) return;
        if (data.cmd === 'DISPATCH' && data.evt === 'READY') { ready = true; setActivity(); return; }
        if (data.evt === 'ERROR') log('erro do Discord:', data.data?.message || '');
      }));
      s.on('error', () => {});
      s.on('close', () => { drop(); scheduleRetry(); });
      send(OP.HANDSHAKE, { v: 1, client_id: clientId });
    });
  }

  return {
    enabled: Boolean(clientId),
    start() {
      if (!clientId || !stopped) return false;
      stopped = false;
      tryConnect(0);
      return true;
    },
    stop() {
      stopped = true;
      if (retryTimer) { clearTimeout(retryTimer); retryTimer = null; }
      if (pushTimer) { clearTimeout(pushTimer); pushTimer = null; }
      if (socket && ready) send(OP.FRAME, { cmd: 'SET_ACTIVITY', args: { pid }, nonce: String(++nonce) });
      drop();
    },
    isReady: () => ready,
    // Página aberta no app (URL da janela principal).
    setView(url) {
      const next = viewFromUrl(url);
      if (next.details === view.details) return;
      view = next;
      schedulePush();
    },
    // Jogo aberto no PC (detector de jogos do app), ou null.
    setGame(activity) {
      const g = activity && (activity.type === 'game' ? activity : activity.playingGame);
      const next = g && g.name ? { name: String(g.name), imageUrl: g.imageUrl || null, startedAt: g.startedAt || (game && game.name === g.name ? game.startedAt : now()) } : null;
      if ((next && next.name) === (game && game.name)) return;
      game = next;
      schedulePush();
    },
    // Dados da conta que o site manda (nível).
    setInfo(payload) {
      const level = payload && Number.isInteger(payload.level) ? payload.level : null;
      if ((info && info.level) === level) return;
      info = level ? { level } : null;
      schedulePush();
    },
    // Retrato da call (o mesmo da sobreposição de voz), ou null ao sair.
    setVoice(payload) {
      if (!payload || !payload.channelName) {
        if (!voice) return;
        voice = null;
      } else {
        const people = Array.isArray(payload.people) ? payload.people : [];
        const me = people.find((x) => x && x.me) || {};
        const sameCall = voice && voice.channelName === payload.channelName;
        const next = {
          channelName: String(payload.channelName),
          people: people.map((x) => ({ me: !!(x && x.me), muted: !!(x && x.muted), deafened: !!(x && x.deafened) })),
          since: sameCall ? voice.since : now(),
        };
        // Quem está falando muda o tempo todo e não aparece no Discord:
        // só conta mudar a call, o número de pessoas ou o mudo/surdo.
        const prevMe = voice ? (voice.people.find((x) => x.me) || {}) : {};
        if (sameCall && voice.people.length === next.people.length && !!prevMe.muted === !!me.muted && !!prevMe.deafened === !!me.deafened) return;
        voice = next;
      }
      schedulePush();
    },
  };
}

module.exports = { createDiscordPresence, buildActivity, viewFromUrl, ipcPaths, encode, createDecoder, DEFAULT_CLIENT_ID, SITE_URL };
