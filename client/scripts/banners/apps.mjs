// Banners dos apps do Project Club (public/apps/<app>/banner.jpg, 960×600): ícone de
// verdade do app, nome, frase e um desenho do que o app faz, na cor dele.
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Scene, f, C, E, R, P, L, G, T, poly } from './kit.mjs';

const pub = join(dirname(fileURLToPath(import.meta.url)), '../../public');
const AW = 960; const AH = 600;
const mix = (a, b, t) => { const p = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)); const [x, y] = [p(a), p(b)]; return `#${x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join('')}`; };
const lt = (c, t = 0.5) => mix(c, '#ffffff', t); const dk = (c, t = 0.5) => mix(c, '#000000', t);
// Cubo em perspectiva isométrica.
const iso = (x, y, sz, top, left, right) => poly([[x, y - sz], [x + sz * 0.87, y - sz * 0.5], [x, y], [x - sz * 0.87, y - sz * 0.5]], top) + poly([[x - sz * 0.87, y - sz * 0.5], [x, y], [x, y + sz], [x - sz * 0.87, y + sz * 0.5]], left) + poly([[x + sz * 0.87, y - sz * 0.5], [x, y], [x, y + sz], [x + sz * 0.87, y + sz * 0.5]], right);

const arts = {
  canvasproject: (s, c) => {
    let o = '';
    [[c, 0, 30], ['#b28cff', 70, 26], ['#ffd23f', 140, 22]].forEach(([col, dy, w]) => { const d = `M470 ${180 + dy} C560 ${120 + dy} 640 ${260 + dy} 740 ${190 + dy} S880 ${150 + dy} 940 ${210 + dy}`; o += L(d, dk(col, 0.35), w + 10, 'opacity="0.5"') + L(d, col, w) + L(d, lt(col, 0.6), w * 0.18, `opacity="0.7" transform="translate(0 ${-w * 0.25})"`); });
    for (const [x, y, r, col] of [[520, 420, 16, c], [600, 470, 10, '#ffd23f'], [880, 430, 14, '#b28cff'], [820, 500, 8, c]]) o += C(x, y, r, col) + C(x - r * 0.3, y - r * 0.3, r * 0.3, '#fff', 'opacity="0.6"');
    return o + T(700, 440, -38, R(-10, -150, 20, 150, s.lin([[0, '#c98a4a'], [1, '#7a4a22']], [0, 0, 1, 0]), 8) + R(-13, -8, 26, 40, s.lin([[0, '#8a8f9a'], [0.5, '#e9edf5'], [1, '#8a8f9a']], [0, 0, 1, 0]), 3) + P('M-13 32 Q-16 74 0 104 Q16 74 13 32Z', c) + P('M-4 40 Q-6 70 0 96', 'none', `stroke="${lt(c, 0.6)}" stroke-width="3" stroke-linecap="round"`));
  },
  davinciproject: (s, c) => {
    let o = R(470, 150, 450, 300, '#12131a', 16) + R(470, 150, 450, 300, 'none', 16, `stroke="${c}" stroke-opacity="0.5" stroke-width="2"`);
    for (let k = 0; k < 11; k += 1) o += R(486 + k * 40, 162, 24, 14, '#2a2c38', 3);
    const tracks = [[[0, 150, c], [160, 110, lt(c, 0.3)], [290, 120, dk(c, 0.25)]], [[40, 200, '#b28cff'], [260, 150, '#8a6bff']], [[0, 90, '#5ad6ff'], [110, 220, '#2a9ad6'], [350, 60, '#5ad6ff']]];
    tracks.forEach((row, j) => row.forEach(([x, w, col]) => { o += R(490 + x, 200 + j * 74, w, 58, col, 8) + R(490 + x, 200 + j * 74, w, 14, '#fff', 8, 'opacity="0.22"'); if (j === 2) for (let k = 0; k < w - 14; k += 7) o += R(496 + x + k, 229 + j * 74 - Math.abs(Math.sin(k * 0.9 + x)) * 16, 3, Math.abs(Math.sin(k * 0.9 + x)) * 32 + 3, '#fff', 1.5, 'opacity="0.7"'); }));
    o += R(700, 150, 3, 300, '#fff') + poly([[690, 150], [713, 150], [701.5, 170]], '#fff');
    // Claquete.
    return o + T(560, 110, -10, R(-70, 0, 150, 76, '#1c1d26', 8) + R(-70, 0, 150, 76, 'none', 8, 'stroke="#fff" stroke-opacity="0.4" stroke-width="2"') + T(-70, 0, -16, R(0, -26, 150, 24, '#f2f2f2', 5) + [0, 1, 2, 3, 4].map((k) => poly([[8 + k * 30, -26], [22 + k * 30, -26], [12 + k * 30, -2], [-2 + k * 30, -2]], '#1c1d26')).join('')) + R(-56, 18, 60, 8, c, 4) + R(-56, 36, 110, 8, '#fff', 4, 'opacity="0.4"') + R(-56, 54, 84, 8, '#fff', 4, 'opacity="0.4"'));
  },
  forgeproject: (s, c) => {
    let gl = ''; for (let k = -10; k <= 10; k += 1) gl += `M${700 + k * 26} 360 L${700 + k * 110} 600 `; for (let k = 0; k < 8; k += 1) gl += `M430 ${f(364 + k * k * 4 + k * 6)} H960 `;
    let o = L(gl, c, 1.4, 'opacity="0.4"') + E(700, 430, 190, 28, c, `opacity="0.3" ${s.blur(14)}`);
    o += `<ellipse cx="700" cy="300" rx="230" ry="60" fill="none" stroke="${lt(c, 0.4)}" stroke-width="2" stroke-dasharray="6 10" opacity="0.7" transform="rotate(-14 700 300)"/>`;
    o += iso(700, 290, 130, lt(c, 0.35), dk(c, 0.2), dk(c, 0.5));
    const v = [[700, 160], [813, 225], [700, 290], [587, 225], [587, 355], [700, 420], [813, 355]];
    o += L('M700 160 L813 225 L700 290 L587 225Z M587 225 V355 L700 420 V290 M813 225 V355 L700 420 M587 290 L700 355 L813 290 M643.5 192.5 L756.5 257.5 V387.5 M756.5 192.5 L643.5 257.5 V387.5', '#fff', 1.6, 'opacity="0.55"');
    o += v.map(([x, y]) => C(x, y, 6, '#fff') + C(x, y, 11, c, 'opacity="0.35"')).join('');
    // Eixos.
    return o + L('M500 500 h70', '#ff5a5a', 5) + L('M500 500 v-70', '#7dff6b', 5) + L('M500 500 l-40 34', '#5aa8ff', 5) + C(500, 500, 7, '#fff') + T(880, 150, 20, iso(0, 0, 34, lt(c, 0.5), c, dk(c, 0.4))) + T(520, 180, -14, iso(0, 0, 22, lt(c, 0.5), c, dk(c, 0.4)));
  },
  gameproject: (s, c) => {
    let o = E(700, 470, 220, 26, c, `opacity="0.35" ${s.blur(14)}`);
    o += T(700, 310, -8, P('M-170 -70 Q-200 -70 -214 -30 L-250 100 Q-262 160 -206 160 Q-170 160 -140 110 L-110 70 H110 L140 110 Q170 160 206 160 Q262 160 250 100 L214 -30 Q200 -70 170 -70Z', s.lin([[0, lt(c, 0.25)], [1, dk(c, 0.45)]])) + P('M-170 -70 Q-200 -70 -214 -30 L-224 6 Q-100 -40 0 -40 Q100 -40 224 6 L214 -30 Q200 -70 170 -70Z', '#fff', 'opacity="0.16"') + R(-150, -10, 84, 26, '#12131a', 8) + R(-121, -39, 26, 84, '#12131a', 8) + [[130, -32, '#ffd23f'], [166, 0, '#ff5a6a'], [94, 0, '#5ad6ff'], [130, 32, '#7be495']].map(([x, y, col]) => C(x, y, 19, '#12131a') + C(x, y, 14, col) + C(x - 4, y - 4, 4, '#fff', 'opacity="0.6"')).join('') + C(-50, 78, 24, '#12131a') + C(-50, 74, 16, dk(c, 0.2)) + C(60, 78, 24, '#12131a') + C(60, 74, 16, dk(c, 0.2)) + R(-26, -8, 20, 8, '#fff', 4, 'opacity="0.5"') + R(8, -8, 20, 8, '#fff', 4, 'opacity="0.5"'));
    const px = (rows, x, y, q, col) => rows.map((r, j) => [...r].map((ch, i) => (ch === '#' ? R(x + i * q, y + j * q, q + 0.4, q + 0.4, col) : '')).join('')).join('');
    o += px(['.##.##.', '#######', '#######', '.#####.', '..###..', '...#...'], 500, 130, 8, '#ff5a6a') + px(['..#..', '.###.', '#####', '.###.', '..#..'], 860, 140, 9, '#ffd23f') + px(['#####', '#...#', '#...#', '#####'], 880, 470, 8, lt(c, 0.4));
    for (const [x, w] of [[470, 110], [820, 130]]) o += R(x, 520, w, 22, dk(c, 0.2), 4) + R(x, 520, w, 6, lt(c, 0.3), 3);
    return o;
  },
  hyproject: (s, c) => {
    let o = '';
    for (const [x, y, w] of [[520, 180, 150], [880, 250, 130], [600, 470, 110]]) o += E(x, y, w / 2, 16, '#fff', 'opacity="0.12"') + E(x + 20, y - 14, w / 3, 16, '#fff', 'opacity="0.12"');
    o += s.glow(700, 430, 220, c, 0.4);
    o += poly([[540, 330], [860, 330], [800, 400], [760, 470], [700, 540], [650, 460], [600, 410]], s.lin([[0, '#6b4a2e'], [1, '#2a1a10']])) + poly([[640, 400], [700, 540], [690, 420]], '#000', 'opacity="0.2"');
    for (const [x, y, h, col] of [[630, 440, 50, c], [730, 470, 66, lt(c, 0.4)], [680, 500, 40, c]]) o += s.glow(x, y + h / 2, 40, c, 0.7) + poly([[x - 10, y], [x + 10, y], [x, y + h]], col);
    o += E(700, 330, 164, 34, '#4caf50') + E(700, 322, 158, 28, '#7bd65a');
    o += R(740, 190, 56, 136, s.lin([[0, '#d9d2c2'], [1, '#8a8274']], [0, 0, 1, 0])) + [0, 1, 2].map((k) => R(736 + k * 24, 176, 16, 18, '#d9d2c2')).join('') + R(760, 230, 16, 26, '#3a2a1a', 8) + R(760, 286, 20, 40, '#3a2a1a', 10) + R(766, 120, 4, 60, '#3a2a1a') + P('M770 122 q26 4 44 -4 q-10 14 0 26 q-18 -6 -44 2Z', c);
    o += R(618, 262, 12, 64, '#5a3a1e') + C(624, 240, 44, '#2f8a3f') + C(600, 262, 30, '#3fa84f') + C(650, 258, 32, '#3fa84f') + C(616, 226, 20, '#5ac46a', 'opacity="0.8"');
    for (const [x, y, r] of [[520, 110, 4], [600, 80, 3], [870, 120, 4], [900, 400, 3], [480, 380, 3]]) o += C(x, y, r, '#fff') + s.glow(x, y, r * 5, '#fff', 0.5);
    return o;
  },
  photoproject: (s, c) => {
    const layer = (y, fill, extra = '') => poly([[700, y - 90], [900, y], [700, y + 90], [500, y]], fill, extra);
    let o = E(700, 500, 210, 22, c, `opacity="0.35" ${s.blur(14)}`);
    o += layer(410, dk(c, 0.5), 'opacity="0.9"') + layer(350, dk(c, 0.15), 'opacity="0.92"');
    const cp = s.clip('<polygon points="700,190 900,280 700,370 500,280"/>');
    o += layer(280, lt(c, 0.75)) + G(R(480, 170, 440, 220, s.lin([[0, '#ffd9a8'], [0.55, '#ff9ec4'], [1, c]])) + C(760, 250, 26, '#fff7d6') + poly([[520, 330], [640, 240], [730, 330]], dk(c, 0.3)) + poly([[640, 340], [760, 270], [880, 340]], dk(c, 0.5)), cp);
    o += `<polygon points="700,190 900,280 700,370 500,280" fill="none" stroke="#fff" stroke-width="3" stroke-linejoin="round"/>`;
    for (const [x, y] of [[500, 280], [900, 280], [700, 190], [700, 370]]) o += R(x - 7, y - 7, 14, 14, '#fff', 2) + R(x - 4, y - 4, 8, 8, c, 1);
    // Controles deslizantes.
    [[0.7, '#ff7a7a'], [0.4, '#7be495'], [0.85, '#5aa8ff']].forEach(([t, col], k) => { const y = 120 + k * 26; o += R(770, y, 150, 6, '#fff', 3, 'opacity="0.25"') + R(770, y, 150 * t, 6, col, 3) + C(770 + 150 * t, y + 3, 9, '#fff'); });
    return o + L('M470 150 v-40 h40 M560 470 h-50 v-40', '#fff', 4, 'opacity="0.7"');
  },
  projectmc: (s, c) => {
    const cube = (x, y, sz, col) => iso(x, y, sz, lt(col, 0.45), col, dk(col, 0.45)) + L(`M${x} ${y - sz} L${x + sz * 0.87} ${y - sz * 0.5} L${x} ${y} L${x - sz * 0.87} ${y - sz * 0.5}Z M${x} ${y} V${y + sz}`, '#fff', 1.4, 'opacity="0.25"');
    let o = E(700, 520, 230, 24, c, `opacity="0.3" ${s.blur(14)}`);
    o += cube(613, 400, 100, '#5a5f6e') + cube(787, 400, 100, dk(c, 0.3)) + cube(700, 350, 100, '#3a3e4a') + cube(700, 250, 100, c);
    // Botão de jogar.
    o += s.glow(700, 200, 120, c, 0.5) + C(700, 200, 44, '#0b0c11') + C(700, 200, 38, '#fff') + poly([[688, 180], [722, 200], [688, 220]], dk(c, 0.55));
    const px = (rows, x, y, q, col) => rows.map((r, j) => [...r].map((ch, i) => (ch === '#' ? R(x + i * q, y + j * q, q + 0.4, q + 0.4, col) : '')).join('')).join('');
    o += px(['..#..', '..#..', '#####', '..#..', '..#..'], 850, 110, 9, lt(c, 0.5)) + px(['.#.', '###', '.#.'], 520, 300, 8, '#fff');
    return o + cube(520, 190, 34, c) + cube(900, 440, 26, '#5a5f6e') + cube(500, 440, 24, lt(c, 0.2));
  },
  texelproject: (s, c) => {
    const cx = 690; const cy = 290; const r = 150; const cp = s.clip(`<circle cx="${cx}" cy="${cy}" r="${r}"/>`);
    let ch = ''; for (let j = -6; j < 6; j += 1) for (let i = -6; i < 6; i += 1) { const sx = (v) => cx + Math.sin((v / 6) * 1.45) * r; if ((i + j) % 2 === 0) ch += poly([[sx(i), cy + Math.sin((j / 6) * 1.45) * r], [sx(i + 1), cy + Math.sin((j / 6) * 1.45) * r], [sx(i + 1), cy + Math.sin(((j + 1) / 6) * 1.45) * r], [sx(i), cy + Math.sin(((j + 1) / 6) * 1.45) * r]], '#3a3c48'); }
    let o = E(cx, cy + r + 16, r * 0.95, 18, c, `opacity="0.4" ${s.blur(12)}`) + C(cx, cy, r, '#d9dbe4') + G(ch + P(`M${cx - 30} ${cy - r} C${cx + 60} ${cy - 60} ${cx - 80} ${cy + 20} ${cx + 10} ${cy + 60} S${cx - 20} ${cy + r} ${cx + 30} ${cy + r + 10} H${cx + r + 10} V${cy - r}Z`, s.lin([[0, lt(c, 0.5)], [0.5, c], [1, dk(c, 0.5)]])) + P(`M${cx - 30} ${cy - r} C${cx + 60} ${cy - 60} ${cx - 80} ${cy + 20} ${cx + 10} ${cy + 60} S${cx - 20} ${cy + r} ${cx + 30} ${cy + r + 10}`, 'none', `stroke="${lt(c, 0.7)}" stroke-width="5"`), cp);
    o += C(cx, cy, r, s.rad([[0, '#fff', 0.5], [0.4, '#fff', 0], [0.8, '#000', 0.25], [1, '#000', 0.6]], [0.32, 0.28, 0.85])) + `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="#fff" stroke-opacity="0.5" stroke-width="2"/>`;
    [[lt(c, 0.2), 0], ['#8a8f9a', 1], ['#5ad6ff', 2], ['#7be495', 3]].forEach(([col, k]) => { const x = 540 + k * 100; o += C(x, 520, 30, col) + C(x, 520, 30, s.rad([[0, '#fff', 0.6], [0.45, '#fff', 0], [1, '#000', 0.5]], [0.32, 0.28, 0.85])); });
    return o + T(870, 190, 34, R(-9, -120, 18, 120, s.lin([[0, '#c98a4a'], [1, '#7a4a22']], [0, 0, 1, 0]), 8) + R(-12, -6, 24, 34, '#c9ced8', 3) + P('M-12 28 Q-14 64 0 90 Q14 64 12 28Z', c));
  },
  waveproject: (s, c) => {
    let o = L('M440 300 H960', '#fff', 1.5, 'opacity="0.2"');
    for (let k = 0; k < 44; k += 1) { const x = 460 + k * 11.2; const h = (Math.abs(Math.sin(k * 0.55)) * 0.6 + Math.abs(Math.sin(k * 0.17 + 1)) * 0.7 + 0.08) * 120; const col = k < 26 ? c : mix(c, '#12131a', 0.55); o += R(x, 300 - h, 7, h * 2, col, 3.5) + (k < 26 ? R(x, 300 - h, 7, h * 0.5, '#fff', 3.5, 'opacity="0.25"') : ''); }
    o += s.glow(750, 300, 260, c, 0.25) + R(748, 130, 3, 340, '#fff') + poly([[738, 130], [761, 130], [749.5, 150]], '#fff');
    for (const [amp, ph, col, w] of [[40, 0, lt(c, 0.5), 3], [26, 1.4, '#b28cff', 2.4]]) { let d = 'M440 500'; for (let x = 440; x <= 960; x += 10) d += ` L${x} ${f(500 + Math.sin((x - 440) / 44 + ph) * amp * Math.sin((x - 440) / 170))}`; o += L(d, col, w, 'opacity="0.8"'); }
    // Botões giratórios.
    [[520, 0.3], [600, 0.7]].forEach(([x, t]) => { const a = Math.PI * 0.75 + t * Math.PI * 1.5; o += C(x, 110, 30, '#1c1d26') + `<circle cx="${x}" cy="110" r="30" fill="none" stroke="${c}" stroke-width="4" stroke-dasharray="${f(t * 141)} 200" transform="rotate(135 ${x} 110)"/>` + L(`M${x} 110 L${f(x + Math.cos(a) * 20)} ${f(110 + Math.sin(a) * 20)}`, '#fff', 4); });
    return o + R(840, 90, 70, 40, '#1c1d26', 10) + C(862, 110, 8, '#ff5a6a') + R(880, 104, 20, 12, '#fff', 3, 'opacity="0.5"');
  },
  modmanager: (s, c) => {
    let o = E(700, 510, 220, 22, c, `opacity="0.3" ${s.blur(14)}`);
    // Engrenagem ao fundo.
    let g = ''; for (let k = 0; k < 10; k += 1) { const a = (k / 10) * 2 * Math.PI; [[a, 120], [a + 0.14, 146], [a + 0.34, 146], [a + 0.48, 120]].forEach(([t, r], i) => { g += `${k === 0 && i === 0 ? 'M' : 'L'}${f(Math.cos(t) * r)} ${f(Math.sin(t) * r)} `; }); }
    o += T(860, 160, 12, P(`${g}Z`, dk(c, 0.45), 'opacity="0.8"') + C(0, 0, 54, '#0b0c11'));
    const card = (x, y, rot, on, col, icon) => T(x, y, rot, R(-190 + 6, -44 + 10, 380, 88, '#000', 16, `opacity="0.4" ${s.blur(10)}`) + R(-190, -44, 380, 88, '#1c1d26', 16) + R(-190, -44, 380, 88, 'none', 16, `stroke="${on ? c : '#fff'}" stroke-opacity="${on ? 0.7 : 0.18}" stroke-width="2"`) + R(-172, -28, 56, 56, col, 12) + icon + R(-100, -22, 150, 12, '#fff', 6, 'opacity="0.85"') + R(-100, 6, 100, 10, '#fff', 5, 'opacity="0.35"') + R(96, -16, 68, 32, on ? c : '#3a3c48', 16) + C(on ? 148 : 112, 0, 12, '#fff'));
    o += card(700, 220, -4, true, '#7be495', iso(-144, 0, 16, '#fff', '#d9f5df', '#b0e0ba')) + card(716, 330, 2, true, '#b28cff', P('M-158 -12 h28 v28 h-28Z', '#fff') + C(-144, -14, 7, '#fff')) + card(690, 440, -2, false, '#5ad6ff', C(-144, 0, 14, '#fff'));
    return o + T(520, 120, -30, R(-8, 0, 16, 90, '#c9ced8', 6) + P('M-26 -30 a30 30 0 1 0 52 0 l-14 20 h-24Z', '#c9ced8'));
  },
  projectclub: (s, c) => {
    let o = E(700, 510, 230, 22, c, `opacity="0.3" ${s.blur(14)}`);
    const bub = (x, y, w, h, col, tailLeft, inner) => R(x + 6, y + 10, w, h, '#000', 26, `opacity="0.35" ${s.blur(10)}`) + R(x, y, w, h, col, 26) + (tailLeft ? poly([[x + 30, y + h - 4], [x + 14, y + h + 30], [x + 70, y + h - 4]], col) : poly([[x + w - 30, y + h - 4], [x + w - 14, y + h + 30], [x + w - 70, y + h - 4]], col)) + inner;
    o += bub(500, 130, 300, 130, s.lin([[0, lt(c, 0.25)], [1, dk(c, 0.2)]]), true, R(530, 164, 190, 14, '#fff', 7) + R(530, 192, 240, 14, '#fff', 7, 'opacity="0.7"') + R(530, 220, 130, 14, '#fff', 7, 'opacity="0.7"'));
    o += bub(640, 310, 280, 110, '#f4f6fb', false, R(670, 342, 160, 14, '#2a2c38', 7, 'opacity="0.8"') + R(670, 370, 210, 14, '#2a2c38', 7, 'opacity="0.45"'));
    // Quem está na chamada.
    [['#ff9a5a', 0], ['#7be495', 1], ['#b28cff', 2]].forEach(([col, k]) => { const x = 520 + k * 62; o += C(x, 480, 32, '#0b0c11') + C(x, 480, 27, col) + C(x, 472, 10, '#fff', 'opacity="0.9"') + P(`M${x - 17} 498 a17 14 0 0 1 34 0Z`, '#fff', 'opacity="0.9"') + C(x + 20, 500, 8, '#0b0c11') + C(x + 20, 500, 5.4, '#3ddc84'); });
    for (let k = 0; k < 9; k += 1) { const h = [14, 30, 46, 24, 56, 34, 48, 20, 12][k]; o += R(730 + k * 16, 480 - h / 2, 8, h, c, 4); }
    return o + C(870, 150, 34, c) + R(860, 128, 20, 34, '#fff', 10) + `<path d="M852 148 a18 18 0 0 0 36 0 M870 166 v10" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round"/>`;
  },
};

const APPS = [
  ['projectclub', 'Project Club', 'Comunidades, chat e chamadas num lugar só', '#4c9fff'],
  ['modmanager', 'Mod Manager', 'Mods e modpacks de todos os seus jogos', '#35d0a0'],
  ['projectmc', 'ProjectMC', 'Launcher de Minecraft do Project Club', '#8ee53f'],
  ['hyproject', 'HyProject', 'Launcher de Hytale do Project Club', '#ffcc33'],
  ['canvasproject', 'CanvasProject', 'Pintura digital e ilustração do Project Club', '#ff7ac6'],
  ['photoproject', 'PhotoProject', 'Editor de imagem do Project Club', '#b06bff'],
  ['davinciproject', 'CutProject', 'Editor de vídeo do Project Club', '#ff6b6b'],
  ['waveproject', 'WaveProject', 'Editor de áudio do Project Club', '#2ed3ea'],
  ['forgeproject', 'ForgeProject', 'Modelagem, animação e render 3D do Project Club', '#3ddc84'],
  ['texelproject', 'TexelProject', 'Pintura de texturas 3D do Project Club', '#ff9a3d'],
  ['gameproject', 'GameProject', 'Criação de jogos 2D e 3D do Project Club', '#7b8cff'],
];
// Quebra a frase em até duas linhas parecidas.
const wrap = (text) => { if (text.length <= 26) return [text]; let best = -1; for (let i = 0; i < text.length; i += 1) if (text[i] === ' ' && (best < 0 || Math.abs(i - text.length / 2) < Math.abs(best - text.length / 2))) best = i; return [text.slice(0, best), text.slice(best + 1)]; };
const SHIFT = { gameproject: 'translate(100 40) scale(0.86)', photoproject: 'translate(44 0)', canvasproject: 'translate(40 0)', waveproject: 'translate(56 0)', modmanager: 'translate(36 0)' };

function banner([id, name, tagline, c], i) {
  const s = new Scene(7000 + i * 11);
  s.add(R(0, 0, AW, AH, '#0b0c11'), R(0, 0, AW, AH, s.rad([[0, c, 0.5], [0.55, c, 0.12], [1, c, 0]], [0.76, 0.5, 0.62])), R(0, 0, AW, AH, s.rad([[0, c, 0.16], [1, c, 0]], [0.05, 0, 0.6])));
  let dots = ''; for (let x = 24; x < AW; x += 32) for (let y = 24; y < AH; y += 32) dots += C(x, y, 1.5, '#fff', `opacity="${f(0.04 + (x / AW) * 0.1)}"`);
  s.add(dots, poly([[560, 0], [760, 0], [520, AH], [320, AH]], '#fff', 'opacity="0.025"'));
  s.add(G(G(arts[id](s, c), `transform="${SHIFT[id] || 'translate(30 0)'}"`), s.clip(`<rect x="440" y="0" width="520" height="${AH}"/>`)));
  s.add(R(0, 0, 640, AH, s.lin([[0, '#0b0c11', 0.95], [0.72, '#0b0c11', 0.72], [1, '#0b0c11', 0]], [0, 0, 1, 0])));
  // Ícone de verdade do app.
  const icon = `data:image/png;base64,${readFileSync(join(pub, `apps/${id}/icon.png`)).toString('base64')}`;
  s.add(R(70, 118, 108, 108, '#000', 26, `opacity="0.5" ${s.blur(12)}`), `<image href="${icon}" x="64" y="104" width="108" height="108" ${s.clip('<rect x="64" y="104" width="108" height="108" rx="26"/>')} preserveAspectRatio="xMidYMid slice"/>`, R(64, 104, 108, 108, 'none', 26, `stroke="${c}" stroke-opacity="0.6" stroke-width="2"`));
  s.add(`<text x="62" y="296" font-family="'PC Display','PC Sans',sans-serif" font-weight="800" font-size="52" letter-spacing="-0.5" fill="#fff">${name}</text>`);
  wrap(tagline).forEach((line, k) => s.add(`<text x="64" y="${340 + k * 30}" font-family="'PC Sans',sans-serif" font-weight="500" font-size="23" fill="${lt(c, 0.45)}">${line}</text>`));
  const cy = 340 + wrap(tagline).length * 30 + 22;
  s.add(R(64, cy, 228, 38, 'none', 19, 'stroke="#fff" stroke-opacity="0.45" stroke-width="1.5"'), C(84, cy + 19, 4, c), `<text x="98" y="${cy + 24}" font-family="'PC Sans',sans-serif" font-weight="700" font-size="13" letter-spacing="1.6" fill="#fff" fill-opacity="0.9">PROJECT CLUB · APPS</text>`);
  s.add(R(0, 0, AW, AH, s.rad([[0.55, '#000', 0], [1, '#000', 0.4]], [0.5, 0.5, 0.8])));
  return s.svg().replace(/viewBox="0 0 1800 600" width="1800" height="600"/, `viewBox="0 0 ${AW} ${AH}" width="${AW}" height="${AH}"`);
}

export default APPS.map((a, i) => ({ slug: a[0], group: 'Apps — banner de cada app', label: a[1], out: `apps/${a[0]}/banner.jpg`, w: AW, h: AH, svg: () => banner(a, i) }));
