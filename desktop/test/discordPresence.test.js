'use strict';
// Presença no Discord: conversa com um "Discord de mentira" (um socket local
// que fala o mesmo protocolo) e confere o que o app manda.
const test = require('node:test');
const assert = require('node:assert');
const net = require('net');
const os = require('os');
const path = require('path');
const fs = require('fs');
const { createDiscordPresence, buildActivity, viewFromUrl, ipcPaths, encode, createDecoder, SITE_URL } = require('../discordPresence');

function fakeDiscord(sockPath) {
  const got = [];
  const server = net.createServer((c) => {
    c.on('data', createDecoder((op, data) => {
      got.push({ op, data });
      if (op === 0) c.write(encode(1, { cmd: 'DISPATCH', evt: 'READY', data: { v: 1 } }));
    }));
  });
  return new Promise((resolve) => server.listen(sockPath, () => resolve({ server, got })));
}

const waitFor = async (fn, ms = 3000) => {
  const end = Date.now() + ms;
  while (Date.now() < end) { if (fn()) return true; await new Promise((r) => setTimeout(r, 20)); }
  return false;
};

test('sem Application ID fica desligado e não tenta conectar', () => {
  let tried = false;
  const p = createDiscordPresence({ clientId: '', connect: () => { tried = true; throw new Error('x'); } });
  assert.strictEqual(p.enabled, false);
  assert.strictEqual(p.start(), false);
  assert.strictEqual(tried, false);
});

test('atividade tem a logo, o que a pessoa está fazendo e os dois botões', () => {
  const a = buildActivity({ startedAt: 123, view: viewFromUrl('https://projectclub.com.br/loja/colecao/x') });
  assert.deepStrictEqual(a.buttons, [{ label: 'Abrir o Project Club', url: SITE_URL }, { label: 'Baixar o app', url: `${SITE_URL}/site#download` }]);
  assert.match(a.assets.large_image, /^https:\/\/.+\.png$/);
  assert.strictEqual(a.details, 'Dando uma olhada na Loja');
  assert.strictEqual(a.assets.small_image, `${SITE_URL}/discord/loja.png`);
  assert.strictEqual(a.timestamps.start, 123);
  for (const b of a.buttons) assert.ok(b.label.length <= 32, 'o Discord corta rótulo de botão com mais de 32 letras');
  for (const t of [a.details, a.state, a.assets.large_text, a.assets.small_text]) assert.ok(t.length >= 2 && t.length <= 128);
});

test('cada ícone pequeno usado existe em client/public/discord', () => {
  const dir = path.join(__dirname, '..', '..', 'client', 'public', 'discord');
  const urls = ['/channels/1', '/dm/2', '/loja', '/economia', '/jogos', '/perfil/3', '/eventos', '/forum', '/clans', '/figurinhas', '/login', '/qualquer']
    .map((u) => buildActivity({ view: viewFromUrl(`https://x.test${u}`) }).assets.small_image);
  for (const v of [{ me: true }, { me: true, muted: true }, { me: true, deafened: true }]) urls.push(buildActivity({ voice: { channelName: 'Sala', people: [v] } }).assets.small_image);
  for (const u of urls) assert.ok(fs.existsSync(path.join(dir, path.basename(u))), u);
});

test('páginas viram o texto certo (e o começo do caminho não confunde /dms com /dm)', () => {
  assert.strictEqual(viewFromUrl('https://x.test/channels/abc').details, 'Conversando no chat');
  assert.strictEqual(viewFromUrl('https://x.test/dms').details, 'Nas mensagens diretas');
  assert.strictEqual(viewFromUrl('https://x.test/u/9').details, 'Vendo perfis e conquistas');
  assert.strictEqual(viewFromUrl('https://x.test/usuarios').details, 'Na comunidade');
  assert.strictEqual(viewFromUrl('nada').details, 'Na comunidade');
});

test('em call: nome da call, quantas pessoas, mudo/surdo e o tempo desde que entrou', () => {
  const a = buildActivity({ startedAt: 1, voice: { channelName: 'Jogatina', since: 500, people: [{ me: true, muted: true }, {}, {}] } });
  assert.strictEqual(a.details, 'Em call · Jogatina');
  assert.strictEqual(a.state, 'Conversando com 2 pessoas');
  assert.strictEqual(a.assets.small_text, 'Microfone desligado');
  assert.strictEqual(a.timestamps.start, 500);
  const sozinho = buildActivity({ voice: { channelName: 'Sala', people: [{ me: true, deafened: true }] } });
  assert.strictEqual(sozinho.state, 'Esperando a galera chegar');
  assert.strictEqual(sozinho.assets.small_text, 'Som desligado');
  assert.ok(buildActivity({ voice: { channelName: 'x'.repeat(300), people: [] } }).details.length <= 128);
});

test('caminhos do Discord: pipes no Windows, sockets no Linux (inclui Flatpak)', () => {
  assert.strictEqual(ipcPaths('win32', {})[0], '\\\\?\\pipe\\discord-ipc-0');
  const linux = ipcPaths('linux', { XDG_RUNTIME_DIR: '/run/user/1000' });
  assert.ok(linux.includes('/run/user/1000/discord-ipc-0'));
  assert.ok(linux.some((p) => p.includes('com.discordapp.Discord')));
});

test('decodificador junta mensagens que chegam picadas', () => {
  const seen = [];
  const dec = createDecoder((op, data) => seen.push([op, data]));
  const buf = Buffer.concat([encode(1, { a: 1 }), encode(3, { b: 2 })]);
  dec(buf.subarray(0, 5)); dec(buf.subarray(5, 20)); dec(buf.subarray(20));
  assert.deepStrictEqual(seen, [[1, { a: 1 }], [3, { b: 2 }]]);
});

test('conecta no Discord, apresenta o app e mostra a atividade; pula o canal que não existe', { skip: process.platform === 'win32' }, async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'pc-discord-'));
  const sock = path.join(dir, 'discord-ipc-1');
  const { server, got } = await fakeDiscord(sock);
  const p = createDiscordPresence({ clientId: '111', paths: [path.join(dir, 'discord-ipc-0'), sock], pid: 42, log: () => {}, debounceMs: 50, minGapMs: 100 });
  try {
    assert.strictEqual(p.start(), true);
    assert.ok(await waitFor(() => got.length >= 2), 'devia receber o aperto de mão e a atividade');
    assert.deepStrictEqual(got[0], { op: 0, data: { v: 1, client_id: '111' } });
    assert.strictEqual(got[1].data.cmd, 'SET_ACTIVITY');
    assert.strictEqual(got[1].data.args.pid, 42);
    assert.strictEqual(got[1].data.args.activity.buttons[0].url, SITE_URL);
    assert.ok(p.isReady());
    // Muda de página e entra numa call: junta tudo e manda de novo, sem
    // reenviar quando só muda quem está falando.
    p.setView('https://x.test/loja');
    p.setVoice({ channelName: 'Jogatina', people: [{ me: true }, { speaking: true }] });
    assert.ok(await waitFor(() => got.length >= 3, 3000), 'devia mandar a atividade nova');
    assert.strictEqual(got[2].data.args.activity.details, 'Em call · Jogatina');
    p.setVoice({ channelName: 'Jogatina', people: [{ me: true, speaking: true }, { speaking: false }] });
    await new Promise((r) => setTimeout(r, 400));
    assert.strictEqual(got.length, 3, 'falar/calar não troca a presença');
  } finally {
    p.stop();
    server.close();
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('Discord fechado: não quebra e tenta de novo depois', async () => {
  let tries = 0;
  const p = createDiscordPresence({
    clientId: '111', paths: ['nao-existe'], retryMs: 30, log: () => {},
    connect: () => { tries++; const s = new net.Socket(); setImmediate(() => s.emit('error', new Error('ENOENT'))); return s; },
  });
  p.start();
  assert.ok(await waitFor(() => tries >= 3, 2000), 'devia tentar de novo');
  p.stop();
  const depois = tries;
  await new Promise((r) => setTimeout(r, 120));
  assert.strictEqual(tries, depois, 'depois de parar não tenta mais');
});
