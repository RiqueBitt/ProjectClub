// Lista de quem está em cada call: o app se conserta sozinho quando um aviso
// do servidor se perde ("saí da call e continuo aparecendo nela, com o tempo
// contando"). Regras puras em src/voice/rosterHeal.js + como o VoiceContext
// as usa. Também: placa de identificação fora da call e aviso de versão nova
// no app do computador.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { dropFromRoster, ghostChannelsOfMe, canResyncNow, ROSTER_RESYNC_MIN_GAP_MS } from '../src/voice/rosterHeal.js';

const read = (p) => fs.readFileSync(new URL(`../src/${p}`, import.meta.url), 'utf8');
const P = (id) => ({ userId: id, muted: false });

test('sair: some da própria lista na hora; canal vazio também perde o tempo da call', () => {
  const roster = { c1: [P('eu'), P('ana')], c2: [P('eu')] };
  const a = dropFromRoster(roster, 'c1', 'eu');
  assert.deepEqual(a.roster.c1, [P('ana')]);
  assert.equal(a.changed, true);
  assert.equal(a.emptied, false);
  assert.equal(a.roster.c2, roster.c2, 'os outros canais ficam como estavam');
  assert.deepEqual(roster.c1.map((p) => p.userId), ['eu', 'ana'], 'não mexe na lista original');

  const b = dropFromRoster(roster, 'c2', 'eu');
  assert.deepEqual(b.roster.c2, []);
  assert.equal(b.emptied, true);

  // Não estava na lista (ou canal sem lista): devolve igual.
  const c = dropFromRoster(roster, 'c1', 'outro');
  assert.equal(c.changed, false);
  assert.equal(c.roster, roster);
  assert.equal(dropFromRoster(roster, 'nada', 'eu').changed, false);
  assert.deepEqual(dropFromRoster(undefined, 'c1', 'eu'), { roster: {}, emptied: false, changed: false });
  // Id numérico e texto são a mesma pessoa.
  assert.equal(dropFromRoster({ c1: [{ userId: 7 }] }, 'c1', '7').emptied, true);
});

test('me vejo numa call em que este aparelho não está: avisa uma vez por aparição', () => {
  const roster = { c1: [P('eu'), P('ana')], c2: [P('bia')] };
  // Não estou em call nenhuma aqui: é fantasma (ou outro aparelho) → avisa.
  let r = ghostChannelsOfMe({ roster, myId: 'eu', told: new Set() });
  assert.deepEqual(r.tell, ['c1']);
  // Continuo na lista (estou na call por outro aparelho): não repete.
  r = ghostChannelsOfMe({ roster, myId: 'eu', told: r.told });
  assert.deepEqual(r.tell, []);
  assert.deepEqual([...r.told], ['c1']);
  // Sumi e apareci de novo: avisa outra vez.
  r = ghostChannelsOfMe({ roster: { c1: [P('ana')] }, myId: 'eu', told: r.told });
  assert.deepEqual([...r.told], []);
  r = ghostChannelsOfMe({ roster, myId: 'eu', told: r.told });
  assert.deepEqual(r.tell, ['c1']);
});

test('call em que estou (ou estou entrando) nunca é tratada como fantasma', () => {
  const roster = { c1: [P('eu')], c2: [P('eu')] };
  assert.deepEqual(ghostChannelsOfMe({ roster, myId: 'eu', activeChannelId: 'c1' }).tell, ['c2']);
  assert.deepEqual(ghostChannelsOfMe({ roster, myId: 'eu', joiningChannelId: 'c2', activeChannelId: 'c1' }).tell, []);
  // Saí de c1 e continuo aparecendo: aí sim avisa (não fica "já avisado" por ter estado nela).
  const during = ghostChannelsOfMe({ roster: { c1: [P('eu')] }, myId: 'eu', activeChannelId: 'c1' });
  assert.deepEqual(ghostChannelsOfMe({ roster: { c1: [P('eu')] }, myId: 'eu', told: during.told }).tell, ['c1']);
  // Sem usuário ou sem lista: nada.
  assert.deepEqual(ghostChannelsOfMe({ roster, myId: null }).tell, []);
  assert.deepEqual(ghostChannelsOfMe({}).tell, []);
});

test('retrato da lista: só conectado, com a janela à vista e sem pedir toda hora', () => {
  const now = 1_000_000;
  assert.equal(canResyncNow({ connected: false, now }), false);
  assert.equal(canResyncNow({ connected: true, visible: false, now }), false);
  assert.equal(canResyncNow({ connected: true, visible: false, requireVisible: false, now }), true);
  assert.equal(canResyncNow({ connected: true, lastAt: now - ROSTER_RESYNC_MIN_GAP_MS + 1, now }), false);
  assert.equal(canResyncNow({ connected: true, lastAt: now - ROSTER_RESYNC_MIN_GAP_MS, now }), true);
  assert.equal(canResyncNow({ connected: true, lastAt: now - 5000, minGapMs: 1000, now }), true);
});

test('VoiceContext: sair tira da lista e pede o retrato; entrada desfeita e fantasma avisam o servidor', () => {
  const src = read('context/VoiceContext.jsx');
  const leave = src.match(/const leaveChannel = useCallback\(async \(\) => \{[\s\S]*?\n {2}\}, \[socket, teardownEngine, user\?\.id\]\);/)[0];
  assert.match(leave, /dropFromRoster\(rosterRef\.current, leftChannelId, user\?\.id\)/);
  assert.match(leave, /socket\.emit\('voice:rosters'\); \}, ROSTER_AFTER_LEAVE_MS\)/);
  // Confirmação de entrada numa call em que já não estou.
  assert.match(src, /if \(callRef\.current\?\.channelId !== channelId\) \{[\s\S]{0,320}if \(joiningChannelIdRef\.current !== channelId\) socket\.emit\('voice:not-here', \{ channelId \}\);/);
  // Me vejo numa call em que não estou.
  assert.match(src, /tell\.forEach\(\(channelId\) => socket\.emit\('voice:not-here', \{ channelId \}\)\);/);
  // Retrato periódico e ao voltar pra janela.
  assert.match(src, /setInterval\(\(\) => ask\(ROSTER_RESYNC_MS - 1000\), ROSTER_RESYNC_MS\)/);
  assert.match(src, /window\.addEventListener\('focus', onBack\)/);
});

test('call: nome sem a placa de identificação atrás (site e app Android)', () => {
  const view = read('components/VoiceChannelView.jsx');
  assert.doesNotMatch(view, /has-id-card|idCardUrl|idCardFramingVars/);
  assert.match(view, /<span className="vc-label">/);
  assert.doesNotMatch(read('styles/voice.css'), /\.vc-label\.has-id-card/);
  assert.doesNotMatch(read('styles/club.css'), /\.vc-label\.has-id-card/);
  const kt = fs.readFileSync(new URL('../../android-nativo/app/src/main/java/com/projectclub/android/ui/voice/VoiceScreen.kt', import.meta.url), 'utf8');
  assert.doesNotMatch(kt, /idCard/);
  // A placa continua na lista de membros.
  assert.match(read('components/MembersList.jsx'), /has-id-card/);
});

test('aviso de versão nova também no app do computador (ele abre o site ao vivo)', () => {
  const src = read('components/UpdateAvailableBanner.jsx');
  const fn = src.match(/function isNativeShell\(\) \{[\s\S]*?\n\}/)[0];
  assert.doesNotMatch(fn, /electronAPI/);
  assert.match(fn, /Capacitor\.isNativePlatform\(\)/);
});
