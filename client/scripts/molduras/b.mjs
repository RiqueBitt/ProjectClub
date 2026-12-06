// Molduras, parte B: Jardim Japonês, Fogo e Gelo, Reino Antigo, Velho Oeste, Tarde Tranquila.
import { f, C, E, R, P, L, G, poly, CX, CY, RI, RO, M, OUT, TAU, lt, dk, pol, K, KC, KE, KR, KP, KL, ink, circ, arc, at, xy, flip, wave, star, starD, heart, sparkle, gem, leaf, flower, flame, crystal, bow, note, ribbon } from './kit.mjs';
import { crown } from './pecas.mjs';

const gold = (s) => s.soft('#ffcf4a', 0.5, 0.36);

export default [
  { col: 'jardim-japones', file: 'moldura-1', name: 'Galho de Cerejeira', anim: true, draw: (s, t) => {
    for (const [a, len, bend] of [[-152, 96, -44], [-28, 104, 40], [58, 80, 44], [128, 90, -36], [-96, 66, 16], [176, 60, 30]]) s.fora(at(a, RO - 8, KL(`M0 0 q${bend * 0.4} ${-len * 0.5} ${bend} ${-len}`, '#7a4a2e', 16) + xy(bend, -len, KC(0, 0, 12, s.tone('#ff8fc0'), 10))));
    s.ring(s.soft('#a36a44', 0.3, 0.4));
    s.add(ink(`${arc(M + 8, 20, 70)} ${arc(M - 10, 100, 160)} ${arc(M + 4, 190, 230)} ${arc(M - 6, 300, 340)}`, 5, 0.3), at(100, M, `<ellipse rx="12" ry="8" fill="none" stroke="${OUT}" stroke-width="4" opacity="0.35"/>`), at(-20, M, `<ellipse rx="10" ry="7" fill="none" stroke="${OUT}" stroke-width="4" opacity="0.35"/>`));
    [[-150, 62, '#ffb7d5'], [-112, 40, '#ff8fc0'], [-78, 50, '#ffd0e4'], [-36, 64, '#ffb7d5'], [0, 38, '#ff8fc0'], [36, 48, '#ffd0e4'], [76, 60, '#ffb7d5'], [120, 42, '#ff8fc0'], [150, 56, '#ffd0e4'], [184, 40, '#ffb7d5']].forEach(([a, r, c], i) => s.add(at(a, RO + (i % 2 ? 30 : 8), flower(s, r, c, '#ffd23f', 5, 16), { rot: i * 37 })));
    for (let i = 0; i < 12; i += 1) { const ph = (t + i * 0.37) % 1; const x = 40 + ((i * 163) % 690) + Math.sin((ph + i) * TAU) * 22; const y = -30 + ph * 830; s.fora(`<g opacity="${f(Math.min(1, Math.sin(ph * Math.PI) * 2.2))}">${xy(x, y, KE(0, 0, 20, 11, i % 3 ? '#ffc2dc' : '#ff9ec4', 10) + E(-5, -3, 7, 3, '#fff', 'opacity="0.7"'), ph * 360 + i * 50)}</g>`); }
  } },
  { col: 'jardim-japones', file: 'moldura-2', name: 'Orelhinhas Kawaii', draw: (s) => {
    const ear = K('M-46 60 Q-72 -70 -26 -176 Q-8 -204 14 -176 Q60 -70 46 60Z', s.tone('#ffffff', { l: 0, d: 0.12 }), 22) + K('M-24 50 Q-42 -60 -10 -142 Q32 -60 24 50Z', s.tone('#ffa8cf'), 8) + E(-26, -116, 7, 26, '#fff', 'opacity="0.7" transform="rotate(8)"');
    s.ring(s.soft('#ff8ac4', 0.4, 0.3));
    for (let k = 0; k < 12; k += 1) s.add(at(k * 30 + 15, M, k % 2 ? heart(s, 11, '#fff', 8) : C(0, 0, 8, '#fff', 'opacity="0.9"')));
    s.add(at(-120, 304, ear, { rot: -30, sc: 0.6 }), at(-60, 304, ear, { rot: 30, sc: 0.6 }));
    s.add(xy(626, 612, heart(s, 68, '#ff4f8f', 22), 14), xy(140, 620, heart(s, 44, '#ff9ecb', 18), -16), xy(84, 510, heart(s, 22, '#ffffff', 12), 8), xy(700, 490, heart(s, 22, '#ffd0e4', 12), -8));
    s.add(xy(384, 716, KC(0, 0, 36, s.tone('#ffffff', { l: 0, d: 0.12 }), 20) + C(-10, -10, 9, '#fff')), xy(300, 730, KE(0, 0, 14, 9, '#ffb3d1', 8)), xy(468, 730, KE(0, 0, 14, 9, '#ffb3d1', 8)));
    s.add(xy(110, 180, sparkle(28, '#fff')), xy(664, 190, sparkle(24, '#ffd23f')), xy(60, 384, KC(0, 0, 9, '#ffd0e4', 10)), xy(708, 384, KC(0, 0, 9, '#fff', 10)));
  } },
  { col: 'jardim-japones', file: 'moldura-3', name: 'Laço de Fita', draw: (s) => {
    s.ring(s.soft('#ff7ab8', 0.4, 0.34));
    for (let k = 0; k < 16; k += 1) s.add(at(k * 22.5, M + (k % 2 ? 14 : -14), C(0, 0, 9, '#fff', 'opacity="0.92"')));
    s.add(xy(604, 150, bow(s, 240, '#ff6fb1', 20), 38));
    s.add(xy(134, 610, heart(s, 50, '#ff6fb1', 20), -14), xy(232, 700, heart(s, 26, '#ffd0e4', 14), 10), xy(84, 500, heart(s, 18, '#fff', 12), 0));
    s.add(xy(104, 160, sparkle(30, '#fff')), xy(690, 620, sparkle(26, '#ffd23f')), xy(204, 90, sparkle(18, '#ffd0e4')), xy(60, 330, KC(0, 0, 10, '#ffd0e4', 10)), xy(640, 706, KC(0, 0, 9, '#fff', 10)));
  } },

  { col: 'fogo-e-gelo', file: 'moldura-1', name: 'Anel de Fogo', anim: true, draw: (s, t) => {
    for (let k = 0; k < 16; k += 1) { const h = (k % 2 ? 92 : 132) * (0.82 + wave(t, k * 0.31) * 0.3); s.fora(at(k * 22.5, RO + 2, flame(h), { rot: k * 22.5 + 90 + (k % 2 ? 10 : -8) + Math.sin((t + k * 0.2) * TAU) * 6 })); }
    s.ring(s.lin([[0, '#ffe45e'], [0.5, '#ff8a1f'], [1, '#e0241b']]));
    s.add(L(circ(M), '#fff27a', 6, 'opacity="0.9"'), L(circ(M), '#fff', 2.4, 'opacity="0.8"'));
    for (let i = 0; i < 8; i += 1) { const ph = (t + i / 8) % 1; const [x, y] = pol(360, i * 45 + 20); s.add(`<g opacity="${f(1 - ph)}">${KC(x, y - ph * 60, 9 - ph * 5, '#ffb21f', 8)}</g>`); }
  } },
  { col: 'fogo-e-gelo', file: 'moldura-2', name: 'Cristal de Gelo', draw: (s) => {
    for (let k = 0; k < 14; k += 1) s.fora(at(k * 25.7 - 90, RO - 8, crystal(k % 2 ? 78 : 118, k % 2 ? 50 : 68), { rot: k * 25.7 + (k % 2 ? 8 : -6) }));
    s.ring(s.lin([[0, '#f2fdff'], [0.5, '#7fd8ff'], [1, '#2a8fe0']]));
    s.add(L(circ(M), '#fff', 6, 'opacity="0.9"'));
    const flake = (r) => [0, 60, 120].map((a) => `<g transform="rotate(${a})">${KL(`M0 ${-r} V${r} M0 ${-r * 0.55} l${-r * 0.26} ${-r * 0.22} M0 ${-r * 0.55} l${r * 0.26} ${-r * 0.22} M0 ${r * 0.55} l${-r * 0.26} ${r * 0.22} M0 ${r * 0.55} l${r * 0.26} ${r * 0.22}`, '#ffffff', r * 0.14, 5)}</g>`).join('');
    s.add(xy(78, 78, flake(40)), xy(694, 84, flake(30)), xy(690, 690, flake(40)), xy(80, 694, flake(30)));
    for (let k = 0; k < 8; k += 1) s.add(at(k * 45 + 22, M, sparkle(8, '#fff', 0)));
  } },
  { col: 'fogo-e-gelo', file: 'moldura-3', name: 'Brasa e Neve', draw: (s) => {
    for (let k = 0; k < 8; k += 1) s.fora(at(104 + k * 21.7, RO + 2, flame(k % 2 ? 92 : 128), { rot: 104 + k * 21.7 + 90 + (k % 2 ? 10 : -8) }));
    for (let k = 0; k < 7; k += 1) s.fora(at(-76 + k * 25.3, RO - 8, crystal(k % 2 ? 78 : 114, k % 2 ? 50 : 66)));
    s.ring(s.lin([[0, '#ff7a1a'], [0.46, '#ffc21f'], [0.54, '#bff0ff'], [1, '#2a8fe0']], [0, 0, 1, 0]));
    s.add(L(arc(M, 100, 260), '#fff27a', 6, 'opacity="0.9"'), L(arc(M, -80, 80), '#fff', 6, 'opacity="0.9"'));
    const dia = K('M0 -52 L30 0 L0 52 L-30 0Z', '#fff', 18) + poly([[0, -52], [-30, 0], [0, 52]], '#ffb21f') + poly([[0, -52], [30, 0], [0, 52]], '#5fc8ff') + poly([[0, -52], [-12, 0], [0, 52], [12, 0]], '#fff', 'opacity="0.5"');
    s.add(xy(384, 54, dia), xy(384, 714, dia));
  } },

  { col: 'reino-antigo', file: 'moldura-1', name: 'Coroa Real', draw: (s) => {
    s.fora(xy(384, 694, ribbon(s, 320, 80, '#d9202e')));
    s.ring(gold(s), { line: '#a86a00' });
    for (let k = 0; k < 24; k += 1) { const a = k * 15 + 7.5; if ((a > 226 && a < 314) || (a > 58 && a < 122)) continue; s.add(at(a, RO + 2, KC(0, 0, 13, s.tone('#fff3c4'), 10) + C(-4, -4, 4, '#fff'))); }
    for (let k = 0; k < 12; k += 1) s.add(at(k * 30, M, KP([[0, -11], [8, 0], [0, 11], [-8, 0]], '#fff3b0', 6)));
    for (const [a, c] of [[180, '#e11d48'], [0, '#2563eb']]) s.add(at(a, M, KC(0, 0, 44, s.tone('#ffc93c'), 20) + `<circle r="33" fill="none" stroke="#a86a00" stroke-width="4" opacity="0.6"/>` + gem(54, c, 12), { rot: 0 }));
    s.add(xy(384, 102, crown(s, 262)), xy(384, 700, star(s, 28, '#ffe98a')), xy(300, 706, KC(0, 0, 8, '#ffe98a', 8)), xy(468, 706, KC(0, 0, 8, '#ffe98a', 8)));
    s.add(xy(100, 150, sparkle(30, '#fff')), xy(668, 150, sparkle(30, '#fff')), xy(74, 560, sparkle(20, '#ffe98a')), xy(694, 560, sparkle(20, '#ffe98a')));
  } },
  { col: 'reino-antigo', file: 'moldura-2', name: 'Selo de Cera', draw: (s) => {
    s.fora(xy(600, 150, K('M-70 -40 q-20 40 0 80 h140 q20 -40 0 -80Z', s.tone('#f6e6c0', { l: 0, d: 0.14 }), 20) + KR(-86, -52, 30, 104, s.tone('#e8d2a0'), 15, 18) + KR(56, -52, 30, 104, s.tone('#e8d2a0'), 15, 18) + ink('M-40 -16 h80 M-40 4 h70 M-40 24 h50', 5, 0.35), 14));
    s.ring(s.soft('#f0d48a', 0.4, 0.4), { line: '#8a6a22' });
    s.add(L(circ(RO - 10), '#8a6a22', 4, 'stroke-dasharray="3 12" stroke-linecap="round" opacity="0.7"'));
    s.add(xy(124, 124, K('M12 180 Q-84 50 -24 -130 Q12 -180 48 -130 Q96 24 12 180Z', s.tone('#ffffff', { l: 0, d: 0.14 }), 22) + L('M12 180 Q-4 24 16 -144', '#b9b9c9', 7) + [0, 1, 2, 3, 4, 5, 6].map((k) => ink(`M${8 - k * 1.5} ${130 - k * 40} l-40 -22 M${10 - k * 1.5} ${118 - k * 40} l36 -26`, 4, 0.3)).join('') + KL('M12 180 L22 236', '#7a4a2e', 10, 7) + P('M-30 -90 Q-10 -150 20 -150 Q-6 -110 -14 -60Z', '#fff', 'opacity="0.7"'), -40, 0.8));
    s.add(xy(606, 626, K('M-36 24 L-84 156 L-40 134 L-22 176 L12 36Z', s.tone('#b3122a'), 22) + K('M36 24 L88 148 L44 132 L32 176 L-8 36Z', s.tone('#c9142d'), 22)));
    let seal = ''; for (let k = 0; k < 14; k += 1) { const a = (k / 14) * TAU; seal += `${k ? 'L' : 'M'}${f(Math.cos(a) * 100)} ${f(Math.sin(a) * 100)} Q${f(Math.cos(a + 0.224) * 120)} ${f(Math.sin(a + 0.224) * 120)} ${f(Math.cos(a + 0.449) * 100)} ${f(Math.sin(a + 0.449) * 100)} `; }
    s.add(xy(606, 612, K(`${seal}Z`, s.soft('#f0283f', 0.3, 0.4), 22) + `<circle r="70" fill="${dk('#d9142f', 0.12)}" stroke="#8a0c1e" stroke-width="7"/>` + K('M-42 28 L-50 -20 L-24 2 L0 -36 L24 2 L50 -20 L42 28Z', '#ff9aa6', 0) + R(-42, 32, 84, 10, '#ff9aa6', 4) + E(-44, -56, 28, 11, '#fff', 'opacity="0.55" transform="rotate(-30 -44 -56)"'), -10));
    s.add(xy(108, 620, star(s, 26, '#ffe98a'), -12), xy(84, 420, sparkle(20, '#fff')));
  } },
  { col: 'reino-antigo', file: 'moldura-3', name: 'Joias da Coroa', anim: true, draw: (s, t) => {
    s.ring(gold(s), { line: '#a86a00' });
    const cols = ['#e11d48', '#2563eb', '#16a34a', '#9333ea'];
    for (let k = 0; k < 8; k += 1) s.add(at(k * 45 - 67.5, M, KC(0, 0, 11, s.tone('#fff3c4'), 8)));
    for (let k = 0; k < 8; k += 1) { const big = k % 2 === 0; s.add(at(k * 45 - 90, RO - 4, KC(0, 0, big ? 56 : 40, s.tone('#ffc93c'), 20) + `<circle r="${big ? 44 : 30}" fill="none" stroke="#a86a00" stroke-width="4" opacity="0.6"/>` + `<g transform="scale(${big ? 1.25 : 0.86})">${gem(60, cols[k % 4], 12)}</g>`)); }
    for (let k = 0; k < 8; k += 1) { const a = wave(t, k / 8); s.add(at(k * 45 - 90, RO + 22, `<g opacity="${f(a)}" transform="scale(${f(0.5 + a * 0.7)})">${sparkle(24, '#fff')}</g>`, { rot: 0 })); }
    for (const [x, y, r] of [[90, 90, 24], [678, 90, 20], [678, 678, 24], [90, 678, 20]]) s.add(xy(x, y, star(s, r, '#ffe98a')));
  } },

  { col: 'velho-oeste', file: 'moldura-1', name: 'Chapéu de Xerife', anim: true, draw: (s, t) => {
    s.ring(s.soft('#c97a45', 0.3, 0.45));
    s.add(L(circ(RO - 11), '#ffe2b0', 5, 'stroke-dasharray="14 11" opacity="0.9"'), L(circ(RI + 11), '#ffe2b0', 5, 'stroke-dasharray="14 11" opacity="0.9"'));
    for (let k = 0; k < 8; k += 1) s.add(at(k * 45 + 22, M, KC(0, 0, 9, s.tone('#ffc93c'), 8)));
    s.add(xy(196, 166, KE(0, 50, 200, 46, s.soft('#b56a3a', 0.2, 0.4), 22) + E(-40, 40, 120, 16, '#fff', 'opacity="0.14"') + K('M-100 50 Q-108 -60 -60 -104 Q-24 -128 0 -98 Q24 -128 60 -104 Q108 -60 100 50Z', s.tone('#c98248'), 22) + ink('M0 -98 Q-6 -40 0 10', 5, 0.3) + P('M-100 26 Q0 62 100 26 L100 50 Q0 86 -100 50Z', '#4a2410') + KR(-18, 24, 36, 34, s.tone('#ffc93c'), 6, 10) + E(-54, -60, 14, 34, '#fff', 'opacity="0.25" transform="rotate(20 -54 -60)"') + K('M96 30 q60 -50 70 -110 q-40 30 -80 50Z', s.tone('#f4f4ff', { l: 0, d: 0.14 }), 16), -22));
    const tips = [0, 1, 2, 3, 4].map((k) => { const a = -Math.PI / 2 + (k * TAU) / 5; return KC(Math.cos(a) * 104, Math.sin(a) * 104, 15, s.tone('#fff3b0'), 12); }).join('');
    s.add(xy(612, 616, K(starD(104, 0.46), s.tone('#ffc93c'), 22) + tips + KC(0, 0, 34, s.tone('#ffe98a'), 12) + P(starD(18), '#d18a00') + ink(`${[0, 1, 2, 3, 4].map((k) => { const a = -Math.PI / 2 + (k * TAU) / 5; return `M0 0 L${f(Math.cos(a) * 80)} ${f(Math.sin(a) * 80)}`; }).join(' ')}`, 3, 0.2), 10 + Math.sin(t * TAU) * 8));
    s.add(xy(690, 520, `<g opacity="${f(wave(t))}" transform="scale(${f(0.6 + wave(t) * 0.6)})">${sparkle(30, '#fff')}</g>`), xy(650, 150, sparkle(24, '#fff')), xy(110, 640, star(s, 26, '#ffe2b0'), -10));
  } },
  { col: 'velho-oeste', file: 'moldura-2', name: 'Laço de Corda', draw: (s) => {
    s.ring(s.soft('#eccb84', 0.4, 0.4));
    for (let k = 0; k < 44; k += 1) { const a = k * (360 / 44); const p1 = pol(RI + 6, a); const p2 = pol(RO - 6, a + 8); s.add(L(`M${f(p1[0])} ${f(p1[1])} L${f(p2[0])} ${f(p2[1])}`, '#8a5a1e', 7, 'opacity="0.7"')); }
    s.add(L(arc(RI + 30, 198, 258), '#fff', 12, 'opacity="0.4"'));
    const rope = 'M548 590 q130 -40 146 70 q4 86 -106 86 q-96 -8 -84 -98';
    s.add(KL(rope, '#e0b25a', 26, 10), L(rope, '#8a5a1e', 5, 'stroke-dasharray="7 16" opacity="0.8"'), L(rope, '#fff', 4, 'stroke-dasharray="1 23" stroke-linecap="round" opacity="0.5"'));
    s.add(xy(548, 598, KR(-28, -24, 56, 48, s.tone('#c48f3a'), 12, 18) + ink('M-12 -18 v36 M4 -18 v36', 5, 0.5), 30), KL('M528 618 q-70 60 -50 150', '#e0b25a', 20, 9));
    s.add(xy(150, 150, K(starD(70, 0.46), s.tone('#ffc93c'), 20) + KC(0, 0, 22, s.tone('#ffe98a'), 10), -14), xy(124, 624, KL('M-44 50 V-10 a44 44 0 0 1 88 0 V50', '#b9bcc8', 26, 10) + [[-44, 30], [-44, -4], [-28, -40], [28, -40], [44, -4], [44, 30]].map(([x, y]) => C(x, y, 5, OUT)).join('') + L('M-52 44 V-10', '#fff', 5, 'opacity="0.6"'), 16));
    s.add(xy(660, 130, sparkle(26, '#fff')), xy(80, 420, sparkle(18, '#ffe2b0')));
  } },
  { col: 'velho-oeste', file: 'moldura-3', name: 'Cactos', draw: (s) => {
    s.fora(xy(628, 132, [0, 1, 2, 3, 4, 5, 6, 7].map((k) => `<g transform="rotate(${k * 45})">${KR(-9, -120, 18, 42, s.tone('#ffc93c'), 9, 14)}</g>`).join('') + KC(0, 0, 66, s.lin([[0, '#fff27a'], [1, '#ffa51f']]), 22) + E(-20, -24, 18, 9, '#fff', 'opacity="0.7"')));
    s.fora(K('M20 770 Q200 640 384 676 Q570 640 748 770Z', s.soft('#f2c27a', 0.2, 0.3), 22), ink('M150 730 q40 -14 80 0 M500 726 q50 -16 100 0', 5, 0.3));
    s.ring(s.lin([[0, '#ffb347'], [1, '#e0622a']]));
    s.add(L(circ(M), '#fff3c4', 5, 'stroke-dasharray="20 16" opacity="0.8"'));
    const cactus = (h) => { const g = '#3fae5a'; return KL(`M0 0 V${-h}`, g, h * 0.22, 10) + KL(`M0 ${-h * 0.4} H${-h * 0.36} V${-h * 0.74}`, g, h * 0.16, 10) + KL(`M0 ${-h * 0.56} H${h * 0.34} V${-h * 0.92}`, g, h * 0.16, 10) + L(`M${-h * 0.05} ${-h * 0.04} V${-h * 0.96} M${-h * 0.4} ${-h * 0.46} V${-h * 0.7} M${h * 0.3} ${-h * 0.62} V${-h * 0.88}`, '#b6f2c2', 6, 'opacity="0.7"') + L(`M${h * 0.06} ${-h * 0.04} V${-h * 0.96}`, '#1f7a3a', 6, 'opacity="0.5"') + [[0, -h - h * 0.1], [-h * 0.36, -h * 0.84], [h * 0.34, -h * 1.02]].map(([x, y]) => xy(x, y, KC(0, 0, h * 0.07, s.tone('#ff7ac6'), 8))).join(''); };
    s.add(xy(142, 740, cactus(280)), xy(646, 748, cactus(190)), xy(260, 746, KC(0, 0, 18, s.tone('#3fae5a'), 14)), xy(540, 736, KE(0, 0, 30, 14, s.tone('#a86a2a'), 12)));
    s.add(xy(110, 150, sparkle(24, '#fff')), xy(384, 30, sparkle(16, '#fff3c4')));
  } },

  { col: 'tarde-tranquila', file: 'moldura-1', name: 'Xícara de Café', anim: true, draw: (s, t) => {
    s.fora(KL(arc(RO + 8, 142, 318), '#3f8f3a', 12, 7));
    [150, 172, 196, 220, 246, 270, 294, 314].forEach((a, i) => s.fora(at(a, RO + 8, `<g transform="rotate(-90)">${leaf(i % 2 ? 96 : 78, i % 2 ? '#5ac46a' : '#3fa84f', 16)}</g>`, { rot: a + (i % 2 ? 26 : 150) })));
    s.ring(s.soft('#f08a3c', 0.4, 0.38));
    s.add(L(circ(M), '#ffe2c2', 6, 'stroke-dasharray="2 20" stroke-linecap="round" opacity="0.95"'));
    for (let i = 0; i < 3; i += 1) { const ph = (t + i / 3) % 1; const x = 566 + i * 38; const y = 520 - ph * 96; s.fora(`<g opacity="${f(Math.sin(ph * Math.PI))}">${KL(`M${x} ${f(y)} q${f(-22 + wave(t, i * 0.3) * 10)} -24 0 -46 q${f(20 - wave(t, i * 0.3) * 10)} -22 0 -44`, '#ffffff', 11, 7)}</g>`); }
    s.add(KE(604, 716, 146, 26, s.tone('#f2e6d6'), 22), E(604, 712, 110, 14, '#d9c8b0'));
    s.add(`<path d="M696 590 q70 2 58 54 q-12 42 -70 32" fill="none" stroke="${OUT}" stroke-width="40" stroke-linecap="round"/><path d="M696 590 q70 2 58 54 q-12 42 -70 32" fill="none" stroke="#f6ecde" stroke-width="18" stroke-linecap="round"/>`);
    s.add(K('M506 552 H704 Q706 700 604 706 Q504 700 506 552Z', s.tone('#fffaf2', { l: 0, d: 0.16 }), 22), P('M512 606 H698 q-2 22 -8 40 H520 q-6 -18 -8 -40Z', '#f08a3c'), P('M512 606 H698 v8 H512Z', '#fff', 'opacity="0.35"'), E(540, 620, 9, 44, '#fff', 'opacity="0.75"'));
    s.add(KE(605, 554, 99, 24, s.soft('#8a4a22', 0.1, 0.3), 18), xy(600, 554, K('M0 12 C-34 -2 -22 -22 0 -8 C22 -22 34 -2 0 12Z', '#f6e2c4', 0)), E(560, 548, 22, 5, '#c98a52', 'opacity="0.8"'));
    const bean = (c) => KE(0, 0, 30, 20, s.tone(c), 16) + ink('M-20 0 q20 -14 40 0', 5, 0.7) + E(-10, -8, 8, 4, '#fff', 'opacity="0.5"');
    s.add(xy(130, 640, bean('#7a4a2e'), -30), xy(196, 700, bean('#8a5a3a'), 24, 0.9), xy(96, 712, bean('#6b3f24'), 60, 0.7));
    s.add(xy(640, 140, KC(0, 0, 58, s.tone('#e0a45e'), 20) + [[-22, -18], [16, -26], [-4, 6], [26, 14], [-26, 26], [6, 34]].map(([x, y]) => KC(x, y, 9, '#5a3018', 6)).join('') + E(-24, -34, 14, 6, '#fff', 'opacity="0.5" transform="rotate(-30 -24 -34)"'), 12));
    s.add(xy(110, 150, sparkle(24, '#fff')), xy(700, 420, sparkle(18, '#ffe2c2')));
  } },
  { col: 'tarde-tranquila', file: 'moldura-2', name: 'Disco de Vinil', draw: (s) => {
    s.fora(xy(596, 166, KC(0, 0, 150, s.soft('#3d3d52', 0.2, 0.3), 22) + `<circle r="144" fill="none" stroke="#9a9ab8" stroke-width="4"/>` + [124, 104, 84, 66].map((r) => `<circle r="${r}" fill="none" stroke="#7a7a96" stroke-width="3"/>`).join('') + KC(0, 0, 50, s.tone('#ff8a3d'), 10) + `<circle r="34" fill="none" stroke="#fff" stroke-width="3" opacity="0.6"/>` + C(0, 0, 9, OUT) + P('M-116 -70 A136 136 0 0 1 -34 -131 L-26 -108 A112 112 0 0 0 -96 -56Z', '#fff', 'opacity="0.4"') + P('M116 70 A136 136 0 0 1 34 131 L26 108 A112 112 0 0 0 96 56Z', '#fff', 'opacity="0.18"')));
    s.ring(s.soft('#e8823a', 0.35, 0.45));
    s.add(L(circ(M + 14), '#ffd9b0', 3, 'opacity="0.7"'), L(circ(M - 14), '#ffd9b0', 3, 'opacity="0.7"'), L(circ(M), '#ffd9b0', 3, 'opacity="0.7"'));
    s.add(xy(134, 600, note(s, 160, '#ffd23f', 16), -10), xy(250, 700, note(s, 90, '#ff8a3d', 14), 14), xy(110, 160, note(s, 96, '#ffffff', 14), 10));
    for (const [a, c] of [[20, '#5ac46a'], [44, '#3fa84f'], [66, '#5ac46a'], [150, '#3fa84f']]) s.add(at(a, RO + 4, `<g transform="rotate(-90)">${leaf(78, c, 16)}</g>`, { rot: a + 60 }));
    s.add(xy(690, 640, sparkle(26, '#fff')), xy(70, 400, sparkle(18, '#ffd9b0')));
  } },
  { col: 'tarde-tranquila', file: 'moldura-3', name: 'Plantinha', draw: (s) => {
    s.fora(KL(arc(RO + 6, 10, 250), '#2f8a3f', 12, 7), KL(arc(RO + 6, 290, 350), '#2f8a3f', 12, 7));
    for (let k = 0; k < 12; k += 1) { const a = 16 + k * 29; if (a > 236 && a < 304) continue; s.fora(at(a, RO + 6, `<g transform="rotate(-90)">${leaf(k % 2 ? 84 : 100, k % 2 ? '#5ac46a' : '#3fa84f', 16)}</g>`, { rot: a + (k % 2 ? 40 : 140) })); }
    s.ring(s.soft('#ffcb4a', 0.45, 0.36));
    s.add(L(circ(M), '#fff3c4', 5, 'stroke-dasharray="3 16" stroke-linecap="round"'));
    s.add(xy(384, 106, [-76, -46, -16, 16, 46, 76].map((a, i) => `<g transform="rotate(${a - 90})">${leaf(i % 2 ? 130 : 108, i % 2 ? '#5ac46a' : '#3fa84f', 18)}</g>`).join('') + K('M-66 0 H66 L52 84 H-52Z', s.tone('#e8793a'), 22) + KR(-76, -14, 152, 32, s.tone('#f29a52'), 10, 20) + R(-48, 26, 12, 44, '#fff', 6, 'opacity="0.4"') + ink('M-40 60 h80', 4, 0.25)));
    s.add(xy(150, 640, KC(0, 0, 30, s.tone('#ff7ac6'), 16) + [0, 72, 144, 216, 288].map((a) => `<g transform="rotate(${a})">${KE(0, -34, 16, 22, s.tone('#ff9ed6'), 12)}</g>`).join('') + KC(0, 0, 16, s.tone('#ffd23f'), 10)), xy(640, 650, KC(0, 0, 22, s.tone('#fff'), 14) + [0, 72, 144, 216, 288].map((a) => `<g transform="rotate(${a})">${KE(0, -26, 12, 17, '#fff', 10)}</g>`).join('') + KC(0, 0, 12, s.tone('#ffd23f'), 8)));
    s.add(xy(110, 170, sparkle(24, '#fff')), xy(660, 170, sparkle(22, '#fff')));
  } },
];
