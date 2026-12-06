// Molduras, parte D: Noite Feliz, Cromado, Operação Tática, Arte de Rua, Galeria,
// Cidade Sombria, Nostalgia e as de quem apoia (Assinante e Super Assinante).
import { f, C, E, R, P, L, G, poly, CX, CY, RI, RO, M, OUT, TAU, lt, dk, pol, K, KC, KE, KR, KP, KL, ink, circ, arc, at, xy, flip, wave, star, starD, heart, sparkle, gem, leaf, bow, ribbon, wing } from './kit.mjs';
import { crown } from './pecas.mjs';

const gold = (s) => s.soft('#ffcf4a', 0.5, 0.36);
const band = (s) => s.clip(`<path d="${circ(RO)} ${circ(RI)}" clip-rule="evenodd"/>`);
const holo = (s, t = 0) => { const a = t * TAU; return s.lin([[0, '#ff9ad5'], [0.25, '#c9a8ff'], [0.5, '#8fe8ff'], [0.75, '#b8ffd9'], [1, '#fff3a0']], [0.5 - Math.cos(a) * 0.5, 0.5 - Math.sin(a) * 0.5, 0.5 + Math.cos(a) * 0.5, 0.5 + Math.sin(a) * 0.5]); };
const drips = (list, fill, w = 22) => { const dp = ([a, wd, len], up = 0) => { const [x, y] = pol(RO - 16, a); return `M${f(x - wd)} ${f(y - up)} V${f(y + len)} a${wd} ${wd} 0 0 0 ${2 * wd} 0 V${f(y - up)}Z`; }; return { back: list.map((d) => K(dp(d), fill, w)).join(''), front: list.map((d) => P(dp(d, 8), fill) + R(pol(RO - 16, d[0])[0] - d[1] * 0.55, pol(RO - 16, d[0])[1] + d[2] * 0.25, d[1] * 0.4, d[2] * 0.5, '#fff', d[1] * 0.2, 'opacity="0.5"')).join('') }; };

export default [
  { col: 'noite-feliz', file: 'moldura-1', name: 'Gorro de Natal', draw: (s) => {
    s.ring(s.soft('#e53935', 0.35, 0.4));
    for (let k = 0; k < 14; k += 1) s.add(at(k * 25.7 + 10, M + (k % 2 ? 14 : -14), C(0, 0, 7 + (k % 3) * 2, '#fff', 'opacity="0.95"')));
    let snow = `M${f(pol(RO + 4, 200)[0])} ${f(pol(RO + 4, 200)[1])} A${RO + 4} ${RO + 4} 0 0 1 ${f(pol(RO + 4, 340)[0])} ${f(pol(RO + 4, 340)[1])}`; for (let k = 0; k < 7; k += 1) { const p = pol(RO - 26 - (k % 2) * 14, 330 - k * 20); snow += ` Q${f(pol(RO - 2, 335 - k * 20)[0])} ${f(pol(RO - 2, 335 - k * 20)[1])} ${f(p[0])} ${f(p[1])}`; }
    s.add(K(`${snow}Z`, s.tone('#ffffff', { l: 0, d: 0.1 }), 20));
    s.add(xy(210, 176, K('M-120 60 Q-110 -90 10 -130 Q110 -150 170 -40 Q150 -70 110 -60 Q60 -40 60 60Z', s.tone('#ef3340'), 22) + ink('M-40 -60 Q20 -100 80 -76', 5, 0.3) + KC(176, -30, 34, s.tone('#ffffff', { l: 0, d: 0.12 }), 20) + KR(-140, 40, 220, 56, s.tone('#ffffff', { l: 0, d: 0.12 }), 28, 22) + E(-80, 56, 40, 8, '#fff') + E(-50, -70, 30, 12, '#fff', 'opacity="0.4" transform="rotate(-30 -50 -70)"'), -18));
    const holly = (c) => K('M0 0 Q20 -30 44 -22 Q40 -6 62 -4 Q52 12 70 26 Q46 30 44 50 Q24 36 0 40 Q10 20 0 0Z', s.tone(c), 16) + ink('M8 18 Q36 14 60 22', 4, 0.35);
    s.add(xy(600, 630, holly('#2f9a4a') + flip(holly('#3fae5a')) + xy(0, 40, flip(holly('#2f9a4a')), 150) + KC(-14, 16, 22, s.tone('#ef3340'), 14) + KC(18, 8, 20, s.tone('#ef3340'), 14) + KC(4, 40, 20, s.tone('#ef3340'), 14) + C(-20, 8, 5, '#fff') + C(12, 2, 5, '#fff'), 20, 1.25));
    const flake = (r) => [0, 60, 120].map((a) => `<g transform="rotate(${a})">${KL(`M0 ${-r} V${r} M0 ${-r * 0.55} l${-r * 0.26} ${-r * 0.22} M0 ${-r * 0.55} l${r * 0.26} ${-r * 0.22} M0 ${r * 0.55} l${-r * 0.26} ${r * 0.22} M0 ${r * 0.55} l${r * 0.26} ${r * 0.22}`, '#ffffff', r * 0.14, 5)}</g>`).join('');
    s.add(xy(660, 140, flake(40)), xy(110, 640, flake(34)), xy(700, 440, flake(22)), xy(384, 734, sparkle(18, '#fff')));
  } },
  { col: 'noite-feliz', file: 'moldura-2', name: 'Guirlanda', anim: true, draw: (s, t) => {
    for (let k = 0; k < 30; k += 1) { const a = k * 12; s.fora(at(a, RO - 2, `<g transform="rotate(-90)">${leaf(k % 2 ? 92 : 112, k % 3 ? '#1f8a3f' : '#2fa84f', 16)}</g>`, { rot: a + (k % 2 ? 40 : 140) })); }
    s.ring(s.soft('#2f9a4a', 0.35, 0.5));
    for (let k = 0; k < 20; k += 1) s.add(at(k * 18 + 9, M, `<g transform="rotate(${k % 2 ? 30 : -30})">${leaf(54, k % 2 ? '#3fb85a' : '#1f8a3f', 10)}</g>`, { rot: k * 18 + 9 }));
    [[-150, 0], [-100, 1], [-40, 2], [10, 0], [150, 1], [200, 2]].forEach(([a]) => s.add(at(a, RO + 6, KC(-16, 4, 17, s.tone('#ef3340'), 12) + KC(14, 6, 17, s.tone('#ef3340'), 12) + KC(0, -14, 17, s.tone('#ef3340'), 12) + C(-20, 0, 4, '#fff') + C(-4, -18, 4, '#fff'))));
    const bulbs = ['#ffd23f', '#3dd6ff', '#ff5fa8', '#7dff6b'];
    for (let k = 0; k < 12; k += 1) { const on = (k + Math.floor(t * 4)) % 2 === 0; const c = bulbs[k % 4]; s.add(at(k * 30 + 15, RI + 14, (on ? s.glow(0, 0, 44, c, 0.95) : '') + KE(0, 0, 11, 15, on ? lt(c, 0.35) : dk(c, 0.35), 10) + (on ? C(-3, -5, 3.4, '#fff') : ''))); }
    s.add(xy(384, 706, K('M-20 20 L-70 120 L-30 104 L-16 136 L14 30Z', s.tone('#b3122a'), 22) + K('M20 20 L70 120 L30 104 L16 136 L-14 30Z', s.tone('#c9142d'), 22) + bow(s, 250, '#ef3340', 22), 0, 0.86), xy(384, 44, star(s, 40, '#ffd23f', 18)));
  } },

  { col: 'cromado', file: 'moldura-1', name: 'Cromo Líquido', anim: true, draw: (s, t) => {
    const list = [[30, 20, 54], [50, 14, 30], [70, 24, 96], [92, 16, 46], [112, 22, 80], [134, 14, 36], [152, 18, 52]].map(([a, w, l], i) => [a, w, l * (0.75 + wave(t, i * 0.14) * 0.25)]);
    const d = drips(list, holo(s, t)); s.add(d.back);
    s.ring(holo(s, t), { gloss: 0.85 });
    s.add(d.front, L(circ(M), '#fff', 5, 'opacity="0.7"'), L(arc(RO - 12, 100, 170), '#7a5cff', 10, 'opacity="0.25"'));
    const ball = (r) => KC(0, 0, r, s.lin([[0, '#ffffff'], [0.45, '#c9d6ff'], [0.5, '#5a4fb0'], [0.6, '#b28cff'], [1, '#ffd9f5']]), 16) + E(-r * 0.3, -r * 0.42, r * 0.3, r * 0.16, '#fff', 'opacity="0.95"');
    s.add(xy(640, 132, ball(54)), xy(124, 640, ball(42)), xy(96, 176, ball(24)), xy(700, 560, ball(20)));
    [[150, 130, 40], [640, 640, 36], [384, 30, 20], [50, 400, 18], [720, 330, 22]].forEach(([x, y, r], i) => s.add(xy(x, y, `<g transform="scale(${f(0.6 + wave(t, i * 0.2) * 0.5)})">${sparkle(r, '#fff')}</g>`)));
  } },
  { col: 'cromado', file: 'moldura-2', name: 'Prismas', draw: (s) => {
    const bow7 = ['#ff3d6e', '#ff9a3d', '#ffe45e', '#5aff8a', '#3dd6ff', '#7a5cff', '#d65cff'];
    s.fora(G(bow7.map((c, i) => L(arc(350 + i * 7, 150, 250), c, 8) + L(arc(350 + i * 7, -40, 40), c, 8)).join(''), 'opacity="0.9"'));
    s.ring(s.soft('#5a4fd6', 0.35, 0.55), { gloss: 0.6 });
    bow7.forEach((c, i) => s.add(L(circ(RI + 20 + i * 6.4), c, 4.6, 'opacity="0.9"')));
    const prism = (z) => K(`M0 ${-z} L${z * 0.92} ${z * 0.62} L${-z * 0.92} ${z * 0.62}Z`, s.lin([[0, '#ffffff'], [0.5, '#d6ccff'], [1, '#9fd6ff']], [0, 0, 1, 1]), 22) + poly([[0, -z], [z * 0.92, z * 0.62], [z * 0.2, z * 0.62]], '#7a5cff', 'opacity="0.3"') + poly([[0, -z], [-z * 0.3, z * 0.62], [-z * 0.92, z * 0.62]], '#fff', 'opacity="0.6"') + ink(`M0 ${-z} L${z * 0.2} ${z * 0.62} M0 ${-z} L${-z * 0.3} ${z * 0.62}`, 4, 0.3) + bow7.map((c, i) => R(-z * 0.5 + i * z * 0.14, z * 0.2, z * 0.12, z * 0.3, c, 3, 'opacity="0.85"')).join('');
    s.add(xy(150, 150, prism(96), -16), xy(630, 630, prism(84), 18), xy(660, 160, prism(50), 28), xy(120, 640, prism(46), -30));
    s.add(xy(384, 32, sparkle(24, '#fff')), xy(384, 738, sparkle(20, '#fff')), xy(50, 384, sparkle(18, '#d6ccff')), xy(720, 400, sparkle(22, '#fff')));
  } },

  { col: 'operacao-tatica', file: 'moldura-1', name: 'Mira', anim: true, draw: (s, t) => {
    const br = (sx, sy) => KL(`M${384 + sx * 290} ${384 + sy * 356} H${384 + sx * 356} V${384 + sy * 290}`, '#ffd23f', 22, 10) + L(`M${384 + sx * 300} ${384 + sy * 364} H${384 + sx * 364} V${384 + sy * 300}`, '#fff', 4, 'opacity="0.5"');
    s.fora(br(-1, -1), br(1, -1), br(-1, 1), br(1, 1));
    s.ring(s.soft('#5a6474', 0.35, 0.5));
    const sa = t * 360; let sw = ''; for (let k = 0; k < 14; k += 1) sw += L(arc(M, sa - k * 7, sa - k * 7 - 7.4), '#7dff6b', RO - RI, `opacity="${f(0.55 * (1 - k / 14))}"`);
    s.add(G(sw, band(s)), at(sa, M, R(-3, -39, 6, 78, '#d6ffd0')));
    for (let k = 0; k < 36; k += 1) s.add(at(k * 10, RO - 14, R(-2.5, -8, 5, k % 9 === 0 ? 0 : k % 3 ? 12 : 20, '#f4f6fa', 2)));
    for (const a of [0, 90, 180, 270]) s.add(at(a, M, KR(-8, -44, 16, 88, s.tone('#ffd23f'), 4, 12)));
    s.add(L(circ(RI + 10), '#ffd23f', 4, 'opacity="0.8"'));
    const blip = pol(M, 205); s.add(s.glow(blip[0], blip[1], 30, '#ff5a4a', 0.4 + wave(t) * 0.6), KC(blip[0], blip[1], 10, '#ff5a4a', 8));
    for (let k = 0; k < 5; k += 1) s.add(KR(640 + k * 20, 96 - k * 10, 12, 20 + k * 10, s.tone(k < 3 ? '#7dff6b' : '#3a4a2a'), 3, 12));
    s.add(xy(120, 110, KR(-50, -8, 100, 16, s.tone('#ffd23f'), 4, 12) + KR(-50, 20, 64, 12, '#f4f6fa', 4, 10)));
  } },
  { col: 'operacao-tatica', file: 'moldura-2', name: 'Capacete Camuflado', draw: (s) => {
    s.fora(KL('M96 300 Q50 480 150 640', '#4a5a2a', 22, 10), KL('M672 300 Q718 480 618 640', '#4a5a2a', 22, 10));
    s.ring(s.soft('#6b8a3a', 0.3, 0.5));
    const bc = band(s); let c2 = ''; for (let k = 0; k < 16; k += 1) { const [x, y] = pol(M + s.r.b(-20, 20), k * 22.5 + 8); c2 += E(x, y, s.r.b(24, 44), s.r.b(14, 24), s.r.pick(['#3f5a2a', '#8a9a4a', '#2a3a1c']), `transform="rotate(${f(s.r.b(0, 180))} ${f(x)} ${f(y)})"`); }
    s.add(G(c2, `${bc} opacity="0.85"`), L(arc(RI + 32, 198, 258), '#fff', 14, 'opacity="0.45"'));
    const dome = 'M96 262 Q84 34 384 14 Q684 34 672 262 Q530 200 384 200 Q238 200 96 262Z'; const dc = s.clip(`<path d="${dome}"/>`);
    let camo = ''; for (let k = 0; k < 22; k += 1) { const x = s.r.b(100, 668); const y = s.r.b(20, 250); const r = s.r.b(30, 60); let d = ''; for (let j = 0; j < 9; j += 1) { const a = (j / 9) * TAU; const rr = r * (0.7 + s.r() * 0.5); d += `${j ? 'L' : 'M'}${f(x + Math.cos(a) * rr * 1.3)} ${f(y + Math.sin(a) * rr)} `; } camo += P(`${d}Z`, s.r.pick(['#3f5a2a', '#8a9a4a', '#2a3a1c', '#6b7a3a'])); }
    s.add(K(dome, '#5a7a34', 24), G(camo + P(dome, s.lin([[0, '#fff', 0.32], [0.5, '#fff', 0], [1, '#000', 0.35]])) + E(250, 90, 80, 22, '#fff', 'opacity="0.3" transform="rotate(-20 250 90)"'), dc), K('M84 262 Q238 196 384 196 Q530 196 684 262 L676 290 Q530 228 384 228 Q238 228 92 290Z', s.tone('#3f5a2a'), 20), xy(384, 120, star(s, 34, '#f4f6fa', 14)));
    const tag = (c) => KR(-30, 0, 60, 96, s.tone(c), 18, 18) + KC(0, 18, 7, OUT, 0) + ink('M-16 44 h32 M-16 60 h32 M-16 76 h20', 5, 0.4) + R(-22, 8, 8, 60, '#fff', 4, 'opacity="0.5"');
    s.add(KL('M560 640 Q600 600 640 560', '#c9ced8', 8, 6), xy(620, 590, tag('#b9bcc8'), 18), xy(586, 610, tag('#d9dce6'), -10));
    s.add(xy(150, 660, star(s, 40, '#ffd23f', 18), -12), xy(700, 470, sparkle(18, '#fff')));
  } },

  { col: 'arte-de-rua', file: 'moldura-1', name: 'Lata de Spray', anim: true, draw: (s, t) => {
    const fill = s.lin([[0, '#b6ff3d'], [0.5, '#39ff14'], [1, '#8a3cff']], [0, 0, 1, 1]);
    const list = [[96, 20, 60], [114, 14, 34], [132, 24, 100], [150, 16, 50], [168, 20, 70], [78, 14, 40]].map(([a, w, l], i) => [a, w, l * (0.7 + wave(t, i * 0.16) * 0.3)]);
    const d = drips(list, '#8a3cff'); s.add(d.back);
    let splat = ''; for (let k = 0; k < 14; k += 1) { const a = (k / 14) * TAU; const r = k % 2 ? 96 : 60; splat += `${k ? 'L' : 'M'}${f(Math.cos(a) * r)} ${f(Math.sin(a) * r * 0.9)} `; }
    s.fora(xy(150, 150, K(`${splat}Z`, s.tone('#ff2bd6'), 26, 'stroke-linejoin="round"') + C(-20, -20, 14, '#fff', 'opacity="0.5"'), 12), xy(96, 270, KC(0, 0, 14, s.tone('#ff2bd6'), 12)), xy(270, 84, KC(0, 0, 10, s.tone('#ff2bd6'), 10)));
    s.ring(fill, { gloss: 0.6 });
    s.add(d.front.replace(/#fff/g, '#d6b4ff'), L(circ(M), '#fff', 4, 'stroke-dasharray="2 18" stroke-linecap="round" opacity="0.9"'));
    for (let i = 0; i < 9; i += 1) { const ph = (t + i / 9) % 1; s.fora(`<g opacity="${f(1 - ph)}">${KC(600 - ph * 70 + Math.sin(i * 2.4) * 26, 500 - ph * 90 + Math.cos(i * 1.7) * 20, 7 + ph * 12, '#b6ff3d', 8)}</g>`); }
    s.add(xy(628, 640, KR(-52, -84, 104, 170, s.lin([[0, '#1a1a20'], [0.25, '#39ff14'], [0.75, '#2fd612'], [1, '#1a1a20']], [0, 0, 1, 0]), 12, 22) + R(-52, -40, 104, 60, '#fff', 0, 'opacity="0.92"') + star(s, 18, '#ff2bd6', 0) + K('M-52 -84 Q0 -120 52 -84Z', s.tone('#c9ced8'), 18) + KR(-18, -134, 36, 34, s.tone('#f4f6fa'), 6, 16) + R(-34, -124, 18, 10, OUT, 3) + R(-40, -70, 10, 130, '#fff', 5, 'opacity="0.45"'), 24));
    s.add(xy(660, 150, star(s, 40, '#ffe45e', 18), 14), xy(120, 640, star(s, 30, '#3df0ff'), -12), xy(384, 30, sparkle(18, '#fff')));
  } },
  { col: 'arte-de-rua', file: 'moldura-2', name: 'Coroa de Grafite', draw: (s) => {
    s.add(L(`${circ(RO)} ${circ(RI)}`, '#fff', 40));
    s.ring(s.lin([[0, '#ff2bd6'], [0.5, '#3df0ff'], [1, '#ffe45e']], [0, 0, 1, 1]), { gloss: 0.75 });
    for (let k = 0; k < 12; k += 1) s.add(at(k * 30 + 15, M, KC(0, 0, 9, '#fff', 8)));
    const cr = 'M-140 60 L-164 -70 L-84 -10 L0 -110 L84 -10 L164 -70 L140 60Z';
    s.add(xy(384, 96, `<path d="${cr}" fill="none" stroke="#fff" stroke-width="44" stroke-linejoin="round"/>` + K(cr, s.tone('#ffe45e'), 24) + ink('M-84 -10 L-96 44 M84 -10 L96 44 M0 -110 V44', 5, 0.3) + [[-110, 60, 40], [-30, 60, 26], [60, 60, 54], [120, 60, 30]].map(([x, y, l]) => K(`M${x - 11} ${y - 6} V${y + l} a11 11 0 0 0 22 0 V${y - 6}Z`, '#ffe45e', 20)).join('') + R(-136, 30, 272, 26, '#ffe45e', 0) + [[-164, -70], [0, -110], [164, -70]].map(([x, y]) => KC(x, y, 17, '#fff', 14)).join('') + E(-80, 6, 30, 10, '#fff', 'opacity="0.6"'), 0, 0.92));
    const arrow = K('M-60 -16 H10 V-40 L64 0 L10 40 V16 H-60Z', s.tone('#ff2bd6'), 22);
    s.add(xy(96, 400, `<g transform="scale(-1 1)">${arrow}</g>`, 0, 0.72), xy(672, 400, arrow, 0, 0.72));
    let splat = ''; for (let k = 0; k < 14; k += 1) { const a = (k / 14) * TAU; const r = k % 2 ? 70 : 44; splat += `${k ? 'L' : 'M'}${f(Math.cos(a) * r)} ${f(Math.sin(a) * r * 0.9)} `; }
    s.add(xy(630, 640, K(`${splat}Z`, s.tone('#39ff14'), 22) + C(-14, -14, 10, '#fff', 'opacity="0.6"'), 20), xy(130, 640, star(s, 54, '#3df0ff', 22), -14), xy(240, 720, KC(0, 0, 12, s.tone('#39ff14'), 10)), xy(540, 730, KC(0, 0, 10, s.tone('#ff2bd6'), 10)));
  } },

  { col: 'galeria', file: 'moldura-1', name: 'Moldura de Museu', draw: (s) => {
    s.add(K(`M70 30 H698 a40 40 0 0 1 40 40 V698 a40 40 0 0 1 -40 40 H70 a40 40 0 0 1 -40 -40 V70 a40 40 0 0 1 40 -40Z ${circ(RI)}`, gold(s), 24, 'fill-rule="evenodd"'));
    s.add(`<rect x="62" y="62" width="644" height="644" rx="26" fill="none" stroke="#a86a00" stroke-width="6" opacity="0.6"/>`, `<rect x="48" y="48" width="672" height="672" rx="34" fill="none" stroke="#fff" stroke-width="6" opacity="0.5"/>`, L(circ(RI + 12), '#a86a00', 6, 'opacity="0.6"'), L(arc(RI + 26, 198, 262), '#fff', 12, 'opacity="0.6"'));
    const corner = [-34, 0, 34].map((a, i) => `<g transform="rotate(${a - 45})">${leaf(i === 1 ? 150 : 116, i === 1 ? '#ffd95e' : '#f2b01e', 18)}</g>`).join('') + KC(0, 0, 30, s.tone('#ffe98a'), 16) + KC(0, 0, 12, s.tone('#e11d48'), 8);
    s.add(xy(60, 60, corner, 90), xy(708, 60, corner, 180), xy(708, 708, corner, 270), xy(60, 708, corner, 0));
    const shell = K('M0 40 L-60 -6 Q-56 -52 0 -62 Q56 -52 60 -6Z', s.tone('#ffd95e'), 18) + ink('M0 34 L-36 -44 M0 34 L0 -58 M0 34 L36 -44', 5, 0.35) + KC(0, 40, 13, s.tone('#fff3b0'), 10);
    s.add(xy(384, 48, shell, 0), xy(384, 720, shell, 180), xy(48, 384, shell, -90), xy(720, 384, shell, 90));
  } },
  { col: 'galeria', file: 'moldura-2', name: 'Louros de Ouro', anim: true, draw: (s, t) => {
    s.ring(gold(s), { r1: RI, r2: RI + 44, line: '#a86a00' });
    for (const sg of [-1, 1]) for (let k = 0; k < 9; k += 1) { const a = 90 + sg * (22 + k * 19); const big = k % 2 === 0; s.add(at(a, RI + 40, `<g transform="rotate(${sg > 0 ? -150 : -30})">${leaf(big ? 124 : 100, big ? '#ffd95e' : '#f2b01e', 18)}</g>`, { rot: a + 90 }), at(a + sg * 9, RI + 30, `<g transform="rotate(${sg > 0 ? -200 : 20})">${leaf(70, '#ffe98a', 14)}</g>`, { rot: a + 90 })); }
    s.add(xy(384, 700, K('M-24 10 L-80 110 L-36 94 L-20 130 L14 20Z', s.tone('#b3122a'), 22) + K('M24 10 L80 110 L36 94 L20 130 L-14 20Z', s.tone('#c9142d'), 22) + KC(0, 0, 46, s.tone('#ffc93c'), 22) + `<circle r="33" fill="none" stroke="#a86a00" stroke-width="4" opacity="0.6"/>` + P(starD(24), '#fff3b0')), xy(384, 52, star(s, 44, '#ffd95e', 20)));
    const sa = -90 + (t * 2 % 1) * 0; [[-150, 0], [-30, 0.33], [150, 0.66]].forEach(([a, ph]) => { const v = wave(t, ph); s.add(at(a, RO + 30, `<g opacity="${f(v)}" transform="scale(${f(0.5 + v * 0.7)})">${sparkle(30, '#fff')}</g>`, { rot: 0 })); });
  } },

  { col: 'cidade-sombria', file: 'moldura-1', name: 'Rolo de Filme', anim: true, draw: (s, t) => {
    s.ring(s.soft('#4a4a60', 0.3, 0.45), { gloss: 0.3 });
    const off = t * 15;
    for (let k = 0; k < 24; k += 1) { const a = k * 15 + off; s.add(at(a, RO - 13, KR(-8, -6, 16, 12, '#f4f6fa', 3, 0)), at(a, RI + 13, KR(-8, -6, 16, 12, '#f4f6fa', 3, 0))); }
    for (let k = 0; k < 12; k += 1) { const a = k * 30 + off; s.add(L(arc(M, a + 2, a + 26), k % 2 ? '#8a8aa0' : '#b9b9cc', 34), L(arc(M, a + 4, a + 12), '#fff', 10, 'opacity="0.35"')); }
    s.add(L(arc(RI + 32, 198, 258), '#fff', 12, 'opacity="0.35"'));
    const reel = KC(0, 0, 96, s.soft('#7a7a92', 0.3, 0.4), 22) + `<circle r="80" fill="none" stroke="#fff" stroke-width="4" opacity="0.4"/>` + [0, 72, 144, 216, 288].map((a) => `<g transform="rotate(${a})">${KC(0, -52, 22, '#2a2a38', 10)}</g>`).join('') + KC(0, 0, 18, s.tone('#f4f6fa'), 10) + C(0, 0, 6, OUT);
    s.add(xy(148, 150, `<g transform="rotate(${f(t * 72)})">${reel}</g>`));
    s.add(xy(608, 626, KR(-104, -30, 208, 120, s.soft('#3a3a4d', 0.2, 0.3), 12, 22) + ink('M-80 10 h100 M-80 36 h150 M-80 62 h120', 7, 0.5).replace(new RegExp(OUT, 'g'), '#f4f6fa') + xy(-104, -30, KR(0, -40, 208, 36, '#f4f6fa', 8, 20) + [0, 1, 2, 3, 4].map((k) => poly([[14 + k * 42, -40], [34 + k * 42, -40], [20 + k * 42, -4], [0 + k * 42, -4]], '#2a2a38')).join(''), -14 - wave(t) * 14), 10));
    s.add(xy(660, 150, star(s, 30, '#f4f6fa'), 12), xy(110, 640, sparkle(26, '#fff')));
  } },
  { col: 'cidade-sombria', file: 'moldura-2', name: 'Detetive', draw: (s) => {
    s.ring(s.soft('#3d5278', 0.35, 0.5));
    for (let k = 0; k < 36; k += 1) s.add(at(k * 10, M, R(-2, -30, 4, 60, '#fff', 2, 'opacity="0.12"')));
    s.add(L(circ(M), '#9fb4d6', 4, 'opacity="0.7"'));
    s.add(xy(190, 164, KE(0, 44, 196, 44, s.soft('#5a6a8a', 0.3, 0.4), 22) + E(-50, 34, 110, 14, '#fff', 'opacity="0.16"') + K('M-104 44 Q-110 -40 -70 -92 Q-40 -116 0 -84 Q40 -116 70 -92 Q110 -40 104 44Z', s.tone('#6a7a9c'), 22) + ink('M0 -84 Q-8 -30 0 10', 5, 0.3) + P('M-104 20 Q0 56 104 20 L104 44 Q0 80 -104 44Z', '#1c2434') + K('M80 20 l40 -70 l20 60Z', s.tone('#ef3340'), 14) + E(-56, -50, 14, 34, '#fff', 'opacity="0.25" transform="rotate(20 -56 -50)"'), -20));
    s.add(xy(604, 612, KL('M54 54 L132 132', '#8a5a2b', 34, 10) + L('M60 50 L126 116', '#c98a52', 8, 'opacity="0.8"') + KC(0, 0, 92, s.tone('#c9ced8'), 22) + KC(0, 0, 70, s.lin([[0, '#e6f6ff'], [1, '#8fd0ff']]), 12) + P('M-52 -18 A56 56 0 0 1 -6 -55 L-4 -40 A40 40 0 0 0 -38 -12Z', '#fff', 'opacity="0.9"') + C(30, 30, 9, '#fff', 'opacity="0.6"')));
    const foot = KE(0, 0, 20, 30, s.tone('#9fb4d6'), 14) + KE(0, 44, 15, 13, s.tone('#9fb4d6'), 14);
    s.add(xy(110, 600, foot, -24), xy(180, 690, foot, -6), xy(700, 440, sparkle(20, '#fff')), xy(384, 30, sparkle(16, '#9fb4d6')), xy(646, 150, KP([[0, -52], [44, -30], [38, 24], [0, 54], [-38, 24], [-44, -30]], s.tone('#ffc93c'), 20) + P(starD(24), '#fff3b0'), 12));
  } },

  { col: 'nostalgia', file: 'moldura-cd-rom', name: 'CD-ROM', anim: true, draw: (s, t) => {
    const r2 = RO + 40; const cp = s.clip(`<path d="${circ(r2)} ${circ(RI)}" clip-rule="evenodd"/>`);
    s.ring(s.soft('#e2e6f2', 0.4, 0.3), { r2, gloss: 0 });
    const cols = ['#ff5a8a', '#ffb347', '#fff27a', '#7dff9a', '#5ad6ff', '#9a7dff', '#ff7ae0']; let wed = '';
    for (const base of [t * 360, t * 360 + 180]) cols.forEach((c, i) => { const a1 = ((base - 40 + i * 12) * Math.PI) / 180; const a2 = ((base - 40 + (i + 1) * 12 + 0.6) * Math.PI) / 180; wed += poly([[CX, CY], [CX + Math.cos(a1) * 420, CY + Math.sin(a1) * 420], [CX + Math.cos(a2) * 420, CY + Math.sin(a2) * 420]], c, 'opacity="0.8"'); });
    s.add(G(wed, `${cp} ${s.blur(4)}`), L(circ(RI + 22), '#9aa0b8', 5, 'opacity="0.8"'), L(circ(r2 - 12), '#fff', 5, 'opacity="0.9"'), L(circ(RI + 9), '#fff', 5, 'opacity="0.8"'));
    for (const r of [RI + 44, RI + 66, RI + 88]) s.add(L(circ(r), '#fff', 2, 'opacity="0.35"'));
    s.add(xy(96, 96, sparkle(34, '#fff')), xy(676, 680, sparkle(28, '#fff')), xy(690, 84, star(s, 26, '#5ad6ff'), 10), xy(84, 690, star(s, 22, '#ff7ae0'), -10));
  } },
  { col: 'nostalgia', file: 'moldura-glitter-2000', name: 'Glitter 2000', draw: (s) => {
    s.ring(s.lin([[0, '#ff7ad9'], [0.5, '#c45cff'], [1, '#6a5cff']], [0, 0, 1, 1]), { gloss: 0.8 });
    for (let k = 0; k < 90; k += 1) { const [x, y] = pol(RI + 8 + s.r() * (RO - RI - 16), s.r() * 360); s.add(s.r() < 0.25 ? xy(x, y, sparkle(s.r.b(5, 10), '#fff', 0)) : C(x, y, s.r.b(1.6, 4), s.r.pick(['#fff', '#fff3a0', '#bff6ff']), `opacity="${f(s.r.b(0.6, 1))}"`)); }
    const bfly = (c1, c2) => [-1, 1].map((d) => K(`M0 0 C${d * 30} -70 ${d * 110} -70 ${d * 96} -10 C${d * 90} 20 ${d * 40} 16 0 0Z`, s.tone(c1), 18) + K(`M0 0 C${d * 50} 6 ${d * 84} 30 ${d * 60} 62 C${d * 36} 76 ${d * 12} 40 0 0Z`, s.tone(c2), 18) + C(d * 62, -30, 12, '#fff', 'opacity="0.7"') + C(d * 44, 36, 8, '#fff', 'opacity="0.7"')).join('') + KE(0, 4, 9, 40, OUT, 0) + ink('M-4 -30 q-10 -24 -24 -30 M4 -30 q10 -24 24 -30', 5, 1);
    s.add(xy(150, 150, bfly('#ff7ad9', '#ffd23f'), -20), xy(640, 630, bfly('#5ad6ff', '#c45cff'), 16, 0.86));
    s.add(xy(640, 140, heart(s, 44, '#ff4f9a', 20), 14), xy(124, 640, star(s, 50, '#fff27a', 20), -12), xy(230, 716, heart(s, 22, '#5ad6ff', 14), -10), xy(540, 60, star(s, 24, '#ff7ad9'), 12));
    s.add(xy(384, 30, sparkle(26, '#fff')), xy(384, 738, sparkle(22, '#fff')), xy(46, 384, sparkle(22, '#fff3a0')), xy(722, 384, sparkle(22, '#bff6ff')));
  } },
  { col: 'nostalgia', file: 'moldura-janela-classica', name: 'Janela Clássica', draw: (s) => {
    const face = '#d6d2c8';
    s.add(K(`M50 40 H718 a10 10 0 0 1 10 10 V718 a10 10 0 0 1 -10 10 H50 a10 10 0 0 1 -10 -10 V50 a10 10 0 0 1 10 -10Z ${circ(RI)}`, face, 24, 'fill-rule="evenodd"'));
    s.add(R(46, 46, 676, 6, '#fff'), R(46, 46, 6, 676, '#fff'), R(46, 716, 676, 6, '#7a766e'), R(716, 46, 6, 676, '#7a766e'));
    s.add(R(58, 58, 652, 62, s.lin([[0, '#0b2a8a'], [1, '#6aa8f2']], [0, 0, 1, 0])), KR(70, 70, 38, 38, s.tone('#ffd23f'), 4, 8), R(120, 80, 190, 18, '#fff', 4));
    [['M-10 8 h20', 564], ['M-10 -10 h20 v20 h-20Z', 614], ['M-9 -9 l18 18 m0 -18 l-18 18', 664]].forEach(([d, x]) => s.add(R(x - 21, 68, 42, 42, face), R(x - 21, 68, 42, 4, '#fff'), R(x - 21, 68, 4, 42, '#fff'), R(x - 21, 106, 42, 4, '#5a5650'), R(x + 17, 68, 4, 42, '#5a5650'), xy(x, 89, L(d, OUT, 5))));
    s.add(L(circ(RI + 8), '#5a5650', 12), L(arc(RI + 8, 20, 160), '#fff', 12), L(circ(RI + 20), '#b9b4a8', 4));
    s.add(R(60, 668, 400, 40, face), R(60, 668, 400, 4, '#7a766e'), R(60, 668, 4, 40, '#7a766e'), R(60, 704, 400, 4, '#fff'), R(74, 682, 150, 12, '#3a3a3a', 4, 'opacity="0.7"'), R(472, 668, 236, 40, face), R(472, 668, 236, 4, '#7a766e'), R(472, 668, 4, 40, '#7a766e'), [0, 1, 2, 3, 4, 5, 6].map((k) => R(484 + k * 22, 678, 16, 20, '#0b2a8a')).join(''));
    s.add(xy(650, 560, K('M0 0 V96 L24 74 L42 114 L62 104 L44 66 H76Z', '#ffffff', 16), -8), xy(120, 180, KC(0, 0, 30, s.tone('#ef3340'), 14) + L('M-12 -12 l24 24 m0 -24 l-24 24', '#fff', 8)));
  } },

  { col: 'apoio', file: 'moldura-assinante', name: 'Assinante', anim: true, draw: (s, t) => {
    s.fora(xy(384, 694, ribbon(s, 330, 84, '#7a3cff')));
    s.ring(s.soft('#8a4dff', 0.4, 0.45), { line: '#ffd23f' });
    s.add(L(circ(RO - 9), '#ffd23f', 5), L(circ(RI + 9), '#ffd23f', 5));
    for (let k = 0; k < 12; k += 1) { const a = k * 30 + 15; if (a > 60 && a < 120) continue; if (a > 240 && a < 300) continue; s.add(at(a, M, KP([[0, -13], [10, 0], [0, 13], [-10, 0]], '#ffe98a', 8))); }
    s.add(xy(384, 76, KC(0, 0, 76, s.tone('#ffc93c'), 22) + `<circle r="60" fill="none" stroke="#a86a00" stroke-width="5" opacity="0.6"/>` + `<g transform="translate(0 4) scale(1.7)">${gem(60, '#c45cff', 12)}</g>`));
    for (const a of [180, 0]) s.add(at(a, RO + 6, star(s, 34, '#ffd23f', 16), { rot: 0 }));
    s.add(xy(384, 700, star(s, 28, '#ffe98a')), xy(304, 706, KC(0, 0, 8, '#ffe98a', 8)), xy(464, 706, KC(0, 0, 8, '#ffe98a', 8)));
    [[130, 150, 30, 0], [640, 150, 30, 0.5], [90, 560, 20, 0.25], [680, 560, 20, 0.75]].forEach(([x, y, r, ph]) => { const v = wave(t, ph); s.add(xy(x, y, `<g opacity="${f(0.3 + v * 0.7)}" transform="scale(${f(0.6 + v * 0.5)})">${sparkle(r, '#fff')}</g>`)); });
  } },
  { col: 'apoio', file: 'moldura-super-assinante', name: 'Super Assinante', anim: true, draw: (s, t) => {
    const flap = Math.sin(t * TAU) * 5;
    const rb = ['#ef3340', '#ff8a1f', '#ffd23f', '#3fae5a', '#3d82f0', '#8a4dca'];
    s.fora(xy(384, 694, ribbon(s, 340, 88, '#ffffff') + G(rb.map((c, i) => R(-170 + i * 56.7, -60, 57, 130, c)).join(''), s.clip('<path d="M-170 -44 Q0 -9 170 -44 V44 Q0 79 -170 44Z"/>')) + `<path d="M-170 -44 Q0 -9 170 -44 V44 Q0 79 -170 44Z" fill="none" stroke="${OUT}" stroke-width="10" stroke-linejoin="round"/>` + P('M-160 -30 Q0 4 160 -30 v12 Q0 16 -160 -18Z', '#fff', 'opacity="0.4"')));
    s.ring(s.soft('#ffcf4a', 0.5, 0.36), { line: '#a86a00' });
    for (let k = 0; k < 12; k += 1) s.add(at(k * 30, M, KP([[0, -11], [8, 0], [0, 11], [-8, 0]], '#fff3b0', 6)));
    for (let k = 0; k < 24; k += 1) { const a = k * 15 + 7.5; if ((a > 226 && a < 314) || (a > 58 && a < 122)) continue; s.add(at(a, RO + 2, KC(0, 0, 12, s.tone('#fff3c4'), 10))); }
    s.add(xy(628, 214, wing(s, 176), -50 + flap), xy(140, 214, flip(wing(s, 176)), 50 - flap));
    s.add(xy(384, 102, crown(s, 262)), xy(384, 704, star(s, 26, '#fff')));
    [[60, 300, 20, 0], [708, 300, 20, 0.5], [70, 600, 22, 0.25], [700, 600, 22, 0.75], [384, 742, 14, 0.4]].forEach(([x, y, r, ph]) => { const v = wave(t, ph); s.add(xy(x, y, `<g opacity="${f(0.3 + v * 0.7)}" transform="scale(${f(0.6 + v * 0.5)})">${sparkle(r, '#fff')}</g>`)); });
  } },
];
