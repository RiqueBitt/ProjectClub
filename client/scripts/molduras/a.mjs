// Molduras, parte A: Rede Neon, Fliperama, Retrowave, Assombrado, Cosmos.
import { f, C, E, R, P, L, G, poly, CX, CY, RI, RO, M, OUT, TAU, lt, dk, pol, K, KC, KE, KR, KP, KL, ink, circ, arc, at, xy, flip, wave, star, heart, sparkle, gem, leaf, coin, note, pixels } from './kit.mjs';
import { pumpkin, bat, ghost } from './pecas.mjs';

const neon = (s, r, c, glow = 1) => L(circ(r), c, 22, `opacity="${f(0.45 * glow)}" ${s.blur(8)}`) + L(circ(r), c, 9) + L(circ(r), '#fff', 3, 'opacity="0.9"');

export default [
  { col: 'rede-neon', file: 'moldura-1', name: 'Fone Cyber', anim: true, draw: (s, t) => {
    const glow = 0.55 + wave(t) * 0.45;
    s.add(KL(arc(350, 196, 344), s.soft('#3b4fe8', 0.2, 0.3), 40, 10), L(arc(362, 214, 300), '#b9c6ff', 7, 'opacity="0.8"'));
    for (let k = 0; k < 7; k += 1) s.add(at(222 + k * 16, 350, R(-3, -18, 6, 36, OUT, 3, 'opacity="0.35"')));
    s.ring(s.soft('#232c8a', 0.25, 0.5), { gloss: 0.35 });
    s.add(neon(s, M, '#3df0ff', glow), L(circ(RO - 9), '#ff3df0', 4, `opacity="${f(glow)}"`));
    for (const a of [180, 0]) s.add(at(a, 334, KR(-96, -48, 192, 100, s.tone('#35e6ff'), 44, 22) + KR(-74, 20, 148, 30, s.tone('#ff3df0'), 15, 12) + `<circle cy="-4" r="30" fill="${dk('#35e6ff', 0.45)}" stroke="${OUT}" stroke-width="6"/>` + [0, 1, 2].map((k) => `<circle cy="-4" r="${8 + k * 8}" fill="none" stroke="#3df0ff" stroke-width="3" opacity="${f(0.4 + ((k / 3 + t) % 1) * 0.6)}"/>`).join('') + R(-70, -36, 44, 12, '#fff', 6, 'opacity="0.8"') + C(64, -22, 8, '#ff3df0')));
    s.add(KL(arc(366, 170, 122), '#c9d4ff', 12, 8), xy(...pol(366, 119), KR(-24, -32, 48, 64, s.tone('#ff3df0'), 24, 18) + ink('M-10 -12 h20 M-10 0 h20 M-10 12 h20', 4, 0.35) + E(-10, -18, 5, 10, '#fff', 'opacity="0.7"'), -34));
    for (let k = 0; k < 5; k += 1) { const h = 26 + wave(t, k * 0.21) * 56; s.add(KR(552 + k * 30, 706 - h, 20, h, s.tone(k % 2 ? '#ff3df0' : '#3df0ff'), 6, 14)); }
    s.add(xy(640, 120, KR(-52, -24, 104, 48, s.tone('#ff3355'), 24, 18) + C(-24, 0, 11, '#fff', `opacity="${f(0.35 + wave(t, 0.5) * 0.65)}"`) + R(-4, -6, 40, 12, '#fff', 6), 14));
    s.add(xy(110, 150, sparkle(28, '#3df0ff')), xy(96, 640, sparkle(22, '#ff3df0')), xy(384, 26, sparkle(16, '#fff')));
  } },
  { col: 'rede-neon', file: 'moldura-2', name: 'Terminal', draw: (s) => {
    s.fora(xy(150, 150, KR(-96, -70, 192, 140, s.soft('#12301f', 0, 0.3), 16) + P('M-96 -54 a16 16 0 0 1 16 -16 h160 a16 16 0 0 1 16 16 v20 h-192Z', s.tone('#1fae5c')) + C(-72, -50, 8, '#ff5f57') + C(-48, -50, 8, '#ffd23f') + C(-24, -50, 8, '#eafff2') + [0, 1, 2, 3].map((k) => R(-76, -16 + k * 22, [120, 80, 140, 60][k], 10, '#39ff88', 5, `opacity="${k === 3 ? 1 : 0.6}"`)).join(''), -12));
    s.ring(s.soft('#11663a', 0.25, 0.55), { gloss: 0.3 });
    for (let k = 0; k < 36; k += 1) if (k % 6 !== 4) s.add(at(k * 10, M, R(-8, -14 - (k % 3) * 5, 16, 28 + (k % 3) * 10, '#39ff88', 4, `opacity="${f(0.4 + (k % 4) * 0.2)}"`)));
    s.add(L(circ(RO - 9), '#39ff88', 4), L(circ(RI + 9), '#39ff88', 4));
    s.add(xy(604, 622, KR(-110, -80, 220, 160, s.soft('#0b1a12', 0.1, 0.2), 18, 22) + P('M-110 -62 a18 18 0 0 1 18 -18 h184 a18 18 0 0 1 18 18 v22 h-220Z', s.tone('#1fae5c')) + C(-84, -58, 9, '#ff5f57') + C(-58, -58, 9, '#ffd23f') + C(-32, -58, 9, '#eafff2') + L('M-72 -8 l36 26 l-36 26', '#39ff88', 14) + R(-20, 36, 66, 13, '#39ff88', 6) + R(-110, -80, 220, 160, 'none', 18, 'stroke="#39ff88" stroke-width="3" opacity="0.5"'), 8));
    s.add(xy(640, 150, KL('M-26 -40 l-42 40 l42 40', '#39ff88', 14) + KL('M26 -40 l42 40 l-42 40', '#39ff88', 14) + KL('M10 -52 l-20 104', '#b6ffd1', 12), 10));
    for (const [x, y, q] of [[110, 610, 26], [170, 670, 18], [96, 700, 14], [700, 300, 16], [70, 330, 14], [384, 24, 14]]) s.add(KR(x - q / 2, y - q / 2, q, q, s.tone('#39ff88'), 4, 12));
  } },
  { col: 'rede-neon', file: 'moldura-3', name: 'Orelhas Neon', draw: (s) => {
    const ear = K('M-84 60 Q-74 -70 -8 -122 Q12 -134 26 -116 Q78 -44 84 60Z', s.soft('#5a2bd6', 0.2, 0.4), 22) + K('M-48 54 Q-40 -40 -6 -78 Q40 -30 48 54Z', s.tone('#ff5fd2'), 10) + L('M-66 50 Q-58 -58 -6 -100 Q54 -46 66 50', '#ffb3f5', 6) + E(-36, -30, 8, 22, '#fff', 'opacity="0.5" transform="rotate(20 -36 -30)"');
    s.fora(at(-128, 300, ear, { rot: -32 }), at(-52, 300, ear, { rot: 32 }));
    s.ring(s.soft('#6a35e8', 0.3, 0.5), { gloss: 0.4 });
    s.add(neon(s, M, '#ff3df0'), L(circ(RO - 9), '#3df0ff', 4));
    // Bigodes e pata.
    s.add(KL('M70 380 l-56 -20 M72 410 l-60 6 M74 440 l-54 30', '#ffb3f5', 7, 6), KL('M698 380 l56 -20 M696 410 l60 6 M694 440 l54 30', '#ffb3f5', 7, 6));
    s.add(xy(626, 630, KC(0, 0, 66, s.tone('#ff3df0'), 22) + E(0, 18, 30, 24, '#fff') + C(-32, -10, 13, '#fff') + C(0, -28, 13, '#fff') + C(32, -10, 13, '#fff') + E(-34, -40, 14, 6, '#fff', 'opacity="0.5" transform="rotate(-30 -34 -40)"'), -14));
    s.add(xy(140, 630, heart(s, 40, '#ff5fd2', 20), -14), xy(226, 706, heart(s, 20, '#3df0ff', 14), 12), xy(384, 30, sparkle(24, '#fff')), xy(120, 180, sparkle(22, '#3df0ff')), xy(650, 180, sparkle(22, '#ffb3f5')));
  } },

  { col: 'fliperama', file: 'moldura-1', name: 'Pilha de Fichas', draw: (s) => {
    s.ring(s.lin([[0, '#ff5fd0'], [0.5, '#c23df0'], [1, '#5a2bd6']], [0, 0, 1, 1]));
    for (let k = 0; k < 24; k += 1) s.add(at(k * 15, M, KC(0, 0, 8, k % 2 ? '#ffe14d' : '#fff', 6)));
    for (let i = 0; i < 5; i += 1) { const y = 740 - i * 30; s.add(K(`M510 ${y} v-24 a90 26 0 0 1 180 0 v24 a90 26 0 0 1 -180 0Z`, s.soft('#e08a00', 0.2, 0.3), 20), ink(`M540 ${y + 12} v-20 M580 ${y + 18} v-20 M620 ${y + 18} v-20 M660 ${y + 12} v-20`, 4, 0.35), KE(600, y - 24, 90, 26, s.tone('#ffc93c'), 14), `<ellipse cx="600" cy="${y - 24}" rx="64" ry="16" fill="none" stroke="#c98200" stroke-width="6"/>`, E(560, y - 32, 20, 6, '#fff', 'opacity="0.8"')); }
    s.add(xy(706, 566, coin(s, 44, 18), 18), xy(150, 160, coin(s, 62, 22), -14), xy(250, 84, coin(s, 34, 16), 12), xy(84, 270, coin(s, 26, 14), 0), xy(470, 716, coin(s, 28, 14), -20));
    s.add(xy(224, 200, sparkle(22, '#fff')), xy(700, 470, sparkle(24, '#fff')), xy(650, 140, star(s, 30, '#ffe14d'), 12), xy(110, 620, star(s, 34, '#3df0ff'), -14), xy(200, 700, sparkle(18, '#ff9be0')));
  } },
  { col: 'fliperama', file: 'moldura-2', name: 'Vida Extra', draw: (s) => {
    const q = 26; let back = ''; let front = '';
    for (let gy = 0; gy * q < 768; gy += 1) for (let gx = 0; gx * q < 768; gx += 1) { const x = gx * q + 7; const y = gy * q + 7; const dx = x + q / 2 - CX; const dy = y + q / 2 - CY; const d = Math.hypot(dx, dy); if (d < RI - 6 || d > RO + 8) continue; back += `<rect x="${x}" y="${y}" width="${q}" height="${q}" fill="${OUT}" stroke="${OUT}" stroke-width="20" stroke-linejoin="round"/>`; const edge = d > RO - 18; const inner = d < RI + 18; front += R(x - 0.3, y - 0.3, q + 0.6, q + 0.6, edge && dy < -Math.abs(dx) * 0.2 ? '#ff9db0' : edge && dy > Math.abs(dx) * 0.2 ? '#b80f33' : inner ? '#d91a44' : (gx + gy) % 5 === 0 ? '#ff5c7c' : '#ff2d55'); }
    s.add(back, front);
    const h = ['.##.##.', '#o#####', '#o#####', '.#####.', '..###..', '...#...'];
    s.add(xy(250, 76, pixels(h, 18, { '#': '#ff2d55', o: '#ffd0d8' }, 18), -14), xy(384, 44, pixels(h, 20, { '#': '#ff2d55', o: '#ffd0d8' }, 18)), xy(518, 76, pixels(h, 18, { '#': '#ff2d55', o: '#ffd0d8' }, 18), 14));
    s.add(xy(636, 640, pixels(['..#..', '..#..', '#####', '..#..', '..#..'], 20, { '#': '#ffe14d' }, 16)), xy(124, 640, pixels(['.###.', '#o###', '#####', '#####', '.###.'], 18, { '#': '#ffc93c', o: '#fff3b0' }, 16)), xy(84, 180, pixels(['#.#', '.#.', '#.#'], 16, { '#': '#3df0ff' })), xy(690, 190, pixels(['##', '##'], 16, { '#': '#fff' })), xy(384, 730, pixels(['###', '###'], 12, { '#': '#7dff6b' })));
  } },
  { col: 'fliperama', file: 'moldura-3', name: 'Controle do Fliperama', anim: true, draw: (s, t) => {
    s.ring(s.soft('#8a4dff', 0.3, 0.5));
    for (let k = 0; k < 18; k += 1) { const on = (k + Math.floor(t * 18)) % 3 === 0; s.add(at(k * 20 + 10, M, (on ? s.glow(0, 0, 30, '#ffe14d', 0.9) : '') + KC(0, 0, 13, on ? '#fff7b0' : k % 2 ? '#c9a400' : '#1fa8c9', 10) + C(-4, -4, 4, '#fff', 'opacity="0.8"'))); }
    s.add(K('M200 628 H568 L620 758 H148Z', s.soft('#3a2f9a', 0.2, 0.45), 22), P('M206 634 H562 L574 664 H194Z', '#7a6cf5'), ink('M180 700 H588', 4, 0.3));
    s.add(KR(276, 580, 20, 90, s.tone('#d9def5'), 8, 16), KC(286, 566, 36, s.tone('#ff3355'), 20), E(274, 552, 12, 7, '#fff', 'opacity="0.9"'), KE(286, 676, 38, 12, '#17131f', 0));
    [['#3df0ff', 392], ['#ffe14d', 462], ['#7dff6b', 532]].forEach(([c, x], i) => s.add(KE(x, 712 - (i % 2) * 18, 30, 19, dk(c, 0.3), 16), KE(x, 706 - (i % 2) * 18, 30, 17, s.tone(c), 0), E(x - 8, 700 - (i % 2) * 18, 11, 5, '#fff', 'opacity="0.8"')));
    s.add(xy(118, 150, star(s, 44, '#ffe14d', 18), -14), xy(650, 150, star(s, 34, '#3df0ff', 16), 16), xy(84, 430, sparkle(22, '#fff')), xy(690, 430, sparkle(22, '#fff')), xy(384, 28, pixels(['.#.', '###', '.#.'], 12, { '#': '#ff5fd0' })));
  } },

  { col: 'retrowave', file: 'moldura-1', name: 'Sol Listrado', anim: true, draw: (s, t) => {
    const cp = s.clip('<circle cx="384" cy="176" r="174"/>'); let bars = '';
    for (let k = 0; k < 8; k += 1) { const ph = (k + t) / 8; bars += R(190, 250 - ph * 200, 388, 3 + (1 - ph) * 16, '#2a0f5e'); }
    s.fora(KC(384, 176, 174, s.lin([[0, '#fff27a'], [0.5, '#ffb347'], [1, '#ff2e97']]), 22), G(bars, cp), `<circle cx="384" cy="176" r="150" fill="none" stroke="#fff" stroke-width="5" opacity="0.35"/>`);
    let grid = 'M384 606 V770 M296 606 L236 770 M472 606 L532 770 M208 606 L88 770 M560 606 L680 770 '; for (let k = 0; k < 4; k += 1) { const ph = (k + t) / 4; grid += `M${f(168 - ph * 130)} ${f(606 + ph * ph * 160)} H${f(600 + ph * 130)} `; }
    s.fora(K('M176 606 H592 L736 770 H32Z', s.soft('#2a0f5e', 0.1, 0.3), 22), L(grid, '#ff4fd8', 5), L(grid, '#fff', 1.6, 'opacity="0.7"'));
    s.ring(s.lin([[0, '#ff5fd8'], [0.55, '#b14dff'], [1, '#3df0ff']]));
    s.add(L(circ(M), '#fff', 5, 'opacity="0.8"'), L(circ(RO - 9), '#fff27a', 3, 'opacity="0.8"'));
    s.add(xy(90, 300, sparkle(30, '#fff')), xy(680, 260, sparkle(24, '#3df0ff')), xy(110, 130, star(s, 30, '#ff4fd8'), -10), xy(664, 110, star(s, 24, '#fff27a'), 12), xy(60, 500, KC(0, 0, 9, '#3df0ff', 10)), xy(710, 480, KC(0, 0, 9, '#ff4fd8', 10)));
  } },
  { col: 'retrowave', file: 'moldura-2', name: 'Palmeiras', draw: (s) => {
    const frond = (c) => K('M0 0 Q80 -60 176 -10 Q150 -4 124 14 Q100 0 76 14 Q52 0 0 0Z', s.tone(c), 16) + ink('M10 -2 Q80 -34 160 -10', 4, 0.3);
    const crown = () => [-172, -132, -96, -58, -18, 24, 196].map((a, i) => `<g transform="rotate(${a})">${frond(i % 2 ? '#1fbf8f' : '#12a37a')}</g>`).join('') + KC(-8, 10, 18, s.tone('#b0733a'), 12) + KC(14, 14, 16, s.tone('#b0733a'), 12);
    s.fora(KL('M66 770 Q10 430 150 176', '#b0733a', 30, 10), KL('M702 770 Q758 430 618 176', '#b0733a', 30, 10));
    for (let k = 0; k < 8; k += 1) s.fora(L(`M${40 + k * 7} ${720 - k * 66} l26 -8`, '#6b3f18', 6), L(`M${728 - k * 7} ${720 - k * 66} l-26 -8`, '#6b3f18', 6));
    s.fora(xy(384, 70, KC(0, 0, 60, s.lin([[0, '#fff27a'], [1, '#ff8a3d']]), 20) + `<circle r="44" fill="none" stroke="#fff" stroke-width="4" opacity="0.4"/>`));
    s.ring(s.lin([[0, '#ffd23f'], [0.5, '#ff5fa2'], [1, '#7a3cff']]));
    s.add(L(circ(M), '#fff', 5, 'stroke-dasharray="26 18" opacity="0.6"'));
    s.add(xy(150, 172, crown(), 10), xy(618, 172, flip(crown()), -10));
    s.add(K('M240 718 q36 -34 72 0 q36 -34 72 0 q36 -34 72 0 q36 -34 72 0 v44 h-288Z', s.tone('#3dd6ff'), 20), ink('M256 736 q20 -16 40 0 M330 742 q20 -16 40 0 M404 736 q20 -16 40 0 M470 742 q20 -16 40 0', 4, 0.35));
  } },
  { col: 'retrowave', file: 'moldura-3', name: 'Mixtape', draw: (s) => {
    s.ring(s.soft('#7a3cff', 0.3, 0.5));
    s.add(L(circ(M + 12), '#ff5fd2', 6), L(circ(M - 12), '#3df0ff', 6), L(circ(M), '#ffd23f', 3));
    for (let k = 0; k < 8; k += 1) s.add(at(k * 45 + 22, RO + 2, KC(0, 0, 15, s.tone(k % 2 ? '#ff5fd2' : '#3df0ff'), 12)));
    s.add(xy(588, 626, KR(-128, -84, 256, 168, s.soft('#4a2bd6', 0.25, 0.45), 20, 22) + KR(-108, -66, 216, 86, s.tone('#ff5fd2'), 10, 8) + R(-108, -66, 216, 20, '#ffd23f', 8) + R(-90, -34, 120, 10, '#fff', 5, 'opacity="0.85"') + R(-90, -16, 70, 8, '#fff', 4, 'opacity="0.6"') + KR(-76, -4, 152, 58, '#17131f', 29, 8) + [-38, 38].map((x) => KC(x, 25, 19, '#fff', 0) + [0, 60, 120].map((a) => `<g transform="rotate(${a} ${x} 25)">${R(x - 2.5, 9, 5, 32, OUT)}</g>`).join('') + C(x, 25, 6, '#ff5fd2')).join('') + K('M-60 84 l14 -26 h92 l14 26Z', dk('#4a2bd6', 0.4), 8) + C(-104, 68, 6, '#fff', 'opacity="0.6"') + C(104, 68, 6, '#fff', 'opacity="0.6"'), -14));
    s.add(xy(150, 164, note(s, 150, '#3df0ff', 16), -12), xy(264, 84, note(s, 90, '#ff5fd2', 14), 12), xy(110, 620, star(s, 40, '#ffd23f'), -10), xy(210, 704, sparkle(20, '#fff')), xy(690, 330, sparkle(24, '#fff')), xy(660, 130, heart(s, 26, '#ff5fd2', 14), 14));
  } },

  { col: 'assombrado', file: 'moldura-1', name: 'Sangue Escorrendo', anim: true, draw: (s, t) => {
    const drips = [[24, 22, 60], [42, 15, 34], [60, 24, 110], [79, 17, 56], [98, 26, 126], [117, 16, 44], [135, 23, 90], [156, 15, 40]];
    const dp = (a, w, len, up = 0) => { const [x, y] = pol(RO - 16, a); return `M${f(x - w)} ${f(y - up)} V${f(y + len)} a${w} ${w} 0 0 0 ${2 * w} 0 V${f(y - up)}Z`; };
    const len = (i, base) => base * (0.72 + wave(t, i * 0.13) * 0.28);
    s.add(drips.map(([a, w, l], i) => K(dp(a, w, len(i, l)), '#c9142d', 22)).join(''));
    s.fora(xy(150, 140, bat(s, 1.3, '#8a1f3a'), -14), xy(640, 112, bat(s, 0.9, '#8a1f3a'), 12));
    s.ring(s.soft('#f0283f', 0.35, 0.45));
    s.add(drips.map(([a, w, l], i) => P(dp(a, w, len(i, l), 8), s.soft('#d9142f', 0.1, 0.25)) + R(pol(RO - 16, a)[0] - w * 0.55, pol(RO - 16, a)[1] + len(i, l) * 0.25, w * 0.4, len(i, l) * 0.55, '#ff9aa6', w * 0.2, 'opacity="0.75"')).join(''));
    for (let i = 0; i < 4; i += 1) { const ph = (t + i * 0.25) % 1; const [a, , l] = drips[[2, 4, 6, 0][i]]; const [x, y] = pol(RO - 16, a); const r = 12; s.add(`<g opacity="${f(1 - ph * ph)}">${xy(x, y + l + 30 + ph * 150, K(`M0 ${-r * 1.9} Q${r} ${-r * 0.2} ${r} ${r * 0.3} A${r} ${r} 0 1 1 ${-r} ${r * 0.3} Q${-r} ${-r * 0.2} 0 ${-r * 1.9}Z`, '#e0182f', 14) + C(-4, 0, 3.4, '#ff9aa6'))}</g>`); }
    s.add(K(`M180 150 q60 -34 110 -8 q-70 4 -90 44Z`, '#ffb3bd', 0, 'opacity="0.0"'), xy(690, 560, sparkle(18, '#ff9aa6')), xy(84, 560, sparkle(16, '#ff9aa6')));
  } },
  { col: 'assombrado', file: 'moldura-2', name: 'Abóboras', draw: (s) => {
    s.fora(KL('M610 60 q90 -40 110 40 q10 60 -50 60 q-40 -6 -30 -44', '#3a2060', 14), xy(150, 130, ghost(s), -14));
    s.ring(s.soft('#7a3cc9', 0.3, 0.45));
    for (let k = 0; k < 18; k += 1) s.add(at(k * 20 + 6, RO + 4, KP([[-13, 8], [0, -28], [13, 8]], s.tone('#5a2a9a'), 14)));
    for (let k = 0; k < 12; k += 1) s.add(at(k * 30 + 15, M, KC(0, 0, 10, s.tone('#ff9a3d'), 8)));
    s.add(xy(156, 620, pumpkin(s, 1.5), -8), xy(628, 650, pumpkin(s, 1.12), 8), xy(290, 716, pumpkin(s, 0.56), 6));
    s.add(xy(636, 150, bat(s, 1.25), 14), xy(520, 60, bat(s, 0.6, '#5a2a9a'), -10));
    const corn = KP([[0, -30], [22, 24], [-22, 24]], '#ff9a3d', 14) + poly([[0, -30], [8, -10], [-8, -10]], '#fff') + poly([[-15, 8], [15, 8], [22, 24], [-22, 24]], '#ffe45e');
    s.add(xy(470, 720, corn, 20), xy(726, 470, corn, -30, 0.8), xy(60, 440, star(s, 20, '#ffe45e'), -10), xy(384, 28, sparkle(18, '#ff9a3d')));
  } },
  { col: 'assombrado', file: 'moldura-3', name: 'Teia de Aranha', draw: (s) => {
    const wx = 740; const wy = 28; let web = ''; const angs = [94, 112, 130, 148, 166, 184];
    for (const a of angs) web += `M${wx} ${wy} L${f(pol(380, a, wx, wy)[0])} ${f(pol(380, a, wx, wy)[1])} `;
    for (const r of [80, 150, 225, 305]) for (let k = 0; k < angs.length - 1; k += 1) { const p1 = pol(r, angs[k], wx, wy); const p2 = pol(r, angs[k + 1], wx, wy); const m = pol(r * 0.84, (angs[k] + angs[k + 1]) / 2, wx, wy); web += `M${f(p1[0])} ${f(p1[1])} Q${f(m[0])} ${f(m[1])} ${f(p2[0])} ${f(p2[1])} `; }
    s.fora(KL(web, '#f2f2ff', 7, 6));
    s.ring(s.soft('#4a45c9', 0.3, 0.5));
    s.add(L(arc(M, 196, 344), '#b9b4ff', 5, 'stroke-dasharray="16 14" opacity="0.8"'));
    for (let k = 0; k < 8; k += 1) s.add(at(20 + k * 20, M, KC(0, 0, 7, '#b9b4ff', 6)));
    const spider = [-1, 1].map((d) => [0, 1, 2, 3].map((k) => KL(`M${d * 22} ${-8 + k * 11} q${d * 36} ${-24 + k * 10} ${d * 58} ${8 + k * 14}`, '#5a2d91', 8, 5)).join('')).join('') + KC(0, 10, 40, s.tone('#7a4dd6'), 20) + KC(0, -34, 24, s.tone('#7a4dd6'), 16) + C(-9, -38, 6, '#ff3355') + C(9, -38, 6, '#ff3355') + C(-11, -40, 2, '#fff') + C(7, -40, 2, '#fff') + ink('M-16 4 q16 14 32 0 M-12 22 q12 10 24 0', 4, 0.35) + E(-16, -4, 10, 6, '#fff', 'opacity="0.5"');
    s.add(L('M150 560 V640', '#f2f2ff', 5), xy(150, 690, spider));
    s.add(xy(630, 636, ghost(s, 1.15), 8), xy(124, 130, bat(s, 1.2), -12), xy(280, 60, bat(s, 0.6, '#5a2d91'), 8), xy(70, 400, sparkle(18, '#b9b4ff')));
  } },

  { col: 'cosmos', file: 'moldura-1', name: 'Órbita', anim: true, draw: (s, t) => {
    s.ring(s.soft('#2b3bb5', 0.3, 0.55));
    for (let k = 0; k < 30; k += 1) s.add(at(k * 12 + 4, RI + 12 + ((k * 7) % 54), C(0, 0, 1.8 + (k % 3) * 1.4, '#fff', `opacity="${f(0.35 + wave(t, k * 0.17) * 0.65)}"`)));
    s.add(L(circ(RO - 9), '#ffd23f', 4), L(circ(RI + 9), '#9fb4ff', 3, 'opacity="0.7"'));
    const pc = s.clip('<circle r="84"/>');
    const ringEl = (top) => `<g transform="rotate(-20)" ${s.clip(`<rect x="-170" y="${top ? -80 : 0}" width="340" height="80"/>`)}><ellipse rx="144" ry="34" fill="none" stroke="${OUT}" stroke-width="34"/><ellipse rx="144" ry="34" fill="none" stroke="#ffe0a8" stroke-width="15"/><ellipse rx="144" ry="34" fill="none" stroke="#fff" stroke-width="3" opacity="0.7"/></g>`;
    s.add(xy(150, 150, ringEl(true) + KC(0, 0, 84, s.tone('#ff9a3d'), 22) + G(R(-90, -52, 180, 20, '#ffc27a') + R(-90, -10, 180, 28, '#e8702a') + R(-90, 38, 180, 16, '#ffc27a') + E(-28, -50, 30, 12, '#fff', 'opacity="0.55"') + E(30, 6, 22, 10, '#c9541a', 'opacity="0.7"'), pc) + ringEl(false)));
    const a = t * 360; s.add(L(circ(366), '#fff', 4, 'stroke-dasharray="3 16" stroke-linecap="round" opacity="0.45"'));
    s.fora(at(a + 40, 366, KC(0, 0, 34, s.tone('#d9d2ff'), 18) + C(-10, -8, 8, '#b0a6e6') + C(12, 10, 6, '#b0a6e6') + C(4, -16, 4, '#b0a6e6'), { rot: 0 }));
    s.add(xy(640, 620, K('M0 -70 Q24 -40 24 10 L40 40 L16 34 L10 52 H-10 L-16 34 L-40 40 L-24 10 Q-24 -40 0 -70Z', s.tone('#f4f4ff', { l: 0, d: 0.16 }), 20) + KC(0, -18, 13, s.tone('#3dd6ff'), 8) + poly([[-12, -52], [0, -70], [12, -52]], '#ff5a6a') + K('M-10 52 Q0 86 10 52Z', '#ffb21f', 10), 40));
    s.add(xy(640, 130, star(s, 30, '#ffd23f'), 14), xy(110, 620, sparkle(30, '#fff')), xy(250, 54, sparkle(16, '#fff')), xy(76, 420, KC(0, 0, 10, '#ff7ae0', 10)), xy(700, 420, sparkle(16, '#9fd6ff')));
  } },
  { col: 'cosmos', file: 'moldura-2', name: 'Lua e Estrelas', draw: (s) => {
    s.ring(s.soft('#2a3aa8', 0.3, 0.5));
    s.add(L(circ(M), '#ffd23f', 5, 'stroke-dasharray="12 14" opacity="0.95"'));
    [[-165, 34], [-126, 48], [-86, 30], [-46, 42], [-8, 28], [160, 36], [120, 26], [84, 20]].forEach(([a, r], i) => s.add(at(a, RO + 8, star(s, r, i % 3 === 1 ? '#fff3b0' : '#ffd23f', 16), { rot: a * 0.5 })));
    s.add(xy(620, 620, K('M12 -112 A112 112 0 1 0 106 52 A88 88 0 1 1 12 -112Z', s.lin([[0, '#fff3a0'], [1, '#ffb300']]), 22) + ink('M-66 -8 q14 14 30 0', 7, 0.9) + ink('M-52 44 q22 18 44 2', 7, 0.9) + C(-82, 28, 12, '#ff9a8a', 'opacity="0.75"') + E(-50, -66, 20, 9, '#fff', 'opacity="0.7" transform="rotate(-40 -50 -66)"') + C(-14, 90, 9, '#e09a00', 'opacity="0.5"') + C(-70, 70, 6, '#e09a00', 'opacity="0.5"'), -8));
    s.add(xy(700, 500, K('M0 0 q-30 -10 -30 -40 q30 4 30 40Z', '#fff', 0, 'opacity="0"')), xy(120, 130, sparkle(34, '#fff')), xy(664, 110, sparkle(22, '#9fd6ff')), xy(100, 640, star(s, 30, '#ffd23f'), -12), xy(200, 710, sparkle(18, '#fff')), xy(384, 738, KC(0, 0, 9, '#fff', 10)));
  } },
  { col: 'cosmos', file: 'moldura-3', name: 'Aurora', draw: (s) => {
    s.fora(G(L(arc(344, 190, 350), '#3dffb0', 52) + L(arc(362, 20, 160), '#8a6bff', 44) + L(arc(336, 100, 200), '#3dd6ff', 34) + L(arc(350, -40, 40), '#ff7ae0', 34), `${s.blur(18)} opacity="0.8"`));
    s.ring(s.lin([[0, '#3dffb0'], [0.35, '#3dd6ff'], [0.7, '#8a6bff'], [1, '#ff7ae0']], [0, 0, 1, 1]));
    s.add(L(circ(M), '#fff', 5, 'opacity="0.8"'), L(circ(RO - 9), '#fff', 3, 'opacity="0.6"'));
    for (let k = 0; k < 16; k += 1) s.add(at(k * 22.5 + 8, M + (k % 2 ? 16 : -16), sparkle(7, '#fff', 0)));
    s.add(xy(640, 124, P('M0 0 L-190 76 L-184 92Z', s.lin([[0, '#fff', 0], [1, '#fff', 0.95]], [0, 1, 1, 0])) + star(s, 36, '#fff8d6', 18)));
    s.add(xy(120, 140, sparkle(38, '#fff')), xy(110, 620, star(s, 30, '#3dffb0'), -12), xy(650, 640, star(s, 36, '#ff7ae0'), 12), xy(384, 28, sparkle(18, '#fff')), xy(716, 384, sparkle(16, '#3dd6ff')), xy(52, 384, sparkle(16, '#fff')), xy(220, 706, KC(0, 0, 9, '#8a6bff', 10)), xy(560, 60, KC(0, 0, 8, '#3dffb0', 10)));
  } },
];
