// Cenas da Loja, parte C: Volta às Aulas, Engrenagens, Catedral, Doceria,
// Noite Feliz, Cromado.
import { W, H, f, C, E, R, P, L, G, T, poly } from './kit.mjs';
import { cloud } from './loja-a.mjs';

export default {
  'volta-as-aulas': (s) => {
    s.bg([[0, '#f2e3c4'], [1, '#e2cda6']]);
    // Lousa.
    const bx = 110; const by = 36; const bw = 1580; const bh = 396;
    s.add(R(bx - 18, by - 18, bw + 36, bh + 36, '#5a3a1e', 8, `opacity="0.4" ${s.blur(12)}`), R(bx - 18, by - 18, bw + 36, bh + 36, s.lin([[0, '#b97f48'], [1, '#8a5a2e']]), 8), R(bx, by, bw, bh, s.lin([[0, '#23624b'], [1, '#174536']], [0, 0, 1, 1]), 3));
    for (let k = 0; k < 16; k += 1) s.add(E(s.r.b(bx + 60, bx + bw - 60), s.r.b(by + 30, by + bh - 30), s.r.b(90, 240), s.r.b(18, 50), '#fff', `opacity="${f(s.r.b(0.03, 0.08))}" ${s.blur(16)}`));
    const ch = (d, c = '#f4f4ec', w = 3.4) => L(d, c, w, 'opacity="0.86"');
    const star5 = (x, y, r) => { let d = ''; for (let k = 0; k < 5; k += 1) { const a = -Math.PI / 2 + k * (4 * Math.PI / 5); d += `${k ? 'L' : 'M'}${f(x + Math.cos(a) * r)} ${f(y + Math.sin(a) * r)} `; } return `${d}Z`; };
    // Rabiscos de giz: esquerda.
    s.add(ch('M190 300 L190 140 L360 300Z'), ch('M190 276 h24 v24', '#ffe38a'), ch('M430 150 a60 60 0 1 0 0.1 0', '#9fd6ff'), ch('M430 210 L484 184', '#9fd6ff'), ch(star5(300, 110, 30), '#ffe38a'), ch('M170 370 q40 -40 80 0 t80 0 t80 0 t80 0', '#ffb3c9'));
    s.add(ch('M560 330 V170 M560 330 H760', '#f4f4ec'), ch('M570 320 Q640 300 660 240 T750 180', '#ffb3c9'), ch('M548 182 l12 -14 l12 14 M748 318 l14 12 l-14 12', '#f4f4ec', 2.6));
    // Rabiscos de giz: meio (bem leves) e direita.
    s.add(G(ch('M860 120 q40 -30 80 0 q-40 30 -80 0 M900 90 q30 30 0 60 q-30 -30 0 -60 M872 96 q28 24 56 48 M928 96 q-28 24 -56 48') + C(900, 120, 5, '#f4f4ec') + ch(star5(1010, 330, 20), '#ffe38a') + ch('M840 300 l70 -24 l-22 44 l-10 -18Z M888 302 l22 -26') + L('M760 380 q40 -30 70 -40', '#f4f4ec', 2.4, 'stroke-dasharray="3 9" opacity="0.7"'), 'opacity="0.55"'));
    s.add(ch('M1210 210 a62 62 0 1 0 0.1 0', '#ffd0a8'), ch('M1120 290 q90 -70 180 -30', '#9fd6ff', 3), ch('M1118 262 q94 -66 184 -22', '#9fd6ff', 2), ch('M1420 300 q0 -90 50 -90 q50 0 50 50 q0 30 -24 46 v34 h-52 v-34', '#ffe38a'), ch('M1448 356 h44 M1454 370 h32', '#ffe38a'), ch('M1470 180 v-22 M1420 200 l-16 -16 M1520 200 l16 -16', '#ffe38a', 2.6), ch(star5(1600, 130, 26), '#ffb3c9'), ch('M1340 110 l20 34 l-40 0Z', '#b8f2c2'), ch('M1560 300 q30 -40 60 0 q-30 40 -60 0 M1590 300 v60', '#b8f2c2'));
    // Lembretes colados.
    const note = (x, y, rot, c) => T(x, y, rot, R(-36, -36, 76, 76, '#000', 2, `opacity="0.25" ${s.blur(5)}`) + R(-38, -38, 76, 76, c, 2) + R(-26, -18, 44, 3, '#000', 1, 'opacity="0.3"') + R(-26, -6, 52, 3, '#000', 1, 'opacity="0.3"') + R(-26, 6, 34, 3, '#000', 1, 'opacity="0.3"') + R(-14, -44, 28, 12, '#fff', 1, 'opacity="0.6"'));
    s.add(note(1640, 84, 6, '#ffe45e'), note(1610, 370, -8, '#ff9ec4'), note(160, 80, -5, '#9be7ff'));
    // Calha do giz.
    s.add(R(bx - 18, by + bh + 14, bw + 36, 16, '#9a6636', 4), R(bx - 18, by + bh + 14, bw + 36, 5, '#c98f55', 3));
    for (const [x, c, w] of [[760, '#fff', 34], [806, '#ffe38a', 26], [846, '#ffb3c9', 30], [1000, '#9fd6ff', 22]]) s.add(R(x, by + bh + 6, w, 9, c, 3));
    s.add(R(880, by + bh - 4, 90, 20, '#3a3a44', 4), R(880, by + bh - 4, 90, 8, '#c9a26a', 4));
    // Mesa.
    s.add(R(0, 478, W, 122, s.lin([[0, '#c58a52'], [0.12, '#a86f3d'], [1, '#6b4222']])), R(0, 478, W, 5, '#e0a870'));
    for (let k = 0; k < 16; k += 1) s.add(R(s.r.b(0, W), s.r.b(490, 598), s.r.b(140, 520), 1.6, '#5a3518', 1, 'opacity="0.3"'));
    // Pilha de livros com maçã.
    let y = 500; const books = [[150, 300, 38, '#2f6fb0'], [170, 270, 34, '#e53935'], [160, 280, 30, '#f2b134'], [186, 240, 32, '#3f9a5a']];
    books.forEach(([x, w, h, c]) => { s.add(R(x + 6, y - h + 8, w, h, '#000', 4, `opacity="0.25" ${s.blur(6)}`), R(x, y - h, w, h, c, 4), R(x + w - 30, y - h + 5, 26, h - 10, '#fdf6e3', 2), R(x + 20, y - h + 8, 6, h - 16, '#fff', 0, 'opacity="0.35"'), R(x + 34, y - h + h / 2 - 3, w * 0.4, 6, '#fff', 3, 'opacity="0.4"')); y -= h; });
    s.add(s.glow(300, y - 30, 70, '#ff6b5a', 0.25), P(`M300 ${y - 4} c-44 0 -50 -62 -22 -70 c10 -3 16 2 22 4 c6 -2 12 -7 22 -4 c28 8 22 70 -22 70Z`, s.lin([[0, '#ff5a4a'], [1, '#c62828']])), L(`M300 ${y - 68} q2 -16 12 -22`, '#5a3518', 4), T(316, y - 86, -24, E(12, 0, 16, 7, '#4caf50')), E(284, y - 52, 7, 12, '#fff', 'opacity="0.3"'));
    // Pote de lápis e régua.
    const cup = 560;
    [['#e53935', -16, 150], ['#f2b134', -6, 176], ['#3f9a5a', 4, 160], ['#2f6fb0', 14, 184], ['#8a4dca', 22, 150]].forEach(([c, dx, h], i) => s.add(T(cup + dx, 430, (i - 2) * 5, R(-6, -h + 60, 12, h - 60, c, 2) + poly([[-6, -h + 60], [0, -h + 40], [6, -h + 60]], '#f2d9b0') + poly([[-2.4, -h + 48], [0, -h + 40], [2.4, -h + 48]], c))));
    s.add(P(`M${cup - 44} 420 h88 l-8 80 h-72Z`, s.lin([[0, '#4a8fd6'], [1, '#2a5fa8']], [0, 0, 1, 0])), R(cup - 44, 420, 88, 10, '#6fb0f2', 3), R(cup - 28, 446, 6, 44, '#fff', 3, 'opacity="0.3"'));
    s.add(T(760, 536, -4, R(-150, -14, 300, 28, '#f2d27a', 3) + [...Array(29)].map((_, k) => R(-144 + k * 10, -14, 1.6, k % 5 ? 9 : 16, '#7a5a1e')).join('')));
    // Globo e mochila à direita.
    const gx = 1320; const gy = 400;
    s.add(E(gx, 500, 64, 12, '#3a2412'), R(gx - 6, 462, 12, 40, '#5a3a1e'), `<path d="M${gx - 78} ${gy - 24} a82 82 0 0 0 100 100" fill="none" stroke="#c9a24a" stroke-width="7"/>`, C(gx, gy, 68, s.rad([[0, '#8fd0ff'], [0.7, '#3f8fd6'], [1, '#1f4f8a']], [0.35, 0.3, 0.8])));
    const gc = s.clip(`<circle cx="${gx}" cy="${gy}" r="68"/>`);
    s.add(G(P(`M${gx - 50} ${gy - 30} q20 -24 44 -14 q10 16 -6 30 q-4 22 -22 26 q-20 -10 -16 -42Z M${gx + 10} ${gy + 4} q26 -12 44 6 q4 26 -18 44 q-22 -8 -26 -50Z M${gx + 14} ${gy - 56} q22 -6 38 10 q-12 12 -30 8Z`, '#5ac46a') + E(gx - 22, gy - 26, 26, 16, '#fff', 'opacity="0.22"'), gc));
    const mx = 1580;
    s.add(E(mx, 520, 130, 16, '#000', `opacity="0.3" ${s.blur(8)}`), P(`M${mx - 110} 520 V330 a110 96 0 0 1 220 0 V520Z`, s.lin([[0, '#f0483e'], [1, '#b71c1c']])), `<path d="M${mx - 40} 250 a40 34 0 0 1 80 0" fill="none" stroke="#8a1414" stroke-width="12"/>`, R(mx - 78, 400, 156, 110, '#c62828', 16), R(mx - 78, 400, 156, 14, '#8a1414', 7), R(mx - 12, 396, 24, 22, '#f2d27a', 4), R(mx - 110, 350, 220, 8, '#8a1414'), E(mx - 60, 300, 20, 34, '#fff', 'opacity="0.14"'));
    // Aviõezinhos de papel.
    const plane = (x, y, rot, sc) => T(x, y, rot, poly([[0, 0], [70, -22], [26, 6]], '#fff') + poly([[26, 6], [70, -22], [34, 22]], '#d9dde6') + poly([[26, 6], [34, 22], [20, 14]], '#b9bfcc'), sc);
    s.add(plane(1000, 460, -14, 1), L('M930 500 q30 -6 60 -22', '#fff', 2, 'stroke-dasharray="4 8" opacity="0.6"'));
    s.finish({ vig: 0.32, grain: 0.08 });
  },

  engrenagens: (s) => {
    s.add(R(0, 0, W, H, s.rad([[0, '#4a3418'], [0.6, '#24170a'], [1, '#0d0804']], [0.5, 0.5, 0.75])));
    s.add(s.glow(1500, 620, 520, '#ff8a2a', 0.45), s.glow(250, -40, 420, '#ffd98a', 0.22));
    // Chapas com rebites.
    for (let x = 0; x < W; x += 300) s.add(R(x, 0, 2, H, '#000', 0, 'opacity="0.35"'), R(x + 2, 0, 1.5, H, '#ffd98a', 0, 'opacity="0.06"'));
    for (let x = 30; x < W; x += 60) for (const y of [26, H - 26]) s.add(C(x, y, 5, '#7a5a22'), C(x - 1.4, y - 1.4, 2, '#f2d58a', 'opacity="0.7"'));
    const brass = () => s.lin([[0, '#f6dc94'], [0.45, '#c9a24a'], [1, '#6b4a18']], [0, 0, 1, 1]);
    const copper = () => s.lin([[0, '#f2b07a'], [0.5, '#b8693a'], [1, '#5a2a12']], [0, 0, 1, 1]);
    const steel = () => s.lin([[0, '#d9d2c2'], [0.5, '#8a8274'], [1, '#3a352c']], [0, 0, 1, 1]);
    const gear = (x, y, r, teeth, fill, rot = 0, ghost = false) => {
      const ro = r; const ri = r * 0.86; let d = '';
      for (let k = 0; k < teeth; k += 1) { const a0 = (k / teeth) * 2 * Math.PI; const st = (2 * Math.PI) / teeth; [[a0, ri], [a0 + st * 0.18, ro], [a0 + st * 0.42, ro], [a0 + st * 0.6, ri]].forEach(([a, rr], i) => { d += `${k === 0 && i === 0 ? 'M' : 'L'}${f(Math.cos(a) * rr)} ${f(Math.sin(a) * rr)} `; }); }
      d += 'Z';
      if (ghost) return T(x, y, rot, `<path d="${d}" fill="none" stroke="#c9a24a" stroke-width="2" opacity="0.14"/><circle r="${f(r * 0.6)}" fill="none" stroke="#c9a24a" stroke-width="2" opacity="0.1"/>`);
      let o = `<path d="${d}" fill="#000" opacity="0.45" transform="translate(8 10)" ${s.blur(8)}/>` + P(d, fill) + `<circle r="${f(ri * 0.92)}" fill="none" stroke="#000" stroke-opacity="0.28" stroke-width="3"/>` + `<circle r="${f(ri * 0.9)}" fill="none" stroke="#fff" stroke-opacity="0.18" stroke-width="1.5"/>`;
      const n = r > 120 ? 6 : r > 70 ? 5 : 4;
      if (r > 44) for (let k = 0; k < n; k += 1) { const a = (k / n) * 2 * Math.PI; const a2 = a + (2 * Math.PI / n) * 0.72; const r1 = ri * 0.38; const r2 = ri * 0.78; o += P(`M${f(Math.cos(a) * r1)} ${f(Math.sin(a) * r1)} L${f(Math.cos(a) * r2)} ${f(Math.sin(a) * r2)} A${f(r2)} ${f(r2)} 0 0 1 ${f(Math.cos(a2) * r2)} ${f(Math.sin(a2) * r2)} L${f(Math.cos(a2) * r1)} ${f(Math.sin(a2) * r1)} A${f(r1)} ${f(r1)} 0 0 0 ${f(Math.cos(a) * r1)} ${f(Math.sin(a) * r1)}Z`, '#140c05', 'opacity="0.92"'); }
      o += C(0, 0, ri * 0.26, fill) + `<circle r="${f(ri * 0.26)}" fill="none" stroke="#000" stroke-opacity="0.35" stroke-width="2.5"/>` + C(0, 0, ri * 0.1, '#140c05');
      for (let k = 0; k < 6; k += 1) { const a = (k / 6) * 2 * Math.PI + 0.3; o += C(Math.cos(a) * ri * 0.18, Math.sin(a) * ri * 0.18, Math.max(1.6, r * 0.018), '#3a2810'); }
      return T(x, y, rot, o);
    };
    // Engrenagens fantasma ao fundo (profundidade).
    s.add(gear(900, 300, 260, 28, '', 4, true), gear(620, 520, 150, 18, '', 9, true), gear(1150, 120, 130, 16, '', 2, true));
    // Canos no alto.
    const pipe = (x, y, w, h) => R(x, y, w, h, h > w ? s.lin([[0, '#5a2a12'], [0.35, '#f2b07a'], [1, '#5a2a12']], [0, 0, 1, 0]) : s.lin([[0, '#5a2a12'], [0.35, '#f2b07a'], [1, '#5a2a12']]));
    s.add(pipe(0, 54, W, 26), pipe(760, 54, 26, 120), pipe(1040, 54, 26, 80));
    for (const x of [300, 600, 748, 1028, 1300, 1600]) s.add(R(x, 46, 22, 42, s.lin([[0, '#3a352c'], [0.4, '#d9d2c2'], [1, '#3a352c']]), 3));
    s.add(R(750, 168, 46, 16, steel(), 3), R(1030, 128, 46, 16, steel(), 3));
    // Vapor.
    for (const [x, y] of [[773, 210], [1053, 170]]) for (let k = 0; k < 7; k += 1) s.add(C(x + s.r.b(-30, 30) + k * 6, y + k * 22, 18 + k * 7, '#fff', `opacity="${f(0.2 - k * 0.022)}" ${s.blur(12)}`));
    // Conjunto da esquerda.
    s.add(gear(130, 440, 190, 22, brass(), 6), gear(396, 262, 104, 14, copper(), 14), gear(540, 400, 62, 10, brass(), 3), gear(300, 96, 50, 9, steel(), 20), gear(470, 110, 34, 8, copper(), 0));
    // Conjunto da direita.
    s.add(gear(1680, 190, 200, 24, brass(), 2), gear(1400, 420, 122, 16, copper(), 9), gear(1236, 276, 66, 11, steel(), 15), gear(1500, 150, 44, 8, brass(), 5), gear(1640, 520, 80, 12, steel(), 0), gear(1230, 500, 46, 8, brass(), 12));
    // Manômetro e relógio.
    const gauge = (x, y, r, ang, red) => { let o = C(x + 5, y + 6, r + 10, '#000', `opacity="0.4" ${s.blur(6)}`) + C(x, y, r + 10, brass()) + C(x, y, r, '#f6edd6') + `<circle cx="${x}" cy="${y}" r="${r}" fill="none" stroke="#000" stroke-opacity="0.25" stroke-width="2"/>`; for (let k = 0; k <= 10; k += 1) { const a = Math.PI * 0.8 + (k / 10) * Math.PI * 1.4; o += L(`M${f(x + Math.cos(a) * r * 0.8)} ${f(y + Math.sin(a) * r * 0.8)} L${f(x + Math.cos(a) * r * 0.94)} ${f(y + Math.sin(a) * r * 0.94)}`, k >= red ? '#c0392b' : '#3a2810', k % 5 ? 2 : 3.4); } const a = Math.PI * 0.8 + ang * Math.PI * 1.4; return o + L(`M${x} ${y} L${f(x + Math.cos(a) * r * 0.74)} ${f(y + Math.sin(a) * r * 0.74)}`, '#c0392b', 3.4) + C(x, y, r * 0.1, '#3a2810') + E(x - r * 0.3, y - r * 0.4, r * 0.4, r * 0.2, '#fff', 'opacity="0.35"'); };
    s.add(gauge(660, 250, 46, 0.72, 8), gauge(1100, 380, 38, 0.35, 8));
    s.add(pipe(650, 80, 20, 120), pipe(1090, 134, 20, 200));
    // Correntes.
    for (const x of [860, 980]) { const len = x === 860 ? 250 : 190; for (let y2 = 80; y2 < 80 + len; y2 += 18) s.add(`<ellipse cx="${x}" cy="${y2 + 9}" rx="${(y2 / 18) % 2 < 1 ? 5 : 2.2}" ry="10" fill="none" stroke="#8a8274" stroke-width="3" opacity="0.8"/>`); }
    s.add(s.dots(110, { rmin: 0.8, rmax: 2.4, color: ['#ffd98a', '#ffb347'], amin: 0.25, amax: 0.8, glow: 4 }));
    s.finish({ vig: 0.6 });
  },

  catedral: (s) => {
    s.bg([[0, '#0b0614'], [0.6, '#1a0f2e'], [1, '#0d0718']]);
    const jewel = ['#e63946', '#f4a261', '#ffd166', '#2a9d8f', '#3a86ff', '#8338ec', '#ff4fa0', '#06d6a0'];
    const stone = '#171024'; const stoneL = '#2a1d40';
    // Abóbada: nervuras.
    for (let k = 0; k < 7; k += 1) { const x = k * 300 - 0; s.add(`<path d="M${x} 300 Q${x + 150} -120 ${x + 300} 300" fill="none" stroke="${stoneL}" stroke-width="8" opacity="0.7"/>`, `<path d="M${x} 300 Q${x + 150} -40 ${x + 300} 300" fill="none" stroke="${stoneL}" stroke-width="4" opacity="0.4"/>`); }
    // Vitrais em lanceta.
    const lancet = (x, y, w, h, dim) => {
      const top = y - h; const d = `M${x - w / 2} ${y} V${top + w * 0.6} Q${x - w / 2} ${top + w * 0.1} ${x} ${top} Q${x + w / 2} ${top + w * 0.1} ${x + w / 2} ${top + w * 0.6} V${y}Z`;
      const cp = s.clip(`<path d="${d}"/>`); let panes = '';
      const st = w / 4; for (let j = 0; j * st < h + st; j += 1) for (let i = -1; i < 5; i += 1) { const px = x - w / 2 + i * st + (j % 2 ? st / 2 : 0); const py = top + j * st; panes += poly([[px, py + st / 2], [px + st / 2, py], [px + st, py + st / 2], [px + st / 2, py + st]], s.r.pick(jewel), `opacity="${f(s.r.b(0.55, 1))}"`); }
      return s.glow(x, y - h / 2, h * 0.7, '#9b4dca', 0.3 * dim) + G(R(x - w / 2, top, w, h, '#120a20') + panes + R(x - w / 2, top, w, h, s.lin([[0, '#fff', 0.25], [1, '#000', 0.35]])), `${cp} opacity="${dim}"`) + `<path d="${d}" fill="none" stroke="${stone}" stroke-width="9"/>` + `<path d="${d}" fill="none" stroke="${stoneL}" stroke-width="2"/>` + R(x - 2, top + w * 0.3, 4, h - w * 0.3, stone);
    };
    for (const [x, dim] of [[150, 1], [330, 0.95], [510, 0.8], [700, 0.55], [900, 0.4], [1620, 0.9], [1750, 1]]) s.add(lancet(x, 430, 96, 330, dim));
    // Rosácea.
    const rx = 1310; const ry = 236; const rr = 196;
    s.add(s.glow(rx, ry, rr * 2.3, '#b46bff', 0.5), C(rx, ry, rr + 16, stone), C(rx, ry, rr, '#0d0716'));
    const wedge = (r1, r2, a1, a2, c, op = 1) => P(`M${f(rx + Math.cos(a1) * r1)} ${f(ry + Math.sin(a1) * r1)} L${f(rx + Math.cos(a1) * r2)} ${f(ry + Math.sin(a1) * r2)} A${r2} ${r2} 0 0 1 ${f(rx + Math.cos(a2) * r2)} ${f(ry + Math.sin(a2) * r2)} L${f(rx + Math.cos(a2) * r1)} ${f(ry + Math.sin(a2) * r1)} A${r1} ${r1} 0 0 0 ${f(rx + Math.cos(a1) * r1)} ${f(ry + Math.sin(a1) * r1)}Z`, c, `opacity="${op}"`);
    const rings = [[30, 76, 12], [82, 130, 24], [136, 190, 24]];
    rings.forEach(([r1, r2, n], ri) => { for (let k = 0; k < n; k += 1) { const a1 = (k / n) * 2 * Math.PI; const a2 = ((k + 1) / n) * 2 * Math.PI; s.add(wedge(r1, r2, a1 + 0.012, a2 - 0.012, jewel[(k * (ri + 2) + ri * 3) % jewel.length], 0.95)); } });
    for (let k = 0; k < 12; k += 1) { const a = (k / 12) * 2 * Math.PI + Math.PI / 12; s.add(C(rx + Math.cos(a) * 106, ry + Math.sin(a) * 106, 13, '#0d0716'), C(rx + Math.cos(a) * 106, ry + Math.sin(a) * 106, 9, jewel[(k * 3) % jewel.length])); }
    s.add(C(rx, ry, 26, '#ffd166'), C(rx, ry, 12, '#fff3c4'), C(rx, ry, rr, s.rad([[0, '#fff', 0.35], [0.6, '#fff', 0.05], [1, '#000', 0.3]])));
    for (const r of [28, 79, 133, 193]) s.add(`<circle cx="${rx}" cy="${ry}" r="${r}" fill="none" stroke="${stone}" stroke-width="6"/>`);
    for (let k = 0; k < 12; k += 1) { const a = (k / 12) * 2 * Math.PI; s.add(L(`M${f(rx + Math.cos(a) * 28)} ${f(ry + Math.sin(a) * 28)} L${f(rx + Math.cos(a) * 193)} ${f(ry + Math.sin(a) * 193)}`, stone, 5)); }
    // Feixes de luz colorida descendo para a esquerda.
    let beams = ''; ['#ff4fa0', '#8338ec', '#3a86ff', '#ffd166', '#06d6a0'].forEach((c, i) => { const y0 = ry - 150 + i * 62; beams += poly([[rx - 90, y0], [rx - 80, y0 + 70], [380 + i * 70, H + 40], [200 + i * 70, H + 40]], s.lin([[0, c, 0.42], [1, c, 0]], [1, 0, 0, 1])); });
    s.add(G(beams, `${s.blur(14)} style="mix-blend-mode:screen"`));
    // Colunas.
    for (const x of [60, 240, 420, 605, 800, 1000, 1560, 1690]) s.add(R(x - 13, 60, 26, 440, s.lin([[0, '#0d0716'], [0.4, stoneL], [1, '#0d0716']], [0, 0, 1, 0])), R(x - 22, 196, 44, 14, stoneL, 3), R(x - 20, 478, 40, 22, stoneL, 3));
    // Piso de pedra com reflexos.
    s.add(R(0, 494, W, 106, s.lin([[0, '#1c1230'], [1, '#08040f']])));
    for (let k = -14; k <= 14; k += 1) s.add(L(`M${900 + k * 70} 494 L${900 + k * 190} ${H}`, '#000', 2, 'opacity="0.4"'));
    for (const y of [506, 524, 550, 586]) s.add(R(0, y, W, 2, '#000', 0, 'opacity="0.4"'));
    for (const [x, c] of [[520, '#ff4fa0'], [700, '#8338ec'], [860, '#3a86ff'], [1020, '#ffd166'], [1310, '#b46bff']]) s.add(E(x, 548, 150, 26, c, `opacity="0.3" ${s.blur(16)}`));
    // Castiçais.
    const candles = (x) => { let o = R(x - 3, 430, 6, 110, '#2a1d40') + E(x, 540, 34, 7, '#2a1d40') + R(x - 60, 428, 120, 5, '#2a1d40', 2); [-56, -28, 0, 28, 56].forEach((dx, i) => { const h = 36 + (2 - Math.abs(i - 2)) * 12; o += R(x + dx - 5, 428 - h, 10, h, '#f2e9d8', 2) + s.glow(x + dx, 418 - h, 40, '#ffb347', 0.8) + P(`M${x + dx} ${404 - h} q7 12 0 22 q-7 -10 0 -22Z`, '#ffd166') + P(`M${x + dx} ${412 - h} q3 6 0 12 q-3 -6 0 -12Z`, '#fff'); }); return o; };
    s.add(candles(1130), candles(1500), candles(280));
    // Rosas negras nos cantos de baixo.
    const rose = (x, y, r) => C(x, y, r, '#120818') + `<path d="M${x} ${y} m${-r * 0.6} 0 a${r * 0.6} ${r * 0.6} 0 1 1 ${r * 0.9} ${r * 0.4} a${r * 0.4} ${r * 0.4} 0 1 1 ${-r * 0.5} ${-r * 0.5} a${r * 0.2} ${r * 0.2} 0 1 1 ${r * 0.2} ${r * 0.2}" fill="none" stroke="#6a3a8f" stroke-width="2.4"/>` + T(x + r, y + r * 0.6, 30, E(r * 0.5, 0, r * 0.7, r * 0.3, '#1c3a2a'));
    for (const [x, y, r] of [[60, 566, 30], [118, 584, 22], [30, 600, 20], [1730, 570, 30], [1672, 590, 22], [1780, 596, 24]]) s.add(rose(x, y, r));
    s.add(s.dots(70, { y1: 40, y2: 480, rmin: 0.8, rmax: 2.2, color: ['#ffd9f5', '#d6c2ff'], amin: 0.2, amax: 0.6, glow: 4 }));
    s.finish({ vig: 0.62 });
  },

  doceria: (s) => {
    s.bg([[0, '#b5e3ff'], [0.4, '#ffd9ee'], [0.75, '#fff0d9'], [1, '#ffe4f2']]);
    s.add(s.glow(900, 200, 700, '#fff', 0.6));
    for (const [x, y, w, c] of [[300, 110, 360, '#ffc2e0'], [760, 70, 300, '#fff'], [1150, 130, 380, '#c9ecff'], [1560, 80, 320, '#ffd0ea'], [1000, 210, 240, '#fff']]) s.add(cloud(s, x, y, w, c, 'opacity="0.9"'), cloud(s, x + 14, y - 14, w * 0.7, '#fff', 'opacity="0.5"'));
    // Morros de cobertura.
    s.add(s.ridge(380, 30, 6, '#bff0e0'), s.ridge(410, 26, 7, '#a8e6d4'));
    s.add(s.ridge(450, 24, 6, '#ff9ed1'));
    // Cobertura escorrendo no morro rosa.
    let ic = `M0 430`; for (let x = 0; x < W; x += 90) ic += ` q22 ${f(s.r.b(30, 80))} 45 0 t45 0`;
    s.add(P(`${ic} V400 H0Z`, '#fff', 'opacity="0.85"'));
    s.add(s.ridge(510, 18, 8, '#ff7fbf'), s.ridge(560, 12, 9, '#ffb3d9'));
    // Confeitos nos morros.
    for (let k = 0; k < 150; k += 1) s.add(T(s.r.b(0, W), s.r.b(470, 600), s.r.b(0, 180), R(-6, -2, 12, 4, s.r.pick(['#fff', '#ffe45e', '#7bdff2', '#b28cff', '#ff4f6d', '#7be495']), 2)));
    // Pirulitos.
    const lolly = (x, y, r, c1, c2) => { let o = R(x - r * 0.07, y, r * 0.14, H - y + 40, '#fff', r * 0.07) + C(x, y, r, c1); let d = `M${x} ${y}`; for (let a = 0; a < Math.PI * 7; a += 0.25) { const rr = (a / (Math.PI * 7)) * r * 0.92; d += ` L${f(x + Math.cos(a) * rr)} ${f(y + Math.sin(a) * rr)}`; } return o + L(d, c2, r * 0.13) + C(x, y, r, s.rad([[0, '#fff', 0.5], [0.5, '#fff', 0], [1, '#000', 0.12]], [0.32, 0.28, 0.8])) + `<circle cx="${x}" cy="${y}" r="${r}" fill="none" stroke="#fff" stroke-opacity="0.6" stroke-width="3"/>`; };
    s.add(lolly(170, 250, 92, '#ff4fa0', '#fff'), lolly(350, 340, 60, '#7bdff2', '#fff'), lolly(1690, 230, 96, '#b28cff', '#fff'), lolly(760, 380, 34, '#ffe45e', '#ff8fab'), lolly(1010, 392, 28, '#7be495', '#fff'));
    // Bengalas doces.
    const cane = (x, y, h, flip) => { const d = `M${x} ${y} V${y - h} a${h * 0.2} ${h * 0.2} 0 0 ${flip ? 0 : 1} ${flip ? -h * 0.4 : h * 0.4} 0 v${h * 0.16}`; return L(d, '#fff', h * 0.13) + `<path d="${d}" fill="none" stroke="#ff3d6e" stroke-width="${f(h * 0.13)}" stroke-dasharray="${f(h * 0.09)} ${f(h * 0.11)}"/>` + L(d, '#fff', h * 0.03, 'opacity="0.5"'); };
    s.add(cane(560, 600, 230, false), cane(1180, 600, 200, true));
    // Rosquinha à esquerda.
    const dn = [470, 478]; const dr = 96;
    s.add(E(dn[0], dn[1] + dr + 6, dr * 0.9, 12, '#b8507f', `opacity="0.35" ${s.blur(8)}`), C(dn[0], dn[1], dr, s.lin([[0, '#f2c58a'], [1, '#d99a52']])), P(`M${dn[0] - dr * 0.92} ${dn[1] - 6} a${dr * 0.92} ${dr * 0.92} 0 1 1 ${dr * 1.84} 0 q-14 34 -34 10 q-16 34 -40 6 q-18 30 -40 4 q-16 26 -36 2 q-20 20 -34 -22Z`, '#ff6fb5'), C(dn[0], dn[1], dr * 0.3, '#ffd9ee'), `<circle cx="${dn[0]}" cy="${dn[1]}" r="${dr * 0.3}" fill="none" stroke="#c9843f" stroke-width="5"/>`, E(dn[0] - 34, dn[1] - 56, 30, 12, '#fff', 'opacity="0.4" transform="rotate(-30 436 422)"'));
    for (let k = 0; k < 22; k += 1) { const a = s.r.b(Math.PI, 2 * Math.PI); const rr = s.r.b(dr * 0.42, dr * 0.84); s.add(T(dn[0] + Math.cos(a) * rr, dn[1] + Math.sin(a) * rr, s.r.b(0, 180), R(-7, -2.4, 14, 4.8, s.r.pick(['#fff', '#ffe45e', '#7bdff2', '#b28cff']), 2.4))); }
    // Cupcake gigante à direita.
    const cx = 1400; const cb = 590;
    s.add(E(cx, cb, 150, 14, '#b8507f', `opacity="0.35" ${s.blur(8)}`), P(`M${cx - 120} ${cb - 150} H${cx + 120} L${cx + 92} ${cb} H${cx - 92}Z`, s.lin([[0, '#7bdff2'], [1, '#4aa8d6']])));
    for (let k = 0; k < 9; k += 1) s.add(poly([[cx - 120 + k * 27, cb - 150], [cx - 108 + k * 27, cb - 150], [cx - 86 + k * 20.5, cb], [cx - 92 + k * 20.5, cb]], '#fff', 'opacity="0.35"'));
    [[150, 150, 60, '#ff8fc7'], [118, 196, 54, '#ffa6d4'], [84, 240, 48, '#ff8fc7'], [48, 280, 40, '#ffb8dd']].forEach(([w, up, h, c]) => s.add(E(cx, cb - up, w, h, c), E(cx - w * 0.3, cb - up - h * 0.4, w * 0.4, h * 0.25, '#fff', 'opacity="0.3"')));
    s.add(C(cx, cb - 334, 30, s.rad([[0, '#ff8a9a'], [0.6, '#e11d48'], [1, '#9f1239']], [0.35, 0.3, 0.8])), L(`M${cx} ${cb - 362} q10 -40 44 -50`, '#5a8a3a', 4), C(cx - 10, cb - 344, 6, '#fff', 'opacity="0.7"'));
    for (let k = 0; k < 34; k += 1) s.add(T(cx + s.r.b(-130, 130), cb - s.r.b(130, 290), s.r.b(0, 180), R(-7, -2.4, 14, 4.8, s.r.pick(['#fff', '#ffe45e', '#7bdff2', '#b28cff', '#7be495']), 2.4)));
    // Balas de goma e bala embrulhada.
    for (const [x, c, sc] of [[700, '#ff4f6d', 1], [780, '#7be495', 0.8], [900, '#ffe45e', 1.1], [1010, '#b28cff', 0.9], [1100, '#7bdff2', 0.75], [240, '#ffe45e', 1]]) s.add(T(x, 596, 0, P('M-36 0 C-36 -56 36 -56 36 0Z', c) + E(-12, -30, 10, 6, '#fff', 'opacity="0.5"') + R(-36, -3, 72, 6, '#fff', 3, 'opacity="0.35"'), sc));
    s.add(T(1640, 540, -18, poly([[-70, -22], [-40, 0], [-70, 22]], '#ff4fa0') + poly([[70, -22], [40, 0], [70, 22]], '#ff4fa0') + E(0, 0, 44, 26, '#fff') + E(0, 0, 44, 26, 'none', 'stroke="#ff4fa0" stroke-width="5" stroke-dasharray="10 9"')));
    // Confete no ar.
    for (let k = 0; k < 90; k += 1) s.add(T(s.r.b(0, W), s.r.b(10, 420), s.r.b(0, 180), R(-5, -1.8, 10, 3.6, s.r.pick(['#ff4fa0', '#ffe45e', '#7bdff2', '#b28cff', '#fff']), 1.8)).replace('<g ', `<g opacity="${f(s.r.b(0.4, 0.9))}" `));
    s.finish({ vig: 0.22, grain: 0.06 });
  },

  'noite-feliz': (s) => {
    s.bg([[0, '#050d2a'], [0.55, '#122a63'], [1, '#3a5fa3']]);
    s.add(s.stars(260, { y2: 360, max: 1.6 }));
    s.add(s.glow(300, 130, 300, '#dfeaff', 0.45), C(300, 130, 62, s.rad([[0, '#fff'], [1, '#dfe9ff']])), C(280, 118, 10, '#c9d6f2', 'opacity="0.6"'), C(318, 150, 14, '#c9d6f2', 'opacity="0.5"'));
    // Serra nevada e pinheiral.
    s.add(s.peaks(390, 150, 9, '#5a7fc2', 'opacity="0.7"'), s.fog(300, 130, '#cfe0ff', 0.2));
    let pines = ''; for (let x = -10; x < W; x += s.r.b(22, 40)) pines += s.pine(x, 410, s.r.b(50, 96), '#0e2a55');
    s.add(pines, s.ridge(420, 16, 8, '#dfeaff'), s.ridge(470, 16, 7, s.lin([[0, '#f4f8ff'], [1, '#b9cdf2']])));
    // Casinhas.
    const house = (x, y, w, h, c) => { let o = R(x, y - h, w, h, c) + poly([[x - 12, y - h], [x + w / 2, y - h - w * 0.5], [x + w + 12, y - h]], '#5a2a22') + P(`M${x - 14} ${y - h + 2} L${x + w / 2} ${y - h - w * 0.5 - 4} L${x + w + 14} ${y - h + 2} q-10 10 -20 0 L${x + w / 2} ${y - h - w * 0.5 + 16} L${x + 6} ${y - h + 2} q-10 10 -20 0Z`, '#fff'); o += R(x + w * 0.68, y - h - w * 0.44, w * 0.14, w * 0.3, '#5a2a22') + R(x + w * 0.66, y - h - w * 0.48, w * 0.18, 6, '#fff', 3); for (let k = 0; k < 4; k += 1) o += C(x + w * 0.75 + k * 7, y - h - w * 0.56 - k * 18, 8 + k * 4, '#fff', `opacity="${f(0.22 - k * 0.04)}" ${s.blur(5)}`); o += s.glow(x + w * 0.28, y - h * 0.55, 40, '#ffb347', 0.75) + R(x + w * 0.16, y - h * 0.74, w * 0.24, h * 0.36, '#ffd27a', 2) + R(x + w * 0.27, y - h * 0.74, 2, h * 0.36, '#5a2a22') + R(x + w * 0.16, y - h * 0.57, w * 0.24, 2, '#5a2a22') + R(x + w * 0.58, y - h * 0.62, w * 0.22, h * 0.62, '#3a1a12', 3) + C(x + w * 0.76, y - h * 0.3, 2.4, '#ffd27a') + C(x + w * 0.69, y - h * 0.8, 9, '#2f7a3f') + C(x + w * 0.69, y - h * 0.8, 3, '#e53935'); return o; };
    s.add(house(520, 470, 110, 76, '#9a4a3a'), house(690, 482, 90, 64, '#7a5a4a'), house(860, 466, 120, 80, '#a85a3a'), house(1070, 480, 96, 66, '#8a4a44'));
    // Igrejinha ao longe.
    s.add(R(980, 372, 40, 46, '#22365f'), poly([[976, 372], [1000, 330], [1024, 372]], '#22365f'), R(999, 316, 2, 16, '#22365f'), R(994, 322, 12, 2, '#22365f'), R(994, 388, 10, 16, '#ffd27a', 5), s.glow(999, 396, 18, '#ffb347', 0.6));
    s.add(s.ridge(520, 14, 7, s.lin([[0, '#fff'], [1, '#c2d4f5']])));
    // Boneco de neve.
    const bx = 250; const by = 566;
    s.add(E(bx, by + 4, 80, 12, '#7f9bd1', `opacity="0.5" ${s.blur(6)}`), C(bx, by - 46, 54, s.rad([[0, '#fff'], [1, '#c9daf7']], [0.38, 0.32, 0.8])), C(bx, by - 122, 38, s.rad([[0, '#fff'], [1, '#c9daf7']], [0.38, 0.32, 0.8])), R(bx - 40, by - 104, 80, 14, '#e53935', 7), P(`M${bx + 16} ${by - 96} l12 46 l-20 2 l-6 -46Z`, '#c62828'), R(bx - 30, by - 168, 60, 10, '#1c1c2a', 3), R(bx - 20, by - 208, 40, 42, '#1c1c2a', 3), R(bx - 20, by - 180, 40, 8, '#e53935'), C(bx - 12, by - 130, 3.6, '#1c1c2a'), C(bx + 12, by - 130, 3.6, '#1c1c2a'), poly([[bx, by - 122], [bx + 30, by - 116], [bx, by - 112]], '#ff8a1f'), C(bx, by - 66, 4, '#1c1c2a'), C(bx, by - 44, 4, '#1c1c2a'), L(`M${bx - 48} ${by - 60} l-44 -30 m14 10 l-4 -16`, '#5a3a1e', 4), L(`M${bx + 48} ${by - 60} l44 -30 m-14 10 l4 -16`, '#5a3a1e', 4));
    s.add(s.pine(80, 590, 230, '#0b2a3f'), s.pine(420, 580, 150, '#0e3550'));
    // Árvore de Natal.
    const tx = 1430; const tb = 560;
    s.add(s.glow(tx, 330, 360, '#ffd98a', 0.35), R(tx - 16, tb - 40, 32, 50, '#5a3a1e'));
    const tiers = [[190, 0], [156, 84], [122, 164], [88, 238], [54, 304]];
    tiers.forEach(([w, up], i) => { const y0 = tb - 30 - up; s.add(poly([[tx - w, y0], [tx + w, y0], [tx, y0 - 130]], s.lin([[0, '#2f9a5a'], [1, '#12573a']])), P(`M${tx - w} ${y0} q${w * 0.25} -22 ${w * 0.5} -4 q${w * 0.25} -20 ${w * 0.5} 0 q${w * 0.25} -20 ${w * 0.5} 0 q${w * 0.25} -18 ${w * 0.5} 4 l-${w * 0.2} -26 h-${w * 1.6}Z`, '#fff', 'opacity="0.9"')); });
    const orn = ['#e53935', '#ffd166', '#3a86ff', '#ff4fa0', '#fff'];
    tiers.forEach(([w, up], i) => { const y0 = tb - 50 - up; s.add(`<path d="M${tx - w * 0.82} ${y0 - 14} Q${tx} ${y0 + 26} ${tx + w * 0.82} ${y0 - 14}" fill="none" stroke="#ffd166" stroke-width="3" opacity="0.9"/>`); for (let k = 0; k < Math.max(2, 6 - i); k += 1) { const t = (k + 0.5) / Math.max(2, 6 - i); const x = tx - w * 0.74 + t * w * 1.48; const y = y0 - 14 + Math.sin(t * Math.PI) * 30; const c = orn[(k + i) % orn.length]; s.add(s.glow(x, y, 22, c, 0.6), C(x, y, 8, c), C(x - 2.4, y - 2.4, 2.4, '#fff', 'opacity="0.8"')); } });
    const sy = tb - 30 - 304 - 140; let st = ''; for (let k = 0; k < 10; k += 1) { const a = -Math.PI / 2 + k * Math.PI / 5; const r = k % 2 ? 13 : 32; st += `${k ? 'L' : 'M'}${f(tx + Math.cos(a) * r)} ${f(sy + Math.sin(a) * r)} `; }
    s.add(s.glow(tx, sy, 110, '#ffe38a', 0.9), s.rays(tx, sy, 12, 120, '#fff3c4', 0.35, Math.PI * 2, 0), P(`${st}Z`, '#ffd23f'), C(tx, sy, 7, '#fff'));
    // Presentes.
    const gift = (x, y, w, h, c, r) => R(x, y - h, w, h, c, 4) + R(x + w / 2 - 6, y - h, 12, h, r) + R(x - 4, y - h - 10, w + 8, 14, c, 4) + R(x + w / 2 - 6, y - h - 10, 12, 14, r) + `<path d="M${x + w / 2} ${y - h - 10} q-22 -26 -30 -6 q8 10 30 6 q22 -26 30 -6 q-8 10 -30 6" fill="${r}"/>`;
    s.add(gift(1230, 590, 80, 60, '#e53935', '#ffd166'), gift(1320, 596, 60, 44, '#3a86ff', '#fff'), gift(1540, 592, 70, 56, '#2f9a5a', '#e53935'), gift(1620, 598, 56, 40, '#ffd166', '#e53935'), gift(1160, 598, 50, 36, '#ff4fa0', '#fff'));
    // Pisca-pisca no alto.
    let wire = 'M-10 16'; const bl = [];
    for (let k = 0; k < 9; k += 1) { const x0 = -10 + k * 204; wire += ' q102 70 204 0'; [0.2, 0.4, 0.6, 0.8].forEach((t) => bl.push([x0 + t * 204, 16 + 4 * t * (1 - t) * 35])); }
    s.add(L(wire, '#0a1430', 2.4), bl.map(([x, y], i) => { const c = ['#ff4d4d', '#ffd23f', '#4dd2ff', '#6bff8a', '#ff7ad9'][i % 5]; return s.glow(x, y + 10, 26, c, 0.8) + E(x, y + 10, 5, 8, c) + R(x - 3, y, 6, 5, '#0a1430', 1); }).join(''));
    // Neve caindo.
    s.add(s.dots(260, { rmin: 1, rmax: 3, color: '#fff', amin: 0.4 }), G(s.dots(50, { rmin: 4, rmax: 8, color: '#fff', amin: 0.25, amax: 0.6 }), s.blur(2.4)));
    s.finish({ vig: 0.5 });
  },

  cromado: (s) => {
    const hz = 410;
    s.bg([[0, '#0a0620'], [0.5, '#2a1466'], [0.68, '#7a4bd6'], [0.683, '#160a36'], [1, '#07031a']]);
    s.add(s.glow(900, hz, 700, '#c9a8ff', 0.45), s.glow(1450, 200, 420, '#ff8fd6', 0.25), s.stars(110, { y2: 300 }));
    // Grade do chão.
    let gl = ''; for (let k = -24; k <= 24; k += 1) gl += `M${900 + k * 12} ${hz} L${900 + k * 140} ${H} `; for (let k = 0; k < 12; k += 1) gl += `M0 ${f(hz + 4 + k * k * 1.5 + k * 3)} H${W} `;
    s.add(L(gl, '#b9a2ff', 1.4, 'opacity="0.55"'), R(0, hz - 1, W, 3, '#fff', 0, `opacity="0.7" ${s.blur(2)}`));
    // Fitas furta-cor atravessando o fundo.
    const bow = ['#ff3d6e', '#ff9a3d', '#ffe45e', '#5aff8a', '#3dd6ff', '#7a5cff', '#d65cff'];
    let rib = ''; bow.forEach((c, i) => { rib += `<path d="M-40 ${150 + i * 13} C400 ${40 + i * 13} 760 ${330 + i * 13} 1180 ${210 + i * 13} S1700 ${60 + i * 13} 1860 ${170 + i * 13}" fill="none" stroke="${c}" stroke-width="14" opacity="0.5"/>`; });
    s.add(G(rib, s.blur(7)));
    // Cristal lapidado à esquerda.
    const gx = 420; const gy = 300; const facet = (pts, c, a) => poly(pts.map(([x, y]) => [gx + x, gy + y]), c, `opacity="${a}"`);
    s.add(E(gx, gy + 150, 110, 12, '#b9a2ff', `opacity="0.45" ${s.blur(8)}`), s.glow(gx, gy, 230, '#d6c2ff', 0.45));
    s.add(facet([[-110, -40], [-60, -110], [60, -110], [110, -40], [0, 140]], '#1c1150', 1), facet([[-110, -40], [-60, -110], [-30, -40]], '#ff8fd6', 0.9), facet([[-60, -110], [0, -110], [-30, -40]], '#ffffff', 0.92), facet([[0, -110], [60, -110], [30, -40]], '#9fd6ff', 0.9), facet([[60, -110], [110, -40], [30, -40]], '#7a5cff', 0.95), facet([[-60, -110], [0, -110], [30, -40], [-30, -40]], '#e9dcff', 0.5));
    s.add(facet([[-110, -40], [-30, -40], [0, 140]], '#5aff8a', 0.55), facet([[-30, -40], [30, -40], [0, 140]], '#ffe45e', 0.6), facet([[30, -40], [110, -40], [0, 140]], '#3dd6ff', 0.7), facet([[-110, -40], [-30, -40], [0, 140]], '#fff', 0.12));
    s.add(`<polygon points="${[[-110, -40], [-60, -110], [60, -110], [110, -40], [0, 140]].map(([x, y]) => `${gx + x},${gy + y}`).join(' ')}" fill="none" stroke="#fff" stroke-width="3" stroke-linejoin="round"/>`, L(`M${gx - 110} ${gy - 40} H${gx + 110} M${gx - 30} ${gy - 40} L${gx} ${gy + 140} L${gx + 30} ${gy - 40} M${gx - 60} ${gy - 110} L${gx - 30} ${gy - 40} L${gx} ${gy - 110} L${gx + 30} ${gy - 40} L${gx + 60} ${gy - 110}`, '#fff', 1.6, 'opacity="0.7"'));
    // Esferas de cromo.
    const chrome = (x, y, r) => { const cp = s.clip(`<circle cx="${x}" cy="${y}" r="${r}"/>`); let o = E(x, y + r * 1.04, r * 0.95, r * 0.14, '#000', `opacity="0.5" ${s.blur(8)}`); o += C(x, y, r, s.lin([[0, '#ffffff'], [0.3, '#b9ccff'], [0.5, '#4a4fb0'], [0.52, '#0c0826'], [0.62, '#3a1f7a'], [0.85, '#d68cff'], [1, '#ffd9f5']])); o += G(E(x, y + r * 0.02, r * 1.2, r * 0.08, '#fff', 'opacity="0.55"') + E(x - r * 0.3, y - r * 0.5, r * 0.34, r * 0.2, '#fff', 'opacity="0.9"') + bow.map((c, i) => R(x - r, y + r * (0.58 + i * 0.045), r * 2, r * 0.05, c, 0, 'opacity="0.5"')).join(''), cp); return o + `<circle cx="${x}" cy="${y}" r="${r}" fill="none" stroke="#fff" stroke-opacity="0.7" stroke-width="2"/>` + C(x, y, r, s.rad([[0.7, '#000', 0], [1, '#000', 0.35]])); };
    // Anel de cromo em volta da esfera grande.
    const ring = (front) => { const cp = s.clip(`<rect x="-300" y="${front ? 0 : -120}" width="600" height="120"/>`); return `<g transform="translate(1380 270) rotate(-16)"><g ${cp}><ellipse rx="236" ry="56" fill="none" stroke="${s.lin([[0, '#fff'], [0.3, '#8fa8ff'], [0.5, '#2a1f6b'], [0.7, '#d68cff'], [1, '#fff']], [0, 0, 1, 0])}" stroke-width="16"/><ellipse rx="236" ry="56" fill="none" stroke="#fff" stroke-width="2.5" opacity="0.8"/></g></g>`; };
    s.add(ring(false), chrome(1380, 270, 150), chrome(1640, 420, 80), chrome(1150, 420, 58), chrome(160, 470, 70), chrome(700, 150, 34), chrome(1690, 130, 40));
    s.add(ring(true));
    // Cromo líquido escorrendo no alto.
    let dr = 'M0 0 H1800 V26'; for (let x = W; x > 0; x -= 100) dr += ` q-25 ${f(s.r.b(20, 110))} -50 0 t-50 0`;
    s.add(P(`${dr}Z`, s.lin([[0, '#fff'], [0.3, '#9fb4ff'], [0.55, '#2a1f6b'], [0.8, '#d68cff'], [1, '#fff']])), P(`${dr}Z`, 'none', 'stroke="#fff" stroke-opacity="0.6" stroke-width="2"'));
    // Brilhos de quatro pontas.
    const spark = (x, y, r) => s.glow(x, y, r * 1.4, '#fff', 0.6) + P(`M${x} ${y - r} Q${x} ${y} ${x + r} ${y} Q${x} ${y} ${x} ${y + r} Q${x} ${y} ${x - r} ${y} Q${x} ${y} ${x} ${y - r}Z`, '#fff');
    for (const [x, y, r] of [[620, 300, 30], [900, 180, 22], [1040, 330, 16], [1260, 130, 26], [1560, 300, 20], [300, 160, 18], [860, 480, 14], [1720, 520, 22], [520, 500, 16]]) s.add(spark(x, y, r));
    s.finish({ vig: 0.5 });
  },
};
