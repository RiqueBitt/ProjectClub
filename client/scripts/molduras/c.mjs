// Molduras, parte C: Erro Fatal, Álbum de Fotos, Oceano Profundo, Floresta Encantada,
// Volta às Aulas, Engrenagens, Catedral, Doceria.
import { f, C, E, R, P, L, G, poly, CX, CY, RI, RO, M, OUT, TAU, lt, dk, pol, K, KC, KE, KR, KP, KL, ink, circ, arc, at, xy, flip, wave, star, heart, sparkle, leaf, flower, bow, bubble } from './kit.mjs';
import { fish, gear, mushroom } from './pecas.mjs';

const brass = (s) => s.soft('#e0ad48', 0.5, 0.42);

export default [
  { col: 'erro-fatal', file: 'moldura-1', name: 'Anel Bugado', anim: true, fps: 8, draw: (s, t) => {
    const j = (k) => Math.round(Math.sin((t * 3 + k * 0.37) * TAU) * 22);
    s.add(`<path d="${circ(RO, CX - 16 - j(0) * 0.4)} ${circ(RI, CX - 16 - j(0) * 0.4)}" fill="#2bf0ff" fill-rule="evenodd" opacity="0.9"/>`, `<path d="${circ(RO, CX + 16 + j(1) * 0.4)} ${circ(RI, CX + 16 + j(1) * 0.4)}" fill="#ff2bd6" fill-rule="evenodd" opacity="0.9"/>`);
    s.ring(s.soft('#7a3cff', 0.3, 0.5));
    [[140, 26, '#ff2bd6'], [226, 16, '#2bf0ff'], [320, 30, '#b14dff'], [452, 18, '#ff2bd6'], [548, 28, '#2bf0ff'], [630, 14, '#ffffff']].forEach(([y, h, c], k) => { const dx = j(k + 2) * 2; const half = Math.sqrt(Math.max(0, RO * RO - (y - CY) ** 2)); const inn = Math.sqrt(Math.max(0, RI * RI - (y - CY) ** 2)); for (const sg of [-1, 1]) { const x1 = CX + sg * inn + dx; const x2 = CX + sg * half + dx; s.add(KR(Math.min(x1, x2), y, Math.abs(x2 - x1), h, c, 0, 12)); } });
    s.add(xy(600, 624, KR(-116, -80, 232, 160, s.soft('#2b2450', 0.15, 0.3), 14, 22) + P('M-116 -66 a14 14 0 0 1 14 -14 h204 a14 14 0 0 1 14 14 v20 h-232Z', s.tone('#ff2bd6')) + KR(82, -74, 24, 22, '#fff', 4, 0) + L('M88 -69 l12 12 m0 -12 l-12 12', OUT, 4) + R(-100, -70, 90, 12, '#fff', 6, 'opacity="0.85"') + KP([[-84, 48], [-46, -18], [-8, 48]], s.tone('#ffd23f'), 14) + R(-50, 2, 8, 26, OUT, 4) + C(-46, 38, 4.6, OUT) + R(10, -12, 84, 12, '#cfc8ff', 6) + R(10, 12, 60, 12, '#cfc8ff', 6, 'opacity="0.6"') + R(10, 36, 74, 12, '#cfc8ff', 6, 'opacity="0.6"'), 8));
    for (const [x, y, q, c] of [[110, 130, 34, '#2bf0ff'], [164, 190, 20, '#ff2bd6'], [660, 120, 28, '#ff2bd6'], [100, 620, 26, '#b14dff'], [160, 680, 16, '#ffffff'], [710, 300, 18, '#2bf0ff'], [60, 420, 14, '#ff2bd6']]) s.add(KR(x - q / 2 + j(x) * 0.3, y - q / 2, q, q, s.tone(c), 0, 14));
  } },
  { col: 'erro-fatal', file: 'moldura-2', name: 'Pixels Quebrados', draw: (s) => {
    const q = 26; let back = ''; let front = ''; const cols = ['#2bf0ff', '#3d82f0', '#7a3cff', '#ff2bd6', '#2bf0ff', '#3d82f0'];
    for (let gy = 0; gy * q < 768; gy += 1) for (let gx = 0; gx * q < 768; gx += 1) { const x = gx * q + 7; const y = gy * q + 7; const d = Math.hypot(x + q / 2 - CX, y + q / 2 - CY); const far = d > RO + 8; if (d < RI - 6) continue; if (far && (d > RO + 100 || s.r() > 0.22 - (d - RO) / 560)) continue; if (!far && d > RO - 22 && s.r() < 0.1) continue; back += `<rect x="${x}" y="${y}" width="${q}" height="${q}" fill="${OUT}" stroke="${OUT}" stroke-width="20" stroke-linejoin="round"/>`; const c = s.r.pick(cols); front += R(x - 0.3, y - 0.3, q + 0.6, q + 0.6, c) + R(x + 3, y + 3, 8, 5, '#fff', 0, 'opacity="0.35"'); }
    s.add(back, front);
    s.add(xy(150, 150, KR(-50, -11, 100, 22, '#ffffff', 0, 14)), xy(636, 640, KR(-60, -10, 120, 20, s.tone('#ff2bd6'), 0, 14)), xy(650, 196, KR(-36, -9, 72, 18, s.tone('#2bf0ff'), 0, 14)), xy(120, 610, KP([[0, -40], [36, 26], [-36, 26]], s.tone('#ffd23f'), 16) + R(-4, -14, 8, 22, OUT, 4) + C(0, 16, 4.6, OUT)));
  } },

  { col: 'album-de-fotos', file: 'moldura-1', name: 'Polaroide', anim: true, draw: (s, t) => {
    s.add(`<g transform="rotate(-4 384 384)">${K(`M86 86 a22 22 0 0 1 22 -22 h552 a22 22 0 0 1 22 22 v636 a22 22 0 0 1 -22 22 h-552 a22 22 0 0 1 -22 -22Z ${circ(RI)}`, s.lin([[0, '#fffdf5'], [1, '#e9dcc0']]), 24, 'fill-rule="evenodd"')}${L(circ(RI + 9), '#cbbd9e', 6)}${R(98, 76, 572, 10, '#fff', 5, 'opacity="0.7"')}${ink('M140 700 q22 -26 44 0 t44 0 t44 0 t44 0 t44 0', 7, 0.5)}${xy(596, 694, heart(s, 28, '#ff6b8a', 14), 10)}${xy(130, 126, sparkle(16, '#ffd95e', 6))}</g>`);
    s.add(xy(384, 58, KR(-110, -30, 220, 60, '#ffd95e', 4, 16) + [0, 1, 2, 3, 4, 5, 6].map((k) => R(-98 + k * 30, -30, 13, 60, '#fff', 0, 'opacity="0.45"')).join(''), -6));
    s.add(xy(680, 150, KL('M0 -60 v96 a22 22 0 0 0 44 0 v-74 a12 12 0 0 0 -24 0 v62', '#b9bcc8', 9, 7), 16));
    const fl = wave(t); s.add(xy(120, 660, `<g opacity="${f(fl)}" transform="scale(${f(0.6 + fl * 0.6)})">${sparkle(40, '#fff')}</g>`), xy(690, 690, `<g opacity="${f(1 - fl)}" transform="scale(${f(0.6 + (1 - fl) * 0.5)})">${sparkle(28, '#ffd95e')}</g>`));
  } },
  { col: 'album-de-fotos', file: 'moldura-2', name: 'Fita Adesiva', draw: (s) => {
    s.ring(s.lin([[0, '#ff9ecb'], [0.35, '#ffe08a'], [0.7, '#9be8c9'], [1, '#9fc5ff']], [0, 0, 1, 1]));
    s.add(L(circ(M), '#fff', 5, 'stroke-dasharray="12 14" opacity="0.95"'));
    const zig = (x) => [0, 1, 2, 3, 4].map((k) => `${x} ${-36 + k * 18} ${x + (k % 2 ? 0 : (x < 0 ? 12 : -12))} ${-27 + k * 18}`).join(' L');
    const tape = (c, pat) => K(`M-104 -36 H104 L${zig(104)} L104 36 H-104 L${[0, 1, 2, 3, 4].map((k) => `${-104 + (k % 2 ? 0 : 12)} ${27 - k * 18} -104 ${18 - k * 18}`).join(' L')}Z`, c, 18) + pat;
    const stripes = [0, 1, 2, 3, 4, 5, 6].map((k) => R(-84 + k * 26, -36, 11, 72, '#fff', 0, 'opacity="0.5"')).join('');
    const dots = [0, 1, 2, 3, 4].map((k) => C(-70 + k * 36, -12, 9, '#fff', 'opacity="0.65"') + C(-52 + k * 36, 14, 9, '#fff', 'opacity="0.65"')).join('');
    const hearts = [0, 1, 2, 3].map((k) => xy(-66 + k * 44, 0, K('M0 10 C-18 -2 -10 -16 0 -6 C10 -16 18 -2 0 10Z', '#fff', 0, 'opacity="0.75"'))).join('');
    s.add(xy(156, 156, tape('#ffd95e', stripes), -45), xy(612, 156, tape('#7be495', dots), 45), xy(156, 612, tape('#ff9ecb', hearts), 45), xy(612, 612, tape('#8fd0ff', stripes), -45));
    s.add(xy(384, 44, heart(s, 30, '#ff6b8a', 16)), xy(384, 726, star(s, 30, '#ffd95e')), xy(46, 384, sparkle(22, '#fff')), xy(722, 384, sparkle(22, '#fff')));
  } },

  { col: 'oceano-profundo', file: 'moldura-1', name: 'Peixinhos', anim: true, draw: (s, t) => {
    const weed = (x, h, c, ph) => { let d = `M${x} 770`; const n = Math.round(h / 60); let o = ''; for (let k = 0; k < n; k += 1) { const sw = (k % 2 ? 1 : -1) * (26 + wave(t, ph) * 14); d += ` q${f(sw)} -30 0 -60`; o += xy(x + sw * 0.5, 770 - k * 60 - 30, `<g transform="rotate(${k % 2 ? -30 : 210})">${leaf(46, c, 12)}</g>`); } return KL(d, c, 14, 8) + o; };
    s.fora(weed(84, 250, '#1fae8a', 0), weed(140, 170, '#3fc98f', 0.3), weed(690, 190, '#1fae8a', 0.6));
    s.ring(s.soft('#4fb8f5', 0.45, 0.45));
    for (let k = 0; k < 14; k += 1) { const a = 196 + k * 11; const p = pol(RO - 14, a); s.add(`<path d="M${f(p[0] - 12)} ${f(p[1])} q12 -16 24 0" fill="none" stroke="#e6fbff" stroke-width="5" stroke-linecap="round" opacity="0.85" transform="rotate(${a + 90} ${f(p[0])} ${f(p[1])})"/>`); }
    for (let k = 0; k < 9; k += 1) s.add(at(20 + k * 17, M, C(0, 0, 4 + (k % 3) * 2.5, '#e6fbff', 'opacity="0.75"')));
    s.add(xy(578, 630 + Math.sin(t * TAU) * 8, fish(s, '#ff8a1f', 1.12), 12 + Math.sin(t * TAU) * 4), xy(160, 150 + Math.sin((t + 0.4) * TAU) * 8, flip(fish(s, '#3fd0e8', 0.74)), -16), xy(254, 80, flip(fish(s, '#ffd23f', 0.42)), -8));
    for (let i = 0; i < 9; i += 1) { const ph = (t + i * 0.23) % 1; const col = i % 2 ? 660 + ((i * 13) % 60) : 70 + ((i * 29) % 80); s.fora(`<g opacity="${f(Math.min(1, Math.sin(ph * Math.PI) * 2))}">${xy(col + Math.sin((ph * 2 + i) * TAU) * 10, 700 - ph * 660, bubble(10 + (i % 4) * 5))}</g>`); }
    s.add(xy(700, 500, star(s, 30, '#ff9a3d'), 14), xy(260, 730, KC(0, 0, 16, s.tone('#fff8e6'), 12)));
  } },
  { col: 'oceano-profundo', file: 'moldura-2', name: 'Conchas e Corais', draw: (s) => {
    const coral = (x, y, len, ang, w, c, d = 3) => { const x2 = x + Math.cos(ang) * len; const y2 = y + Math.sin(ang) * len; let o = KL(`M${f(x)} ${f(y)} L${f(x2)} ${f(y2)}`, c, w, 8); if (d > 0) o += coral(x2, y2, len * 0.72, ang - 0.5, w * 0.82, c, d - 1) + coral(x2, y2, len * 0.72, ang + 0.5, w * 0.82, c, d - 1); else o += KC(x2, y2, w * 0.8, lt(c, 0.3), 8); return o; };
    s.fora(coral(130, 770, 104, -Math.PI / 2 - 0.1, 26, '#ff6f91'), coral(262, 772, 62, -Math.PI / 2 + 0.2, 18, '#ffb347'), coral(700, 300, 56, -Math.PI / 2 + 0.5, 16, '#b28cff'));
    s.ring(s.soft('#3fd0c2', 0.45, 0.45));
    for (let k = 0; k < 12; k += 1) s.add(at(k * 30 + 10, M, KC(0, 0, 10, s.tone('#fff8e6'), 8)));
    let shell = K('M0 74 L-104 -12 Q-98 -86 -50 -104 Q0 -124 50 -104 Q98 -86 104 -12Z', s.soft('#ffc2d6', 0.4, 0.3), 22); for (const dx of [-70, -36, 0, 36, 70]) shell += ink(`M0 64 L${dx} ${-88 + Math.abs(dx) * 0.32}`, 6, 0.4); shell += KR(-28, 56, 56, 28, s.tone('#ffb8cf'), 10, 18) + E(-44, -70, 26, 10, '#fff', 'opacity="0.6" transform="rotate(-24 -44 -70)"');
    s.add(xy(616, 632, shell, -16));
    s.add(xy(630, 150, K(`M0 -84 Q14 -28 80 -26 Q30 6 50 68 Q0 30 -50 68 Q-30 6 -80 -26 Q-14 -28 0 -84Z`, s.tone('#ff9a3d'), 22) + [[0, -40], [-34, -10], [34, -10], [0, 4], [-22, 34], [22, 34]].map(([x, y]) => C(x, y, 7, '#ffe0b0')).join('') + E(-20, -40, 8, 16, '#fff', 'opacity="0.5" transform="rotate(20 -20 -40)"'), 14));
    s.add(xy(146, 150, KC(0, 0, 40, s.tone('#fff8e6', { l: 0, d: 0.14 }), 18) + C(-12, -12, 12, '#fff') + `<path d="M-22 14 A28 28 0 0 0 16 24" fill="none" stroke="#e8c9d6" stroke-width="5" stroke-linecap="round"/>`), xy(84, 250, bubble(18)), xy(214, 80, bubble(14)), xy(710, 430, bubble(18)), xy(400, 734, bubble(14)));
  } },

  { col: 'floresta-encantada', file: 'moldura-1', name: 'Vinha Encantada', anim: true, draw: (s, t) => {
    for (let k = 0; k < 24; k += 1) { const a = k * 15; s.fora(at(a, RO - 6, `<g transform="rotate(-90)">${leaf(k % 2 ? 86 : 106, k % 3 ? '#3fa84f' : '#5ac46a', 16)}</g>`, { rot: a + (k % 2 ? 40 : 140) })); }
    s.ring(s.soft('#3fae52', 0.4, 0.45));
    s.add(L(circ(M), '#1f6b34', 8, 'stroke-dasharray="46 30" opacity="0.6"'), L(circ(M), '#c9ffd1', 3, 'stroke-dasharray="4 72" stroke-linecap="round"'));
    [[-140, 48], [-52, 40], [18, 50], [98, 40], [172, 44]].forEach(([a, r], i) => s.add(at(a, RO + 12, flower(s, r, '#ffffff', '#ffd23f', 6, 16), { rot: i * 40 })));
    [[90, 90, 12], [680, 100, 10], [690, 680, 12], [80, 670, 10], [384, 28, 9], [384, 740, 9], [40, 384, 8], [728, 384, 8]].forEach(([x, y, r], i) => { const a = 0.25 + wave(t, i / 8) * 0.75; s.add(s.glow(x, y, r * 5, '#e9ff8a', a), KC(x, y + Math.sin((t + i / 8) * TAU) * 8, r, '#f4ffb0', 8)); });
  } },
  { col: 'floresta-encantada', file: 'moldura-2', name: 'Cogumelos', draw: (s) => {
    for (let k = 0; k < 18; k += 1) { const a = 150 + k * 15; s.fora(at(a, RO - 6, `<g transform="rotate(-90)">${leaf(k % 2 ? 80 : 100, k % 3 ? '#3fa84f' : '#5ac46a', 16)}</g>`, { rot: a + (k % 2 ? 40 : 140) })); }
    s.ring(s.soft('#4fb85f', 0.4, 0.45));
    s.add(L(circ(M), '#c9ffd1', 5, 'stroke-dasharray="4 22" stroke-linecap="round" opacity="0.95"'));
    s.add(xy(158, 720, mushroom(s, 1.7)), xy(280, 744, mushroom(s, 0.9, '#ff7a3d')), xy(626, 734, mushroom(s, 1.3)), xy(716, 750, mushroom(s, 0.66, '#ff7a3d')), xy(470, 752, mushroom(s, 0.5, '#b28cff')));
    for (const [x, y, r] of [[110, 110, 12], [660, 120, 10], [710, 420, 9], [60, 400, 9], [384, 28, 8]]) s.add(s.glow(x, y, r * 5, '#e9ff8a', 0.85), KC(x, y, r, '#f4ffb0', 8));
  } },

  { col: 'volta-as-aulas', file: 'moldura-1', name: 'Lápis de Cor', anim: true, draw: (s, t) => {
    const pencil = (c, len = 260) => KR(-22, -len / 2, 44, len, c, 4, 22) + R(-22, -len / 2, 14, len, '#fff', 0, 'opacity="0.3"') + R(8, -len / 2, 14, len, '#000', 0, 'opacity="0.16"') + KP([[-22, -len / 2], [0, -len / 2 - 60], [22, -len / 2]], '#f6dcb0', 22) + poly([[-9, -len / 2 - 36], [0, -len / 2 - 60], [9, -len / 2 - 36]], c) + KR(-22, len / 2 - 4, 44, 26, s.tone('#c9ced8'), 3, 22) + ink(`M-22 ${len / 2 + 6} h44`, 3, 0.3) + KR(-22, len / 2 + 18, 44, 30, s.tone('#ff8fa3'), 9, 22);
    s.fora(xy(142, 168, pencil('#3d82f0'), -40, 0.92), xy(214, 108, pencil('#ef3340'), -66, 0.92), xy(624, 630, pencil('#ffc93c'), 140, 0.92));
    const seg = ['#ef3340', '#ff8a1f', '#ffd23f', '#3fae5a', '#3d82f0', '#8a4dca'];
    seg.forEach((c, i) => s.add(`<path d="${arc(M, i * 60 - 90 + t * 60, i * 60 - 29.5 + t * 60)}" fill="none" stroke="${c}" stroke-width="${RO - RI}"/>`));
    s.ring('none', { plain: true });
    s.add(L(circ(RI + 7), '#000', 14, 'opacity="0.2"'), L(arc(RO - 14, 8, 168), '#000', 26, 'opacity="0.18"'), L(arc(RI + 32, 198, 258), '#fff', 16, 'opacity="0.7"'), L(arc(RI + 32, 270, 283), '#fff', 16, 'opacity="0.7"'), L(arc(RO - 8, 186, 322), '#fff', 6, 'opacity="0.55"'));
    s.add(xy(634, 150, star(s, 50, '#ffd23f', 20), 14), xy(124, 640, star(s, 34, '#7be495'), -12), xy(706, 420, sparkle(22, '#fff')), xy(226, 716, KC(0, 0, 14, s.tone('#ff8fa3'), 12)));
  } },
  { col: 'volta-as-aulas', file: 'moldura-2', name: 'Post-it', draw: (s) => {
    s.ring(s.soft('#ff8ac4', 0.4, 0.34));
    s.add(L(circ(M), '#fff', 5, 'stroke-dasharray="18 12" opacity="0.8"'));
    const noteS = (c, extra = '') => K('M-80 -80 H80 V48 L48 80 H-80Z', s.tone(c, { l: 0.3, d: 0.14 }), 22) + poly([[80, 48], [48, 80], [48, 48]], dk(c, 0.3)) + ink('M-52 -36 h90 M-52 -8 h104 M-52 20 h60', 7, 0.3) + extra;
    s.add(xy(150, 150, noteS('#ffe45e', KR(-28, -102, 56, 32, '#ff6b6b', 3, 14, 'opacity="0.95"') + R(-22, -102, 10, 32, '#fff', 0, 'opacity="0.4"')), -12), xy(622, 146, noteS('#7be495', xy(40, 40, K('M-14 0 l10 12 l20 -24', 'none', 0) + ink('M-14 0 l10 12 l20 -24', 9, 0.6))), 10), xy(150, 626, noteS('#b28cff', xy(34, 36, heart(s, 16, '#fff', 0))), 8), xy(618, 622, noteS('#5ad6ff', xy(0, -84, KC(0, 0, 18, s.tone('#ef3340'), 14) + C(-5, -5, 5, '#fff', 'opacity="0.8"'))), -9));
    s.add(xy(384, 40, sparkle(22, '#fff')), xy(384, 728, heart(s, 24, '#ffe45e', 14)), xy(44, 384, KC(0, 0, 9, '#fff', 10)), xy(724, 384, KC(0, 0, 9, '#ffe45e', 10)));
  } },

  { col: 'engrenagens', file: 'moldura-1', name: 'Engrenagens', anim: true, draw: (s, t) => {
    s.fora(`<g transform="rotate(${f(t * 18)} ${CX} ${CY})">${[...Array(20)].map((_, k) => at(k * 18, RO + 10, KR(-26, -26, 52, 52, s.tone('#d9a441'), 8, 22))).join('')}</g>`);
    s.ring(brass(s), { line: '#7a4f10' });
    for (let k = 0; k < 12; k += 1) s.add(at(k * 30 + 15, M, KC(0, 0, 9, s.tone('#fff3c4'), 8) + C(0, 0, 3, '#7a4f10', 'opacity="0.6"')));
    s.add(xy(626, 142, `<g transform="rotate(${f(-t * 40)})">${gear(s, 72, 9, '#c9703a')}</g>`), xy(150, 630, `<g transform="rotate(${f(t * 45)})">${gear(s, 62, 8, '#b9bcc8')}</g>`), xy(694, 596, `<g transform="rotate(${f(-t * 51.4 + 10)})">${gear(s, 34, 7, '#d9a441')}</g>`), xy(92, 176, `<g transform="rotate(${f(t * 51.4)})">${gear(s, 30, 7, '#c9703a')}</g>`));
  } },
  { col: 'engrenagens', file: 'moldura-2', name: 'Relógio de Bolso', draw: (s) => {
    s.ring(brass(s), { line: '#7a4f10' });
    for (let k = 0; k < 15; k += 1) s.add(at(200 + k * 9, RO + 8, `<ellipse rx="${k % 2 ? 8 : 17}" ry="21" fill="${k % 2 ? '#c9952e' : '#ffe7a0'}" stroke="${OUT}" stroke-width="8"/>`, { rot: 200 + k * 9 + 180 }));
    for (let k = 0; k < 10; k += 1) s.add(at(k * 30 + 30, M, KC(0, 0, 8, s.tone('#fff3c4'), 8)));
    let w = KR(-18, -146, 36, 34, s.tone('#d9a441'), 6, 18) + `<circle cy="-158" r="24" fill="none" stroke="${OUT}" stroke-width="28"/><circle cy="-158" r="24" fill="none" stroke="#ffe7a0" stroke-width="11"/>` + KC(0, 0, 118, brass(s), 22) + `<circle r="104" fill="none" stroke="#7a4f10" stroke-width="4" opacity="0.5"/>` + KC(0, 0, 92, s.tone('#fffaf0', { l: 0, d: 0.1 }), 10);
    for (let k = 0; k < 12; k += 1) w += `<g transform="rotate(${k * 30})">${R(-3.5, -84, 7, k % 3 ? 12 : 22, OUT, 2)}</g>`;
    w += L('M0 0 L0 -60', OUT, 10) + L('M0 0 L38 20', OUT, 10) + L('M0 0 L-18 40', '#ef3340', 5) + KC(0, 0, 11, s.tone('#d9a441'), 6) + P('M-78 -40 A88 88 0 0 1 -12 -87 L-10 -72 A72 72 0 0 0 -64 -32Z', '#fff', 'opacity="0.8"');
    s.add(xy(600, 178, w, 16), xy(150, 630, gear(s, 56, 8, '#c9703a')), xy(104, 524, gear(s, 28, 7, '#b9bcc8')), xy(660, 650, sparkle(26, '#fff')), xy(236, 716, gear(s, 22, 6, '#d9a441')));
  } },

  { col: 'catedral', file: 'moldura-1', name: 'Arco de Vitral', anim: true, draw: (s, t) => {
    const jewel = ['#e63946', '#f4a261', '#ffd166', '#2a9d8f', '#3a86ff', '#8338ec', '#ff4fa0', '#06d6a0'];
    // Arco de pedra por trás, com a ponta pra cima.
    s.fora(K('M40 760 V330 Q40 110 384 6 Q728 110 728 330 V760Z', s.soft('#2a2466', 0.3, 0.3), 24), ink('M70 740 V332 Q70 136 384 40 Q698 136 698 332 V740', 6, 0.5));
    for (const [x, y] of [[96, 700], [672, 700], [96, 120], [672, 120]]) s.fora(xy(x, y, KP([[0, -40], [30, 0], [0, 40], [-30, 0]], s.tone(jewel[(x + y) % 8]), 14) + poly([[0, -40], [-30, 0], [0, 0]], '#fff', 'opacity="0.35"')));
    // O anel é o vitral: gomos coloridos com chumbo entre eles.
    for (let k = 0; k < 16; k += 1) s.add(`<path d="${arc(M, k * 22.5 - 90, k * 22.5 - 67)}" fill="none" stroke="${jewel[(k * 3) % jewel.length]}" stroke-width="${RO - RI}"/>`);
    const band = s.clip(`<path d="${circ(RO)} ${circ(RI)}" clip-rule="evenodd"/>`); const sa = t * 360;
    s.add(G(L(arc(M, sa, sa + 34), '#fff', RO - RI, 'opacity="0.5"') + L(arc(M, sa + 180, sa + 200), '#fff', RO - RI, 'opacity="0.35"'), band));
    for (let k = 0; k < 16; k += 1) { const p1 = pol(RI, k * 22.5 - 90); const p2 = pol(RO, k * 22.5 - 90); s.add(L(`M${f(p1[0])} ${f(p1[1])} L${f(p2[0])} ${f(p2[1])}`, OUT, 9)); }
    s.add(L(circ(M), OUT, 7), L(arc(RI + 20, 198, 258), '#fff', 12, 'opacity="0.6"'), L(arc(RO - 12, 10, 160), '#000', 20, 'opacity="0.2"'));
    s.ring('none', { plain: true });
    s.add(xy(384, 44, KP([[0, -38], [30, 0], [0, 38], [-30, 0]], s.tone('#ffd166'), 18) + poly([[0, -38], [-30, 0], [0, 0]], '#fff', 'opacity="0.5"')), KR(30, 726, 708, 36, s.tone('#3a3690'), 10, 22), R(40, 730, 688, 8, '#fff', 4, 'opacity="0.25"'));
  } },
  { col: 'catedral', file: 'moldura-2', name: 'Rosas Negras', draw: (s) => {
    for (let k = 0; k < 14; k += 1) { const a = k * 25.7 + 12; s.fora(at(a, RO - 6, `<g transform="rotate(-90)">${leaf(82, '#2f6b4a', 16)}</g>`, { rot: a + (k % 2 ? 40 : 140) })); }
    s.ring(s.soft('#356b4c', 0.3, 0.55));
    for (let k = 0; k < 18; k += 1) s.add(at(k * 20 + 6, RO + 4, KP([[-11, 6], [0, -26], [11, 6]], s.tone('#2a5a3c'), 12)));
    const rose = (r) => KC(0, 0, r, s.lin([[0, '#5a3d7a'], [1, '#1f1430']]), 22) + [[0, 1], [0.8, 0.74], [1.9, 0.5], [3.2, 0.28]].map(([a0, k]) => `<path d="M${f(Math.cos(a0) * r * k)} ${f(Math.sin(a0) * r * k)} A${f(r * k)} ${f(r * k)} 0 1 1 ${f(Math.cos(a0 + 4.6) * r * k)} ${f(Math.sin(a0 + 4.6) * r * k)}" fill="none" stroke="#b46bff" stroke-width="${f(Math.max(4, r * 0.09))}" stroke-linecap="round"/>`).join('') + C(0, 0, r * 0.12, '#d6b4ff') + E(-r * 0.42, -r * 0.52, r * 0.24, r * 0.1, '#e6ccff', 'opacity="0.6" transform="rotate(-35)"');
    [[-135, 78], [-42, 62], [38, 82], [126, 64], [182, 50], [-88, 46]].forEach(([a, r]) => s.add(at(a, RO + 12, rose(r), { rot: 0 })));
    s.add(xy(664, 664, sparkle(20, '#d6b4ff')), xy(96, 96, sparkle(18, '#d6b4ff')), xy(384, 738, KC(0, 0, 9, '#b46bff', 10)));
  } },

  { col: 'doceria', file: 'moldura-1', name: 'Bengala Doce', anim: true, draw: (s, t) => {
    s.add(`<path d="${circ(RO)} ${circ(RI)}" fill="#ffffff" fill-rule="evenodd"/>`);
    for (let k = 0; k < 20; k += 1) { const a = k * 18 + t * 18; s.add(poly([pol(RI, a), pol(RO, a + 10), pol(RO, a + 19), pol(RI, a + 9)], '#ef3340')); }
    s.ring('none', { plain: true });
    s.add(L(circ(RI + 7), '#000', 14, 'opacity="0.16"'), L(arc(RO - 14, 8, 168), '#000', 26, 'opacity="0.14"'), L(arc(RI + 32, 198, 258), '#fff', 16, 'opacity="0.75"'), L(arc(RI + 32, 270, 283), '#fff', 16, 'opacity="0.75"'));
    s.add(xy(604, 618, bow(s, 250, '#ef3340', 22), -12));
    const mint = KC(0, 0, 62, s.tone('#ffffff', { l: 0, d: 0.1 }), 20) + [0, 1, 2, 3, 4, 5].map((k) => `<g transform="rotate(${k * 60})">${P('M0 0 Q28 -30 8 -60 Q-16 -40 0 0Z', '#ef3340')}</g>`).join('') + E(-22, -30, 14, 6, '#fff', 'opacity="0.8" transform="rotate(-30 -22 -30)"');
    s.add(xy(150, 150, K('M-100 -22 L-64 0 L-100 22Z M100 -22 L64 0 L100 22Z', s.tone('#ff8fa3'), 18) + mint, 16), xy(124, 640, heart(s, 34, '#ff8fa3', 16), -10), xy(656, 146, sparkle(26, '#fff')), xy(384, 30, sparkle(18, '#fff')), xy(220, 716, KC(0, 0, 12, s.tone('#7be495'), 10)));
  } },
  { col: 'doceria', file: 'moldura-2', name: 'Rosquinha', draw: (s) => {
    s.ring(s.soft('#f0c282', 0.3, 0.35), { r2: RO + 44, gloss: 0 });
    let d = ''; const n = 72; for (let k = 0; k <= n; k += 1) { const a = (k / n) * TAU; const r = RO + 24 + Math.sin(a * 9) * 10 + Math.sin(a * 4 + 1) * 6; d += `${k ? 'L' : 'M'}${f(CX + Math.cos(a) * r)} ${f(CY + Math.sin(a) * r)} `; }
    s.add(K(`${d}Z ${circ(RI + 14)}`, s.soft('#ff7ab8', 0.4, 0.34), 20, 'fill-rule="evenodd"'));
    s.add(L(arc(RO, 200, 262), '#fff', 16, 'opacity="0.7"'), L(arc(RO, 274, 286), '#fff', 16, 'opacity="0.7"'), L(arc(RO + 10, 20, 150), '#000', 20, 'opacity="0.1"'));
    const cols = ['#ffffff', '#ffe45e', '#7bdff2', '#b28cff', '#7be495'];
    for (let k = 0; k < 40; k += 1) { const a = k * 9 + (k % 3) * 3; const r = RI + 30 + ((k * 17) % 60); s.add(at(a, r, KR(-13, -5.5, 26, 11, cols[k % 5], 5.5, 8), { rot: k * 47 })); }
    s.add(xy(84, 84, sparkle(22, '#fff')), xy(684, 684, sparkle(20, '#fff')), xy(690, 80, heart(s, 20, '#ff7ab8', 12)));
  } },
];
