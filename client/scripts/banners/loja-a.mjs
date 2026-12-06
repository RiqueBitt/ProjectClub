// Cenas da Loja, parte A: Rede Neon, Fliperama, Retrowave, Assombrado, Cosmos,
// Jardim Japonês, Fogo e Gelo.
import { W, H, f, C, E, R, P, L, G, T, poly } from './kit.mjs';

// Tubo de neon: brilho borrado + traço + miolo claro.
export const neon = (s, d, color, w = 4, blur = 7) => L(d, color, w * 3, `opacity="0.55" ${s.blur(blur)}`) + L(d, color, w) + L(d, '#fff', Math.max(1, w * 0.35), 'opacity="0.85"');
// Desenho em pixels a partir de linhas de texto ('#' = pixel).
export const pixels = (rows, x, y, px, fill, extra = '') => { let o = ''; rows.forEach((row, j) => [...row].forEach((ch, i) => { if (ch !== ' ' && ch !== '.') o += R(x + i * px, y + j * px, px + 0.4, px + 0.4, typeof fill === 'object' ? (fill[ch] || fill['#']) : fill); })); return G(o, extra); };
// Nuvem de bolas.
export const cloud = (s, x, y, w, fill, extra = '') => { let o = E(x, y, w * 0.5, w * 0.11, fill); for (let k = 0; k < 6; k += 1) o += C(x + s.r.b(-w * 0.36, w * 0.36), y - s.r.b(0, w * 0.1), s.r.b(w * 0.09, w * 0.17), fill); return G(o, extra); };
// Árvore seca (galhos em traço, por sorteio).
export function bareTree(s, x, y, len, ang, w, color, depth = 5) {
  if (depth === 0 || len < 6) return '';
  const x2 = x + Math.cos(ang) * len; const y2 = y + Math.sin(ang) * len;
  let o = L(`M${f(x)} ${f(y)} Q${f((x + x2) / 2 + s.r.b(-len * 0.12, len * 0.12))} ${f((y + y2) / 2)} ${f(x2)} ${f(y2)}`, color, w);
  const n = depth > 3 ? 2 : s.r.i(2, 3);
  for (let k = 0; k < n; k += 1) o += bareTree(s, x2, y2, len * s.r.b(0.58, 0.78), ang + s.r.b(-0.75, 0.75), w * 0.62, color, depth - 1);
  return o;
}
// Palmeira em silhueta.
export function palm(s, x, y, h, fill, lean = 0.18) {
  const tx = x + h * lean; const ty = y - h;
  let o = L(`M${f(x)} ${f(y)} Q${f(x + h * lean * 0.2)} ${f(y - h * 0.55)} ${f(tx)} ${f(ty)}`, fill, h * 0.045);
  for (let k = 0; k < 9; k += 1) {
    const a = -Math.PI * 0.5 + (k - 4) * 0.42 + s.r.b(-0.08, 0.08); const len = h * s.r.b(0.42, 0.56);
    const ex = tx + Math.cos(a) * len; const ey = ty + Math.sin(a) * len * 0.62 + len * 0.42;
    const cx = tx + Math.cos(a) * len * 0.55; const cy = ty + Math.sin(a) * len * 0.75 - len * 0.12;
    o += P(`M${f(tx)} ${f(ty)} Q${f(cx)} ${f(cy)} ${f(ex)} ${f(ey)} Q${f(cx + 4)} ${f(cy + len * 0.22)} ${f(tx)} ${f(ty)}Z`, fill);
  }
  return o + C(tx, ty, h * 0.035, fill);
}
const bat = (x, y, sc, fill, deg = 0) => T(x, y, deg, P('M0 0 C-6 -10 -16 -12 -26 -4 C-22 -5 -19 -3 -17 1 C-14 -2 -10 -1 -8 3 C-5 0 -2 1 0 4 C2 1 5 0 8 3 C10 -1 14 -2 17 1 C19 -3 22 -5 26 -4 C16 -12 6 -10 0 0Z', fill), sc);

export default {
  'rede-neon': (s) => {
    s.bg([[0, '#05071a'], [0.55, '#15103f'], [1, '#3b1257']]);
    s.add(s.stars(110, { y2: 250, max: 1.2 }));
    s.add(s.glow(1230, 330, 470, '#ff2bd6', 0.42), s.glow(480, 400, 420, '#05d9e8', 0.24));
    s.add(G(s.skyline(430, { hmin: 50, hmax: 230, wmin: 30, wmax: 84, fill: '#1c1a58', win: ['#6ee7ff', '#ff7ad9'], lit: 0.12 }), 'opacity="0.8"'));
    s.add(s.fog(300, 190, '#8a3cff', 0.24));
    // Chuva de código, bem ao fundo.
    let rain = '';
    for (let x = 30; x < W; x += s.r.b(26, 44)) { const y0 = s.r.b(-60, 240); const n = s.r.i(5, 14); for (let k = 0; k < n; k += 1) rain += R(x, y0 + k * 13, 5, 9, k === n - 1 ? '#d6ffe9' : '#35ff9a', 1, `opacity="${f((k + 1) / n * 0.5)}"`); }
    s.add(G(rain, 'opacity="0.7"'));
    s.add(s.skyline(486, { hmin: 90, hmax: 300, wmin: 56, wmax: 128, fill: '#0e0d30', win: ['#05d9e8', '#ff2bd6', '#ffe45e'], lit: 0.3 }));
    // Antenas com luz vermelha.
    for (const [x, y] of [[412, 170], [700, 208], [1010, 190], [1190, 150]]) s.add(R(x, y, 2, 60, '#0e0d30'), s.glow(x + 1, y, 16, '#ff3355', 0.9), C(x + 1, y, 2.4, '#ff6a80'));
    // Torres da frente, com letreiros.
    const tower = (x, w, h, sign) => {
      const y = H - 96 - h; s.add(R(x, y, w, h + 96, s.lin([[0, '#0a0926'], [1, '#05051a']])), R(x, y, 5, h + 96, '#22306e', 0, 'opacity="0.55"'));
      for (let wy = y + 20; wy < H - 120; wy += 22) for (let wx = x + 14; wx < x + w - 16; wx += 20) if (s.r() < 0.42) s.add(R(wx, wy, 9, 12, s.r.pick(['#05d9e8', '#ff2bd6', '#ffd166', '#8a6bff']), 1, `opacity="${f(s.r.b(0.5, 1))}"`));
      sign(x, y);
    };
    tower(0, 190, 430, (x, y) => s.add(neon(s, `M${x + 150} ${y + 60} v150`, '#ff2bd6', 5), neon(s, `M${x + 166} ${y + 60} v95`, '#05d9e8', 4)));
    tower(210, 150, 300, (x, y) => s.add(R(x + 22, y + 34, 106, 60, '#0b0b28'), neon(s, `M${x + 22} ${y + 34} h106 v60 h-106Z`, '#05d9e8', 3), neon(s, `M${x + 44} ${y + 78} l18 -26 l18 26 M${x + 92} ${y + 52} v26 h18`, '#ffe45e', 3, 5)));
    tower(1390, 170, 340, (x, y) => s.add(R(x + 24, y + 40, 122, 70, '#0b0b28'), neon(s, `M${x + 24} ${y + 40} h122 v70 h-122Z`, '#ff2bd6', 3), neon(s, `M${x + 48} ${y + 92} v-34 l22 34 v-34 M${x + 92} ${y + 58} h30 M${x + 92} ${y + 75} h22 M${x + 92} ${y + 92} h30 M${x + 92} ${y + 58} v34`, '#6ee7ff', 3, 5)));
    tower(1580, 220, 470, (x, y) => s.add(neon(s, `M${x + 26} ${y + 70} v190`, '#05d9e8', 6), neon(s, `M${x + 46} ${y + 70} v120`, '#ffe45e', 4), neon(s, `M${x + 120} ${y + 250} a38 38 0 1 0 0.1 0`, '#ff2bd6', 4)));
    // Carros voadores: riscos de luz.
    for (const [x, y, w, c] of [[520, 150, 150, '#6ee7ff'], [830, 96, 110, '#ff7ad9'], [1060, 236, 170, '#ffe45e'], [300, 250, 90, '#ff7ad9']]) s.add(R(x, y, w, 2.2, s.lin([[0, c, 0], [1, c, 0.95]], [0, 0, 1, 0])), C(x + w, y + 1, 3, '#fff'));
    // Rua molhada com reflexos.
    s.add(R(0, H - 96, W, 96, s.lin([[0, '#0b0a28'], [1, '#03030f']])));
    let refl = '';
    for (let k = 0; k < 46; k += 1) { const x = s.r.b(0, W); refl += R(x, H - 96, s.r.b(8, 46), s.r.b(30, 96), s.r.pick(['#05d9e8', '#ff2bd6', '#ffe45e', '#8a6bff']), 0, `opacity="${f(s.r.b(0.08, 0.3))}"`); }
    s.add(G(refl, s.blur(5)));
    for (let k = 0; k < 26; k += 1) s.add(R(s.r.b(0, W), H - s.r.b(6, 90), s.r.b(40, 220), 1.4, '#9fdcff', 0, `opacity="${f(s.r.b(0.06, 0.22))}"`));
    s.add(R(0, H - 100, W, 5, '#05d9e8', 0, `opacity="0.7" ${s.blur(3)}`));
    s.finish({ vig: 0.5 });
  },

  fliperama: (s) => {
    s.bg([[0, '#12052b'], [0.7, '#2b0b52'], [1, '#180735']]);
    // Parede: tubos de neon e fundo quadriculado.
    let grid = ''; for (let x = 0; x < W; x += 60) grid += R(x, 0, 1.5, 430, '#ff00aa', 0, 'opacity="0.07"'); for (let y = 10; y < 430; y += 60) grid += R(0, y, W, 1.5, '#00e5ff', 0, 'opacity="0.07"');
    s.add(grid, s.glow(900, 250, 560, '#7b2cff', 0.45));
    s.add(neon(s, 'M0 46 H1800', '#ff00aa', 4, 9), neon(s, 'M0 66 H1800', '#00e5ff', 3, 8));
    // Invasores e enfeites em pixel na parede do meio.
    const ship = ['.....#.....', '....###....', '....###....', '.#..###..#.', '.#.#####.#.', '###########', '###.###.###', '#...#.#...#'];
    const bolt = ['....###', '...###.', '..###..', '.######', '...###.', '..###..', '.###...', '.#.....'];
    const crown = ['#...#...#', '#...#...#', '##.###.##', '#########', '#########', '.#######.', '.#######.'];
    const heart = ['.##.##.', '#######', '#######', '.#####.', '..###..', '...#...'];
    const star = ['...#...', '...#...', '#######', '.#####.', '..###..', '.##.##.', '#.....#'];
    [[650, 156, 9, '#00e5ff', bolt], [840, 122, 11, '#ff00aa', ship], [1050, 156, 9, '#ffe14d', crown]].forEach(([x, y, px, c, m]) => s.add(pixels(m, x, y, px, c, `${s.blur(6)} opacity="0.6"`), pixels(m, x, y, px, c)));
    s.add(pixels(heart, 770, 296, 7, '#ff4d6d', 'opacity="0.9"'), pixels(star, 980, 292, 7, '#ffe14d', 'opacity="0.9"'));
    // Chão: carpete com brilho.
    s.add(R(0, 452, W, 148, s.lin([[0, '#1d0a3f'], [1, '#0b041c']])));
    let carpet = ''; for (let k = 0; k < 150; k += 1) { const y = s.r.b(462, 596); const sc = (y - 440) / 150; carpet += R(s.r.b(0, W), y, 10 * sc + 3, 4 * sc + 1.5, s.r.pick(['#ff00aa', '#00e5ff', '#ffe14d', '#7b2cff']), 1, `opacity="${f(s.r.b(0.2, 0.6))}"`); }
    s.add(carpet, R(0, 450, W, 4, '#ff00aa', 0, `opacity="0.6" ${s.blur(3)}`));
    // Máquinas.
    const games = [
      (x, y, w, h) => [0.2, 0.42, 0.64].map((t, i) => poly([[x + w * t, y + h * (0.2 + i * 0.1)], [x + w * (t + 0.16), y + h * (0.2 + i * 0.1)], [x + w * (t + 0.08), y + h * (0.34 + i * 0.1)]], '#7dff6b')).join('') + poly([[x + w * 0.42, y + h * 0.9], [x + w * 0.58, y + h * 0.9], [x + w * 0.5, y + h * 0.72]], '#fff') + R(x + w * 0.49, y + h * 0.5, w * 0.02, h * 0.14, '#ffe14d'),
      (x, y, w, h) => poly([[x + w * 0.42, y + h * 0.12], [x + w * 0.58, y + h * 0.12], [x + w * 0.92, y + h], [x + w * 0.08, y + h]], '#2b2f55') + [0.2, 0.42, 0.66].map((t) => R(x + w * 0.49, y + h * t, w * 0.02 + w * 0.02 * t, h * 0.12, '#ffe14d')).join('') + R(x + w * 0.4, y + h * 0.66, w * 0.2, h * 0.2, '#ff3d6e', 3) + R(x + w * 0.43, y + h * 0.69, w * 0.14, h * 0.07, '#9fe8ff', 2) + R(x, y, w, h * 0.12, '#ff9a5a', 0, 'opacity="0.7"'),
      (x, y, w, h) => R(x + w * 0.1, y + h * 0.7, w * 0.8, h * 0.08, '#35d07f') + R(x + w * 0.25, y + h * 0.46, w * 0.22, h * 0.08, '#35d07f') + R(x + w * 0.6, y + h * 0.3, w * 0.22, h * 0.08, '#35d07f') + R(x + w * 0.3, y + h * 0.3, w * 0.09, h * 0.16, '#ff5a5a') + C(x + w * 0.7, y + h * 0.2, h * 0.05, '#ffe14d'),
      (x, y, w, h) => [0, 1, 2, 3].map((r) => [0, 1, 2, 3, 4, 5].map((c) => R(x + w * (0.08 + c * 0.145), y + h * (0.1 + r * 0.11), w * 0.125, h * 0.08, ['#ff5a5a', '#ffb347', '#ffe14d', '#7dff6b'][r])).join('')).join('') + R(x + w * 0.4, y + h * 0.86, w * 0.22, h * 0.05, '#fff') + C(x + w * 0.56, y + h * 0.7, h * 0.035, '#fff'),
    ];
    const cab = (x, base, sc, col, game, dim = 1) => {
      const w = 150 * sc; const y = base - 350 * sc; const k = sc;
      let o = E(x + w / 2, base + 4, w * 0.75, 16 * k, col, `opacity="0.35" ${s.blur(10)}`);
      o += R(x, y + 196 * k, w, 154 * k, s.lin([[0, '#241046'], [1, '#0e0522']]), 4);
      o += poly([[x, y + 250 * k], [x + w, y + 215 * k], [x + w, y + 240 * k], [x, y + 275 * k]], col, 'opacity="0.85"') + poly([[x, y + 290 * k], [x + w, y + 255 * k], [x + w, y + 264 * k], [x, y + 299 * k]], '#ffe14d', 'opacity="0.8"');
      o += R(x + w * 0.3, y + 300 * k, w * 0.16, 30 * k, '#08030f', 2) + R(x + w * 0.54, y + 300 * k, w * 0.16, 30 * k, '#08030f', 2) + R(x + w * 0.345, y + 306 * k, w * 0.07, 8 * k, '#ffe14d') + R(x + w * 0.585, y + 306 * k, w * 0.07, 8 * k, '#ffe14d');
      o += poly([[x - 9 * k, y + 164 * k], [x + w + 9 * k, y + 164 * k], [x + w, y + 198 * k], [x, y + 198 * k]], '#3a1c6e');
      o += R(x + w * 0.2, y + 152 * k, 4 * k, 20 * k, '#cfd3e6') + C(x + w * 0.2 + 2 * k, y + 150 * k, 8 * k, '#ff3355') + C(x + w * 0.2, y + 147 * k, 2.6 * k, '#ffc2cc');
      ['#00e5ff', '#ffe14d', '#7dff6b'].forEach((c, i) => { o += E(x + w * (0.52 + i * 0.15), y + 176 * k, 8 * k, 4.6 * k, c); });
      o += R(x, y + 42 * k, w, 124 * k, '#150830', 3);
      const sx = x + 13 * k; const sy = y + 54 * k; const sw = w - 26 * k; const sh = 98 * k;
      o += R(sx - 4 * k, sy - 4 * k, sw + 8 * k, sh + 8 * k, col, 6, `opacity="0.5" ${s.blur(8)}`) + R(sx, sy, sw, sh, s.lin([[0, '#0a1a40'], [1, '#050b22']]), 5) + G(game(sx, sy, sw, sh)) + R(sx, sy, sw, sh * 0.4, '#fff', 5, 'opacity="0.05"');
      o += R(x - 4 * k, y, w + 8 * k, 44 * k, col, 5, `opacity="0.7" ${s.blur(9)}`) + R(x - 4 * k, y, w + 8 * k, 44 * k, s.lin([[0, '#fff', 0.9], [0.5, col], [1, col]]), 5);
      o += [0.2, 0.36, 0.52, 0.68, 0.84].map((t, i) => R(x + w * t - 6 * k, y + 14 * k, 12 * k, 16 * k, i % 2 ? '#12052b' : '#2b0b52', 2, 'opacity="0.75"')).join('');
      return G(o, dim < 1 ? `opacity="${dim}"` : '');
    };
    // Fila do fundo (menor e mais escura), depois as da frente.
    [[520, '#7b2cff', 0], [650, '#00e5ff', 1], [1060, '#ff00aa', 2], [1190, '#7dff6b', 3]].forEach(([x, c, g]) => s.add(cab(x, 470, 0.5, c, games[g], 0.55)));
    s.add(cab(50, 560, 1.12, '#00e5ff', games[0]), cab(268, 540, 0.95, '#ff00aa', games[1]), cab(1270, 540, 0.95, '#ffe14d', games[2]), cab(1450, 552, 1.06, '#00e5ff', games[3]), cab(1640, 572, 1.2, '#ff00aa', games[1]));
    // Fichas e corações soltos.
    for (let k = 0; k < 16; k += 1) { const x = s.r.b(430, 1280); const y = s.r.b(330, 470); const r = s.r.b(5, 10); s.add(C(x, y, r, '#ffcf33', `opacity="${f(s.r.b(0.5, 1))}"`), C(x - r * 0.25, y - r * 0.25, r * 0.5, '#fff3b0', 'opacity="0.7"')); }
    s.finish({ vig: 0.5 });
  },

  retrowave: (s) => {
    const hz = 384;
    s.bg([[0, '#0f0329'], [0.36, '#3d0d66'], [0.58, '#a31f86'], [0.64, '#ff6f61'], [0.6401, '#1a0536'], [1, '#080114']]);
    s.add(s.stars(170, { y2: 250 }));
    s.add(s.glow(1180, hz - 20, 560, '#ff5fa8', 0.6));
    // Sol listrado.
    const sun = s.clip(`<rect x="0" y="0" width="${W}" height="${hz}"/>`);
    let cuts = ''; for (let k = 0; k < 8; k += 1) cuts += R(900, hz - 30 - k * 30 + k * k * 0.9, 560, 3 + (8 - k) * 2.1, '#000');
    const mid = s.id('m'); s.defs.push(`<mask id="${mid}"><rect width="${W}" height="${H}" fill="#fff"/>${cuts}</mask>`);
    s.add(G(C(1180, hz - 60, 232, s.lin([[0, '#fff27a'], [0.45, '#ffb347'], [1, '#ff2e97']])), `${sun} mask="url(#${mid})"`));
    // Nuvens em faixa.
    for (const [x, y, w] of [[980, 150, 420], [1300, 214, 320], [620, 190, 300], [240, 120, 360]]) s.add(R(x, y, w, 7, s.lin([[0, '#ff9ecf', 0], [0.5, '#ff9ecf', 0.55], [1, '#ff9ecf', 0]], [0, 0, 1, 0]), 4));
    // Montanhas com contorno de neon.
    const range = (pts, fill, stroke) => { const d = `M${pts.map((p) => p.join(' ')).join(' L')}`; s.add(P(`${d} L${pts[pts.length - 1][0]} ${hz} L${pts[0][0]} ${hz}Z`, fill), L(d, stroke, 5, `opacity="0.5" ${s.blur(5)}`), L(d, stroke, 2)); };
    range([[0, 300], [90, 250], [170, 290], [280, 200], [370, 262], [460, 226], [560, 300], [660, 270], [760, 330], [860, hz]], '#1d0a45', '#ff71ce');
    range([[1440, hz], [1520, 310], [1590, 340], [1680, 240], [1740, 290], [1800, 250]], '#1d0a45', '#ff71ce');
    range([[0, 350], [120, 320], [240, 356], [380, 322], [520, hz]], '#12052e', '#01cdfe');
    range([[1580, hz], [1680, 330], [1800, 348]], '#12052e', '#01cdfe');
    // Reflexo do sol e grade do chão.
    s.add(E(1180, hz + 50, 330, 120, '#ff4fa3', `opacity="0.4" ${s.blur(40)}`));
    let gl = ''; const vp = [900, hz];
    for (let k = -22; k <= 22; k += 1) gl += `M${vp[0] + k * 14} ${vp[1]} L${vp[0] + k * 150} ${H} `;
    for (let k = 0; k < 13; k += 1) { const y = hz + 4 + (k * k) * 1.5 + k * 3; gl += `M0 ${f(y)} H${W} `; }
    s.add(L(gl, '#ff4fd8', 5, `opacity="0.35" ${s.blur(4)}`), L(gl, '#ff7be3', 1.5, 'opacity="0.9"'));
    s.add(R(0, hz - 2, W, 4, '#fff0a8', 0, `opacity="0.8" ${s.blur(2)}`));
    s.add(R(0, hz, W, H - hz, s.lin([[0, '#080114', 0], [1, '#080114', 0.55]])));
    // Palmeiras.
    s.add(palm(s, 150, H + 10, 400, '#070112', 0.2), palm(s, 330, H + 10, 300, '#070112', -0.1), palm(s, 1660, H + 10, 420, '#070112', -0.16), palm(s, 1520, H + 10, 250, '#070112', 0.12));
    s.finish({ vig: 0.42 });
  },

  assombrado: (s) => {
    s.bg([[0, '#090518'], [0.5, '#27103f'], [0.8, '#532451'], [1, '#2a1238']]);
    s.add(s.stars(120, { y2: 300, max: 1.3 }));
    // Lua cheia.
    s.add(s.glow(1300, 190, 430, '#ffb35c', 0.5), C(1300, 190, 128, s.rad([[0, '#fff6d6'], [0.75, '#ffe2a1'], [1, '#f2b96a']], [0.42, 0.4, 0.62])));
    for (const [dx, dy, r] of [[-40, -30, 22], [30, 20, 30], [-10, 55, 14], [55, -45, 12], [-70, 30, 10]]) s.add(C(1300 + dx, 190 + dy, r, '#d9a25c', 'opacity="0.3"'));
    for (const [x, y, w] of [[1180, 150, 380], [1420, 240, 320], [760, 120, 420], [300, 200, 360]]) s.add(cloud(s, x, y, w, '#1b0d31', `opacity="0.82" ${s.blur(3)}`));
    s.add(s.peaks(430, 90, 9, '#1f0e36'), s.fog(330, 150, '#a66bd6', 0.16));
    // Morro com a casa.
    s.add(P(`M880 ${H} C1050 470 1240 400 1480 392 C1620 388 1730 420 ${W} 450 L${W} ${H}Z`, '#120821'));
    const hx = 1400; const hy = 400; const dk = '#0a0514';
    s.add(R(hx, hy - 150, 150, 150, dk), poly([[hx - 16, hy - 150], [hx + 75, hy - 228], [hx + 166, hy - 150]], dk), R(hx + 150, hy - 110, 90, 110, dk), poly([[hx + 140, hy - 110], [hx + 195, hy - 160], [hx + 250, hy - 110]], dk));
    s.add(R(hx - 46, hy - 230, 56, 230, dk), poly([[hx - 58, hy - 230], [hx - 18, hy - 320], [hx + 22, hy - 230]], dk), R(hx - 20, hy - 345, 3, 28, dk), R(hx + 104, hy - 250, 18, 50, dk), poly([[hx - 20, hy - 345], [hx + 4, hy - 338], [hx - 20, hy - 331]], dk));
    const win = (x, y, w, h) => s.add(s.glow(x + w / 2, y + h / 2, w * 2.4, '#ff9a2e', 0.7), R(x, y, w, h, s.lin([[0, '#ffd27a'], [1, '#ff8a1f']]), w / 2 > h ? 2 : w / 2), R(x + w / 2 - 1, y, 2, h, dk), R(x, y + h * 0.5, w, 2, dk));
    win(hx - 30, hy - 200, 22, 36); win(hx + 28, hy - 118, 26, 36); win(hx + 92, hy - 118, 26, 36); win(hx + 180, hy - 80, 26, 34); win(hx + 60, hy - 196, 28, 24);
    s.add(R(hx + 58, hy - 58, 34, 58, '#1c0d0a', 17), s.glow(hx + 75, hy - 20, 40, '#ff7518', 0.5));
    // Árvores secas.
    s.add(G(bareTree(s, 190, H, 190, -Math.PI / 2 + 0.06, 22, dk, 7)), G(bareTree(s, 1730, 470, 120, -Math.PI / 2 - 0.2, 13, dk, 6)), G(bareTree(s, 620, 560, 90, -Math.PI / 2 + 0.2, 9, '#140a24', 5), 'opacity="0.9"'));
    // Chão, cerca e lápides.
    s.add(s.ridge(540, 14, 9, '#0c0618'));
    let fence = ''; for (let x = 330; x < 1200; x += 34) { const h = s.r.b(46, 62); fence += R(x, 548 - h, 5, h, dk) + poly([[x - 3, 548 - h], [x + 2.5, 548 - h - 12], [x + 8, 548 - h]], dk); }
    s.add(fence, R(320, 508, 890, 4, dk), R(320, 528, 890, 4, dk));
    for (const [x, sc, kind] of [[470, 1, 0], [600, 0.8, 1], [760, 1.1, 0], [930, 0.9, 1], [1080, 1, 0]]) s.add(T(x, 556, s.r.b(-6, 6), kind ? R(-5, -64, 10, 64, '#1a1030') + R(-20, -48, 40, 10, '#1a1030') : P('M-22 0 V-40 A22 22 0 0 1 22 -40 V0Z', '#1a1030') + R(-12, -36, 24, 3, '#2c1c4a') + R(-9, -26, 18, 3, '#2c1c4a'), sc));
    // Abóboras acesas.
    const pumpkin = (x, y, sc) => s.add(s.glow(x, y - 20 * sc, 90 * sc, '#ff7518', 0.6), T(x, y, 0, E(0, -22, 34, 26, '#e8590c') + E(-14, -22, 18, 25, '#f76707') + E(14, -22, 18, 25, '#f76707') + E(0, -22, 11, 26, '#ff922b') + P('M-3 -46 q2 -12 10 -12 l1 5 q-5 0 -4 8Z', '#2f5d1e') + poly([[-18, -30], [-8, -30], [-13, -20]], '#ffe066') + poly([[8, -30], [18, -30], [13, -20]], '#ffe066') + P('M-20 -14 l7 6 l6 -6 l7 6 l6 -6 l7 6 l7 -6 q-10 16 -20 16 q-10 0 -20 -16Z', '#ffe066'), sc));
    pumpkin(380, 578, 1.25); pumpkin(476, 590, 0.8); pumpkin(1220, 566, 1); pumpkin(1300, 588, 1.3); pumpkin(1640, 560, 0.9);
    // Morcegos.
    for (const [x, y, sc, d] of [[1150, 110, 1.5, -10], [1235, 70, 1, 8], [1060, 180, 1.1, -4], [1420, 96, 0.9, 12], [840, 150, 0.8, -8], [560, 96, 1.1, 6], [1500, 170, 0.7, -6]]) s.add(bat(x, y, sc, '#07030f', d));
    // Névoa rasteira.
    for (let k = 0; k < 7; k += 1) s.add(E(s.r.b(0, W), s.r.b(540, 610), s.r.b(260, 520), s.r.b(14, 30), '#c9a8f0', `opacity="${f(s.r.b(0.05, 0.11))}" ${s.blur(18)}`));
    s.finish({ vig: 0.55 });
  },

  cosmos: (s) => {
    s.bg([[0, '#04030d'], [0.6, '#0c0828'], [1, '#12103a']]);
    // Nebulosas.
    for (const [x, y, rx, ry, c, a] of [[420, 190, 520, 210, '#5a2dff', 0.5], [760, 330, 420, 170, '#c93cff', 0.32], [1080, 120, 420, 190, '#2a6bff', 0.34], [1500, 420, 460, 200, '#ff4fb0', 0.26], [200, 420, 380, 160, '#12c9c0', 0.22]]) s.add(E(x, y, rx, ry, c, `opacity="${a}" ${s.blur(70)}`));
    s.add(s.stars(520, { y2: H, max: 1.5 }), s.stars(60, { y2: H, max: 2.4, color: '#cfd6ff' }));
    for (const [x, y, r] of [[250, 110, 10], [690, 70, 13], [1010, 300, 9], [1640, 90, 12], [560, 440, 8]]) s.add(s.glow(x, y, r * 3, '#fff', 0.7), P(`M${x - r * 2} ${y} L${x} ${y - 1.4} L${x + r * 2} ${y} L${x} ${y + 1.4}Z M${x} ${y - r * 2} L${x + 1.4} ${y} L${x} ${y + r * 2} L${x - 1.4} ${y}Z`, '#fff'));
    // Aurora sobre a serra da esquerda.
    let au = ''; for (let k = 0; k < 16; k += 1) { const x = 40 + k * 46 + s.r.b(-14, 14); const h = s.r.b(150, 290); au += poly([[x, 520], [x + 34, 520], [x + 60, 520 - h], [x + 30, 520 - h]], s.lin([[0, k % 3 ? '#39ffb0' : '#8a6bff', 0], [0.35, k % 3 ? '#39ffb0' : '#b28cff', 0.55], [1, '#39ffb0', 0]], [0, 0, 0, 1])); }
    s.add(G(au, `${s.blur(14)} opacity="0.8"`));
    // Planeta com anéis.
    const px = 1340; const py = 292; const pr = 172;
    s.add(s.glow(px, py, pr * 2.1, '#8a6bff', 0.45));
    const ring = (clipTop) => { const cp = s.clip(`<rect x="-420" y="${clipTop ? -200 : 0}" width="840" height="200"/>`); let o = ''; [[330, 78, 26, '#e9dcff', 0.75], [292, 66, 12, '#b9a2ff', 0.6], [372, 90, 8, '#8a6bff', 0.5], [262, 58, 5, '#ffd6f3', 0.5]].forEach(([rx, ry, w, c, a]) => { o += `<ellipse cx="0" cy="0" rx="${rx}" ry="${ry}" fill="none" stroke="${c}" stroke-width="${w}" opacity="${a}"/>`; }); return `<g transform="translate(${px} ${py}) rotate(-17)"><g ${cp}>${o}</g></g>`; };
    s.add(ring(true));
    const pc = s.clip(`<circle cx="${px}" cy="${py}" r="${pr}"/>`);
    let bands = R(px - pr, py - pr, pr * 2, pr * 2, s.lin([[0, '#ffd9a8'], [0.5, '#c487ff'], [1, '#5a35c9']]));
    [[-120, 26, '#ffe9c9', 0.5], [-78, 18, '#ff9ed1', 0.45], [-40, 30, '#9d6bff', 0.5], [8, 16, '#ffd1f0', 0.4], [40, 34, '#6f47d6', 0.55], [92, 22, '#b48cff', 0.45], [128, 26, '#40248f', 0.6]].forEach(([dy, h, c, a]) => { bands += P(`M${px - pr} ${py + dy} q${pr * 0.5} ${-10} ${pr} 0 t${pr} 0 v${h} q${-pr * 0.5} 10 ${-pr} 0 t${-pr} 0Z`, c, `opacity="${a}"`); });
    bands += E(px + 40, py + 30, 46, 22, '#ffb3d9', 'opacity="0.55"');
    s.add(G(bands, `${pc} transform="rotate(-17 ${px} ${py})"`), C(px, py, pr, s.rad([[0, '#fff', 0.28], [0.45, '#fff', 0], [0.75, '#0a0524', 0.5], [1, '#05020f', 0.92]], [0.3, 0.28, 0.9])), ring(false));
    // Luas e planeta distante.
    s.add(C(1040, 168, 30, s.rad([[0, '#f1ecff'], [0.6, '#a79bd6'], [1, '#2a2350']], [0.32, 0.3, 0.8])), C(1030, 160, 6, '#8d82bd', 'opacity="0.5"'), C(1050, 178, 4, '#8d82bd', 'opacity="0.5"'));
    s.add(s.glow(330, 170, 110, '#27e0d0', 0.35), C(330, 170, 50, s.rad([[0, '#b8fff5'], [0.55, '#27b8c9'], [1, '#07263f']], [0.3, 0.3, 0.85])), C(1700, 500, 16, s.rad([[0, '#ffe2f4'], [1, '#7a2d6b']], [0.3, 0.3, 0.8])));
    // Estrela cadente.
    s.add(T(760, 150, 24, R(-240, -1.6, 240, 3.2, s.lin([[0, '#fff', 0], [1, '#fff', 0.95]], [0, 0, 1, 0]), 2) + s.glow(0, 0, 16, '#fff', 0.9)));
    // Serra em silhueta.
    s.add(s.peaks(560, 110, 16, '#06051a'), s.peaks(590, 60, 22, '#030210'));
    s.finish({ vig: 0.5 });
  },

  'jardim-japones': (s) => {
    const hz = 396;
    s.bg([[0, '#6e5aa8'], [0.3, '#c98bc0'], [0.5, '#f7a9b8'], [0.66, '#ffd7b5'], [0.661, '#f3b6c2'], [1, '#7f6fb3']]);
    // Sol e brilho.
    s.add(s.glow(1090, 250, 420, '#ffe0c2', 0.7), C(1090, 250, 118, s.lin([[0, '#ff6b7f'], [1, '#ff4f6d']])));
    for (const [x, y, w] of [[980, 220, 300], [1190, 290, 260], [420, 130, 380], [1500, 150, 320]]) s.add(R(x, y, w, 6, s.lin([[0, '#fff', 0], [0.5, '#fff', 0.5], [1, '#fff', 0]], [0, 0, 1, 0]), 3));
    // Montanha com neve.
    const m = [[330, hz], [560, 210], [640, 150], [700, 142], [770, 160], [860, 230], [1090, hz]];
    s.add(poly(m, s.lin([[0, '#8f86c9'], [1, '#c9a9d6']])), P('M560 210 L640 150 L700 142 L770 160 L860 230 L812 214 L780 242 L740 206 L700 246 L662 208 L620 238 L596 204Z', '#fff7fb'));
    s.add(s.ridge(376, 16, 9, '#b596cc', 'opacity="0.8"'), s.ridge(390, 10, 12, '#9a80bd'), s.fog(300, 110, '#fff', 0.32));
    // Lago.
    s.add(R(0, hz, W, H - hz, s.lin([[0, '#f6bccb'], [0.5, '#b49bd0'], [1, '#6c5fa6']])));
    s.add(E(1090, hz + 70, 60, 110, '#ff6b7f', `opacity="0.5" ${s.blur(16)}`), G(poly([[330, hz], [700, hz + 220], [1090, hz]], '#8f86c9'), `opacity="0.22" ${s.blur(8)}`));
    for (let k = 0; k < 60; k += 1) { const y = s.r.b(hz + 6, H); s.add(R(s.r.b(0, W), y, s.r.b(30, 150) * (0.5 + (y - hz) / 200), 1.6, '#fff', 1, `opacity="${f(s.r.b(0.12, 0.4))}"`)); }
    // Pagode.
    const pg = (x, base, sc, col, roof) => { let o = ''; let y = base; for (let k = 0; k < 5; k += 1) { const w = (120 - k * 17) * sc; const h = 36 * sc; o += R(x - w * 0.36, y - h, w * 0.72, h, col) + R(x - w * 0.2, y - h * 0.72, w * 0.12, h * 0.45, '#ffd98a', 0, 'opacity="0.9"') + R(x + w * 0.08, y - h * 0.72, w * 0.12, h * 0.45, '#ffd98a', 0, 'opacity="0.9"'); y -= h; o += P(`M${f(x - w * 0.78)} ${f(y - 4 * sc)} Q${f(x - w * 0.5)} ${f(y + 6 * sc)} ${f(x - w * 0.34)} ${f(y - 14 * sc)} H${f(x + w * 0.34)} Q${f(x + w * 0.5)} ${f(y + 6 * sc)} ${f(x + w * 0.78)} ${f(y - 4 * sc)} L${f(x + w * 0.7)} ${f(y + 8 * sc)} H${f(x - w * 0.7)}Z`, roof); y -= 14 * sc; } return o + R(x - 2 * sc, y - 44 * sc, 4 * sc, 44 * sc, roof) + C(x, y - 46 * sc, 5 * sc, '#ffd98a'); };
    s.add(P(`M1320 ${hz + 6} Q1500 ${hz - 34} 1700 ${hz - 6} L${W} ${hz} V${hz + 16} H1320Z`, '#5a4a86'), pg(1500, hz - 16, 1.25, '#7a2f3f', '#3a2740'));
    s.add(G(pg(1500, hz - 16, 1.25, '#7a2f3f', '#3a2740'), `transform="translate(0 ${2 * hz - 4}) scale(1 -1)" opacity="0.2" ${s.blur(4)}`));
    for (const x of [1370, 1420, 1600, 1660]) s.add(s.pine(x, hz - 4, s.r.b(60, 96), '#4a3d78'));
    // Torii na água.
    const torii = (x, y, sc, c) => T(x, y, 0, R(-62, -150, 13, 150, c) + R(49, -150, 13, 150, c) + R(-70, -118, 140, 10, c) + P('M-96 -168 Q0 -150 96 -168 L88 -148 H-88Z', c) + R(-90, -174, 180, 8, '#3a1420') + R(-6, -148, 12, 30, c), sc);
    s.add(torii(380, hz + 46, 1.05, '#e23d4e'), G(torii(380, hz + 46, 1.05, '#e23d4e'), `transform="translate(0 ${2 * (hz + 46)}) scale(1 -1)" opacity="0.25" ${s.blur(3)}`));
    // Margem da frente e lanterna de pedra.
    s.add(P(`M0 ${H} V520 Q160 486 330 540 Q420 566 470 ${H}Z`, '#3b2f63'), T(150, 520, 0, R(-9, -70, 18, 70, '#2a2147') + R(-26, -96, 52, 26, '#2a2147') + R(-12, -90, 24, 14, '#ffd98a') + P('M-40 -96 Q0 -132 40 -96Z', '#2a2147') + R(-18, -8, 36, 8, '#2a2147') + C(0, -128, 6, '#2a2147')), s.glow(150, 438, 70, '#ffd98a', 0.6));
    // Galhos de cerejeira nos cantos de cima.
    const branch = (pts, w) => L(`M${pts[0]} Q${pts[1]} ${pts[2]}`, '#3a2233', w);
    const blossoms = (cx, cy, rx, ry, n) => { let o = ''; for (let k = 0; k < n; k += 1) { const a = s.r.b(0, 6.28); const d = Math.sqrt(s.r()); const x = cx + Math.cos(a) * rx * d; const y = cy + Math.sin(a) * ry * d; const r = s.r.b(6, 15); o += C(x, y, r, s.r.pick(['#ffc2d9', '#ff9ec4', '#ffe1ec', '#ff7fb0']), `opacity="${f(s.r.b(0.75, 1))}"`); if (r > 11) o += C(x, y, 2.4, '#ffe9a8'); } return o; };
    s.add(branch(['-10 40', '200 60', '430 150'], 16), branch(['120 62', '240 130', '300 230'], 9), branch(['250 82', '380 60', '520 80'], 7), blossoms(250, 110, 280, 100, 150), blossoms(440, 150, 110, 60, 46), blossoms(300, 222, 70, 44, 30));
    s.add(branch(['1810 20', '1640 50', '1480 30'], 14), branch(['1700 40', '1640 110', '1560 150'], 8), blossoms(1640, 60, 210, 80, 110), blossoms(1560, 140, 70, 40, 28));
    // Pétalas no vento.
    for (let k = 0; k < 70; k += 1) s.add(T(s.r.b(0, W), s.r.b(60, H), s.r.b(0, 180), E(0, 0, s.r.b(4, 8), s.r.b(2, 3.6), s.r.pick(['#ffd0e2', '#ff9ec4', '#fff'])), 1).replace('<g ', `<g opacity="${f(s.r.b(0.5, 0.95))}" `));
    s.finish({ vig: 0.3, grain: 0.07 });
  },

  'fogo-e-gelo': (s) => {
    const seam = [[990, 0], [810, H]];
    const left = s.clip(`<polygon points="0,0 ${seam[0][0]},0 ${seam[1][0]},${H} 0,${H}"/>`);
    const right = s.clip(`<polygon points="${seam[0][0]},0 ${W},0 ${W},${H} ${seam[1][0]},${H}"/>`);
    // Lado do fogo.
    let a = R(0, 0, W, H, s.lin([[0, '#120304'], [0.55, '#4a0d05'], [1, '#c2360a']]));
    a += s.glow(430, 250, 520, '#ff5a1f', 0.55);
    for (let k = 0; k < 9; k += 1) a += C(430 + s.r.b(-150, 190) + k * 14, 150 - k * 22 + s.r.b(-16, 16), s.r.b(50, 96), '#1a0a0a', `opacity="0.75" ${s.blur(14)}`);
    a += s.peaks(470, 80, 8, '#2a0806');
    a += poly([[40, H], [330, 232], [372, 220], [420, 228], [470, 216], [520, 236], [900, H]], s.lin([[0, '#3b0d08'], [1, '#120405']]));
    a += E(425, 226, 90, 16, '#ffdf6b', s.blur(6)) + s.glow(425, 216, 150, '#ffb347', 0.9);
    for (const d of ['M400 228 C380 300 340 330 320 420 C306 480 250 520 230 600', 'M440 228 C470 300 450 360 500 430 C540 490 520 540 560 600', 'M470 226 C560 300 620 380 700 600']) a += L(d, '#ff7a1a', 26, `opacity="0.5" ${s.blur(10)}`) + L(d, '#ffb347', 11) + L(d, '#fff0a8', 4);
    for (let k = 0; k < 12; k += 1) a += T(425 + s.r.b(-30, 30), 222, s.r.b(-70, 70), R(-2, -s.r.b(90, 220), 4, 60, s.lin([[0, '#ffe38a', 0], [1, '#ff7a1a', 0.9]])));
    a += R(0, 548, W, 52, s.lin([[0, '#ff8a1f'], [1, '#ffd166']])) + R(0, 540, W, 20, '#fff0a8', 0, `opacity="0.6" ${s.blur(8)}`);
    a += s.ridge(560, 14, 14, '#1a0505');
    a += s.dots(170, { x2: 1000, y1: 20, y2: 560, rmin: 1, rmax: 3.6, color: ['#ffb347', '#ffe38a', '#ff6a1a'], glow: 4 });
    s.add(G(a, left));
    // Lado do gelo.
    let b = R(0, 0, W, H, s.lin([[0, '#031129'], [0.55, '#0c3d6e'], [1, '#6fd3f2']]));
    b += s.stars(140, { x1: 820, y2: 280 });
    let au = ''; for (let k = 0; k < 20; k += 1) { const x = 960 + k * 44 + s.r.b(-12, 12); const h = s.r.b(120, 250); au += poly([[x, 330 + Math.sin(k * 0.6) * 40], [x + 34, 330 + Math.sin(k * 0.6) * 40], [x + 54, 330 - h], [x + 24, 330 - h]], s.lin([[0, '#5effd0', 0], [0.4, k % 4 ? '#5effd0' : '#8ab4ff', 0.6], [1, '#5effd0', 0]], [0, 0, 0, 1])); }
    b += G(au, `${s.blur(12)} opacity="0.75"`);
    const ice = (pts, lightSide) => { const top = pts.reduce((m, p) => (p[1] < m[1] ? p : m)); return poly(pts, '#8fd8f5') + poly([top, pts[pts.length - 1], [top[0] + lightSide, pts[pts.length - 1][1]]], '#dff6ff', 'opacity="0.85"') + poly([pts[0], top, [top[0] - lightSide * 0.4, pts[0][1]]], '#3f8fc4', 'opacity="0.7"'); };
    b += G(ice([[900, 470], [1090, 250], [1250, 470]], 60) + ice([[1150, 470], [1390, 170], [1640, 470]], 90) + ice([[1520, 470], [1700, 270], [1860, 470]], 60), 'opacity="0.9"');
    b += s.fog(380, 140, '#dff6ff', 0.35);
    b += R(0, 470, W, 130, s.lin([[0, '#c9f1ff'], [1, '#5fb8e0']]));
    for (let k = 0; k < 30; k += 1) b += R(s.r.b(820, W), s.r.b(476, 596), s.r.b(40, 200), 1.6, '#fff', 1, `opacity="${f(s.r.b(0.2, 0.6))}"`);
    const spike = (x, y, h, w) => poly([[x - w, y], [x, y - h], [x + w, y]], s.lin([[0, '#f2fcff'], [1, '#6cc4ea']])) + poly([[x, y - h], [x + w, y], [x + w * 0.2, y]], '#3f8fc4', 'opacity="0.55"');
    for (const [x, h, w] of [[1010, 150, 26], [1060, 90, 18], [1500, 120, 22], [1590, 210, 34], [1660, 140, 24], [1740, 250, 38], [1790, 120, 22], [1300, 70, 16]]) b += spike(x, H + 6, h, w);
    b += s.dots(200, { x1: 820, y2: 590, rmin: 1, rmax: 3.4, color: '#fff', amin: 0.4 });
    s.add(G(b, right));
    // Encontro dos dois: risco de luz e vapor.
    const d = `M${seam[0][0]} 0 L${seam[1][0]} ${H}`;
    s.add(L(d, '#fff', 46, `opacity="0.35" ${s.blur(22)}`), L(d, '#fff3d6', 10, `opacity="0.8" ${s.blur(5)}`), L(d, '#fff', 3));
    for (let k = 0; k < 14; k += 1) { const t = s.r(); s.add(C(seam[0][0] + (seam[1][0] - seam[0][0]) * t + s.r.b(-40, 40), H * t, s.r.b(24, 60), '#fff', `opacity="${f(s.r.b(0.06, 0.16))}" ${s.blur(14)}`)); }
    s.finish({ vig: 0.45 });
  },
};
