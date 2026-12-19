// Cenas da Loja, parte B: Reino Antigo, Velho Oeste, Tarde Tranquila, Erro Fatal,
// Álbum de Fotos, Oceano Profundo, Floresta Encantada.
import { W, H, f, C, E, R, P, L, G, T, poly } from './kit.mjs';
import { cloud } from './loja-a.mjs';

export default {
  'reino-antigo': (s) => {
    const hz = 430;
    s.bg([[0, '#17102e'], [0.4, '#4d3266'], [0.62, '#c9794a'], [0.74, '#ffd08a'], [1, '#ffe7b5']]);
    s.add(s.stars(80, { y2: 170, max: 1.2 }));
    s.add(s.glow(980, hz, 620, '#ffd98a', 0.8), s.rays(980, hz, 16, 900, '#fff1c2', 0.16, Math.PI, Math.PI), C(980, hz - 6, 64, '#fff6d6'));
    for (const [x, y, w] of [[420, 150, 420], [1180, 110, 380], [760, 230, 300], [1560, 200, 340]]) s.add(cloud(s, x, y, w, '#ffb37a', `opacity="0.45" ${s.blur(4)}`));
    s.add(s.peaks(hz, 150, 10, '#6b4a80', 'opacity="0.8"'), s.fog(340, 120, '#ffd9a8', 0.3), s.ridge(hz + 4, 20, 8, '#4a3160'));
    // Morro do castelo.
    s.add(P(`M940 ${H} C1100 470 1220 420 1420 408 C1600 400 1720 430 ${W} 460 V${H}Z`, '#2b1b3d'));
    const dk = '#1b1029'; const lit = '#ffd27a';
    const cren = (x, y, w, n) => { let o = ''; const cw = w / (n * 2 - 1); for (let k = 0; k < n; k += 1) o += R(x + k * cw * 2, y - cw, cw, cw + 1, dk); return o; };
    const tower = (x, base, w, h, cone) => { let o = R(x, base - h, w, h, s.lin([[0, '#2a1a3d'], [1, dk]], [0, 0, 1, 0])); o += cone ? poly([[x - w * 0.12, base - h], [x + w / 2, base - h - w * 1.1], [x + w * 1.12, base - h]], '#5a2333') + R(x + w / 2 - 1.5, base - h - w * 1.1 - 26, 3, 28, dk) + P(`M${x + w / 2 + 1.5} ${base - h - w * 1.1 - 26} q14 2 26 -3 q-8 8 0 14 q-12 -2 -26 3Z`, '#d43b3b') : cren(x - 4, base - h, w + 8, Math.max(3, Math.round(w / 16))); o += R(x + w / 2 - 5, base - h + 26, 10, 20, lit, 5) + s.glow(x + w / 2, base - h + 36, 26, '#ffb347', 0.7); if (h > 150) o += R(x + w / 2 - 5, base - h + 86, 10, 20, lit, 5); return o; };
    const bx = 1250; const by = 414;
    s.add(tower(bx + 150, by, 96, 250, false), tower(bx + 170, by - 250, 56, 70, true));
    s.add(R(bx, by - 110, 400, 110, dk), cren(bx, by - 110, 400, 13));
    s.add(tower(bx - 30, by, 64, 180, true), tower(bx + 366, by, 64, 200, true), tower(bx + 90, by, 46, 150, true), tower(bx + 262, by, 46, 160, true));
    s.add(P(`M${bx + 176} ${by} v-52 a24 24 0 0 1 48 0 v52Z`, '#0e0817'), s.glow(bx + 200, by - 20, 60, '#ffb347', 0.75), R(bx + 184, by - 44, 32, 44, s.lin([[0, '#ffd27a'], [1, '#ff9a3d']]), 14));
    for (const x of [bx + 40, bx + 120, bx + 300, bx + 350]) s.add(R(x, by - 70, 8, 16, lit, 4), s.glow(x + 4, by - 62, 18, '#ffb347', 0.6));
    // Estrada até o portão.
    s.add(P(`M${bx + 186} ${by} C1380 470 1180 500 1010 ${H} H1150 C1260 520 1420 480 ${bx + 214} ${by}Z`, '#c99a63', 'opacity="0.55"'));
    // Vila ao pé do morro.
    for (let k = 0; k < 9; k += 1) { const x = 620 + k * 44 + s.r.b(-8, 8); const y = 500 + s.r.b(-8, 14); const w = s.r.b(22, 34); s.add(R(x, y - 16, w, 16, dk), poly([[x - 4, y - 16], [x + w / 2, y - 34], [x + w + 4, y - 16]], '#3a1d2e'), R(x + w / 2 - 3, y - 11, 6, 7, lit), s.glow(x + w / 2, y - 8, 12, '#ffb347', 0.6)); }
    s.add(s.ridge(520, 14, 8, '#20142f'), s.ridge(566, 10, 10, '#150c20'));
    // Estandartes na esquerda.
    const banner = (x, len, c1, c2) => { let o = R(x - 4, -10, 8, 40, '#3a2a18'); o += P(`M${x - 62} 26 h124 v${len} l-62 -44 l-62 44Z`, s.lin([[0, c1], [1, c2]])); o += P(`M${x - 62} 26 h124 v${len} l-62 -44 l-62 44Z`, 'none', 'stroke="#e8c15a" stroke-width="5"'); o += P(`M${x - 30} ${len * 0.5} l8 -30 l10 18 l12 -26 l12 26 l10 -18 l8 30Z`, '#f2cf6b') + R(x - 30, len * 0.5 + 2, 60, 9, '#f2cf6b', 2) + C(x, len * 0.5 - 34, 4, '#fff3c4'); for (let k = 0; k < 5; k += 1) o += R(x - 50 + k * 25, 30, 2, len - 50, '#000', 0, 'opacity="0.1"'); return o; };
    s.add(R(60, 14, 420, 12, '#3a2a18', 6), C(60, 20, 12, '#e8c15a'), C(480, 20, 12, '#e8c15a'), banner(160, 300, '#b3202e', '#6e0f1c'), banner(360, 250, '#1f4fa8', '#122c66'));
    for (let k = 0; k < 14; k += 1) { const x = s.r.b(560, 1300); const y = s.r.b(70, 260); s.add(L(`M${x - 8} ${y} q4 -6 8 0 q4 -6 8 0`, '#2a1a3d', 2, `opacity="${f(s.r.b(0.4, 0.8))}"`)); }
    s.add(s.dots(90, { y1: 120, y2: 580, rmin: 0.8, rmax: 2.6, color: ['#ffe9a8', '#ffd27a'], amin: 0.3, glow: 4 }));
    s.finish({ vig: 0.5 });
  },

  'velho-oeste': (s) => {
    const hz = 430;
    s.bg([[0, '#2c1840'], [0.3, '#8f3348'], [0.52, '#e8703a'], [0.7, '#ffc46b'], [0.72, '#ffe1a0'], [1, '#ffe1a0']]);
    s.add(s.glow(1120, hz - 30, 600, '#fff0b8', 0.85), C(1120, hz - 40, 84, s.lin([[0, '#fffbe0'], [1, '#ffd98a']])));
    for (const [x, y, w] of [[900, 150, 520], [1380, 210, 420], [360, 110, 460], [640, 250, 300]]) s.add(R(x, y, w, 9, s.lin([[0, '#ffb07a', 0], [0.5, '#ffb07a', 0.6], [1, '#ffb07a', 0]], [0, 0, 1, 0]), 5));
    // Mesas e morros-testemunho em camadas.
    const butte = (x, base, w, h, fill, extra = '') => P(`M${x - w * 0.62} ${base} L${x - w * 0.5} ${base - h * 0.34} L${x - w * 0.42} ${base - h * 0.4} L${x - w * 0.38} ${base - h * 0.92} L${x - w * 0.3} ${base - h} L${x + w * 0.3} ${base - h} L${x + w * 0.37} ${base - h * 0.9} L${x + w * 0.42} ${base - h * 0.42} L${x + w * 0.52} ${base - h * 0.32} L${x + w * 0.64} ${base}Z`, fill, extra);
    s.add(butte(300, hz, 300, 150, '#d9785a', 'opacity="0.75"'), butte(620, hz, 150, 190, '#d9785a', 'opacity="0.75"'), butte(1560, hz, 340, 130, '#d9785a', 'opacity="0.75"'), butte(860, hz, 90, 110, '#e08a64', 'opacity="0.6"'));
    s.add(s.fog(330, 130, '#ffd9a0', 0.4));
    s.add(butte(120, hz + 14, 280, 250, '#8a3a2e'), butte(470, hz + 14, 120, 170, '#8a3a2e'), butte(1720, hz + 14, 220, 230, '#8a3a2e'));
    s.add(R(0, hz, W, H - hz, s.lin([[0, '#e59a55'], [0.4, '#b8602f'], [1, '#5a2414']])));
    s.add(E(1120, hz + 30, 420, 40, '#ffe1a0', `opacity="0.6" ${s.blur(20)}`));
    for (let k = 0; k < 40; k += 1) { const y = s.r.b(hz + 6, H); s.add(R(s.r.b(0, W), y, s.r.b(60, 260), 2, '#7a3418', 1, `opacity="${f(s.r.b(0.1, 0.3))}"`)); }
    // Cidadezinha: caixa d'água, saloon, cata-vento.
    const dk = '#3b1810'; const base = hz + 26;
    let town = R(1250, base - 62, 96, 62, dk) + R(1242, base - 96, 112, 36, dk) + R(1262, base - 108, 72, 14, dk) + R(1250, base - 44, 96, 4, '#5a2a1a') + R(1284, base - 30, 28, 30, '#1e0b06') + R(1260, base - 84, 16, 18, '#ffcf70') + R(1320, base - 84, 16, 18, '#ffcf70');
    town += R(1360, base - 50, 70, 50, dk) + poly([[1354, base - 50], [1395, base - 78], [1436, base - 50]], dk) + R(1378, base - 34, 14, 16, '#ffcf70') + R(1446, base - 40, 60, 40, dk) + R(1440, base - 56, 72, 18, dk) + R(1466, base - 28, 14, 14, '#ffcf70');
    town += R(1150, base - 150, 60, 44, dk, 4) + poly([[1146, base - 150], [1180, base - 172], [1214, base - 150]], dk) + L(`M1158 ${base - 106} L1150 ${base} M1202 ${base - 106} L1210 ${base} M1154 ${base - 60} L1206 ${base - 30} M1206 ${base - 60} L1154 ${base - 30}`, dk, 4);
    town += L(`M1560 ${base} L1572 ${base - 150} L1584 ${base} M1564 ${base - 60} H1580 M1567 ${base - 100} H1577`, dk, 4);
    for (let k = 0; k < 8; k += 1) town += T(1572, base - 150, k * 45, poly([[0, 0], [-7, -34], [7, -34]], dk));
    s.add(town, [1268, 1328, 1385, 1473].map((x) => s.glow(x, base - 74 + (x > 1340 ? 46 : 0), 22, '#ffb347', 0.7)).join(''));
    // Cerca e trilho de poeira.
    let fence = ''; for (let x = 560; x < 1100; x += 60) fence += R(x, base - 6, 5, 34, dk) + R(x, base + 2, 62, 4, dk) + R(x, base + 14, 62, 4, dk);
    s.add(G(fence, 'opacity="0.85"'));
    // Dunas da frente e cactos.
    s.add(s.ridge(540, 16, 7, '#4a1c10'), s.ridge(578, 10, 9, '#2c0f08'));
    const cactus = (x, y, h, fill) => { const w = h * 0.13; return L(`M${x} ${y} V${y - h}`, fill, w) + L(`M${x} ${y - h * 0.42} H${x - h * 0.24} V${y - h * 0.72}`, fill, w * 0.8) + L(`M${x} ${y - h * 0.56} H${x + h * 0.22} V${y - h * 0.86}`, fill, w * 0.8) + L(`M${x - w * 0.2} ${y - h * 0.1} V${y - h * 0.94}`, '#000', 1.5, 'opacity="0.25"'); };
    s.add(cactus(170, H + 10, 330, '#1f0a06'), cactus(360, H + 10, 190, '#1f0a06'), cactus(1690, H + 10, 300, '#1f0a06'), cactus(830, 556, 70, '#3a160c'), cactus(1060, 548, 50, '#3a160c'));
    // Bola de feno e pássaros.
    const tumble = (x, y, r) => { let o = ''; for (let k = 0; k < 16; k += 1) o += `<ellipse cx="${x}" cy="${y}" rx="${f(r * s.r.b(0.5, 1))}" ry="${f(r * s.r.b(0.3, 1))}" fill="none" stroke="#3a160c" stroke-width="2" transform="rotate(${f(s.r.b(0, 180))} ${x} ${y})"/>`; return o; };
    s.add(tumble(560, 540, 30), tumble(1400, 560, 20));
    for (const [x, y, sc] of [[700, 150, 1.2], [760, 120, 0.9], [640, 190, 0.8], [1420, 130, 1], [1480, 160, 0.7]]) s.add(L(`M${x - 14 * sc} ${y} q${7 * sc} ${-9 * sc} ${14 * sc} 0 q${7 * sc} ${-9 * sc} ${14 * sc} 0`, '#3b1810', 2.4));
    s.add(s.dots(70, { y1: 380, y2: 600, rmin: 1, rmax: 3, color: '#ffe1a0', amin: 0.2, amax: 0.6, glow: 3 }));
    s.finish({ vig: 0.5 });
  },

  'tarde-tranquila': (s) => {
    s.bg([[0, '#231726'], [1, '#1a1220']]);
    // Janela com a cidade lá fora.
    const wx = 700; const wy = 50; const ww = 860; const wh = 380;
    const wc = s.clip(`<rect x="${wx}" y="${wy}" width="${ww}" height="${wh}"/>`);
    let out = R(wx, wy, ww, wh, s.lin([[0, '#1b2452'], [0.6, '#3b3a7a'], [1, '#7a5a8f']]));
    out += s.glow(wx + 640, wy + 110, 190, '#ffe6c2', 0.5) + C(wx + 640, wy + 110, 40, '#fff1d6');
    out += G(s.skyline(wy + wh - 60, { hmin: 60, hmax: 210, wmin: 50, wmax: 110, fill: '#171a40', win: ['#ffd27a', '#ffb07a', '#9fd3ff'], lit: 0.34, x1: wx, x2: wx + ww }), s.blur(1.6));
    out += s.dots(46, { x1: wx, x2: wx + ww, y1: wy + 150, y2: wy + wh, rmin: 5, rmax: 16, color: ['#ffd27a', '#ff9a7a', '#9fd3ff', '#ffb3d9'], amin: 0.12, amax: 0.4 });
    let rain = ''; for (let k = 0; k < 150; k += 1) { const x = s.r.b(wx, wx + ww); const y = s.r.b(wy, wy + wh); const l = s.r.b(14, 40); rain += L(`M${f(x)} ${f(y)} l${f(-l * 0.18)} ${f(l)}`, '#cfe3ff', 1.3, `opacity="${f(s.r.b(0.15, 0.5))}"`); }
    for (let k = 0; k < 40; k += 1) { const x = s.r.b(wx, wx + ww); const y = s.r.b(wy, wy + wh); rain += E(x, y, 2.4, 3.4, '#e8f1ff', 'opacity="0.55"') + L(`M${f(x)} ${f(y - 3)} v${f(-s.r.b(10, 46))}`, '#e8f1ff', 1, 'opacity="0.2"'); }
    s.add(G(out + rain, wc));
    const fr = '#3a2530';
    s.add(R(wx - 14, wy - 14, ww + 28, 14, fr), R(wx - 14, wy + wh, ww + 28, 22, '#4a303a'), R(wx - 14, wy - 14, 14, wh + 28, fr), R(wx + ww, wy - 14, 14, wh + 28, fr), R(wx + ww / 3 - 4, wy, 8, wh, fr), R(wx + 2 * ww / 3 - 4, wy, 8, wh, fr), R(wx, wy + wh * 0.42, ww, 8, fr));
    // Luzinhas penduradas.
    const sx = wx - 30; let str = `M${sx} ${wy - 6}`; const bulbs = [];
    for (let k = 0; k < 7; k += 1) { const x0 = sx + k * 132; str += ` q66 44 132 0`; bulbs.push([x0 + 44, wy + 16], [x0 + 92, wy + 15]); }
    s.add(L(str, '#120b14', 2), bulbs.map(([x, y], i) => s.glow(x, y + 4, 26, '#ffcf8a', 0.75) + E(x, y + 4, 4.5, 6.5, i % 3 ? '#ffe2a8' : '#ffb07a')).join(''));
    // Cortinas.
    const curtain = (x, w) => { let o = R(x, wy - 24, w, wh + 70, s.lin([[0, '#6b3b4a'], [0.5, '#8a4d5c'], [1, '#5a2f3d']], [0, 0, 1, 0])); for (let k = 1; k < 5; k += 1) o += R(x + k * w / 5, wy - 24, 3, wh + 70, '#000', 0, 'opacity="0.18"'); return o; };
    s.add(curtain(wx - 96, 100), curtain(wx + ww - 4, 100), R(wx - 120, wy - 34, ww + 240, 12, '#2a1a22', 6));
    // Gato e planta no parapeito.
    const cx = wx + 560; const cy = wy + wh;
    s.add(P(`M${cx} ${cy} c-34 0 -40 -34 -30 -60 c4 -12 4 -22 2 -36 l10 12 q10 -4 20 0 l10 -12 c-2 14 -2 24 2 36 c10 26 4 60 -30 60Z`, '#0f0a14'), L(`M${cx + 22} ${cy - 6} q40 4 44 -26 q2 -12 -8 -14`, '#0f0a14', 9));
    s.add(R(wx + 90, cy - 38, 46, 38, '#b0603f', 5), R(wx + 84, cy - 44, 58, 10, '#c9744d', 4));
    for (let k = 0; k < 9; k += 1) s.add(T(wx + 113, cy - 42, -80 + k * 20, P('M0 0 Q14 -34 0 -70 Q-14 -34 0 0Z', k % 2 ? '#3f8f5a' : '#2f7048')));
    // Parede: prateleira e quadro, à esquerda.
    s.add(R(90, 190, 420, 12, '#3a2530', 3), R(110, 202, 8, 30, '#2a1a22'), R(480, 202, 8, 30, '#2a1a22'));
    let bx = 118; for (const [w, h, c] of [[22, 96, '#c9744d'], [18, 80, '#3f6f8f'], [26, 104, '#8a4d5c'], [16, 74, '#d9b25a'], [24, 92, '#4a7a5a'], [20, 84, '#6b4a8a']]) { s.add(R(bx, 190 - h, w, h, c, 2), R(bx + 4, 190 - h + 10, w - 8, 3, '#fff', 0, 'opacity="0.35"')); bx += w + 3; }
    s.add(T(bx + 30, 190, -14, R(-12, -86, 22, 86, '#b3564a', 2)), R(340, 116, 110, 74, '#2a1a22', 3), R(348, 124, 94, 58, s.lin([[0, '#ffb88c'], [1, '#c96a6a']])), C(418, 146, 12, '#fff1d6'), poly([[348, 182], [382, 150], [410, 182]], '#5a3a5c'), poly([[392, 182], [426, 158], [442, 182]], '#6b4a6e'));
    // Mesa.
    s.add(R(0, 478, W, 122, s.lin([[0, '#6b3f2c'], [0.15, '#553021'], [1, '#2a160f']])), R(0, 478, W, 5, '#8a5a3c'));
    for (let k = 0; k < 14; k += 1) s.add(R(s.r.b(0, W), s.r.b(490, 596), s.r.b(120, 480), 1.6, '#2a160f', 1, 'opacity="0.35"'));
    // Luminária e sua luz.
    s.add(poly([[330, 250], [20, 480], [680, 480]], s.lin([[0, '#ffcf8a', 0.42], [1, '#ffcf8a', 0]])), s.glow(330, 300, 300, '#ffb866', 0.38), E(350, 484, 330, 22, '#ffcf8a', `opacity="0.35" ${s.blur(12)}`));
    s.add(E(250, 480, 46, 9, '#1a1016'), L('M250 478 L236 330 L318 250', '#1a1016', 7), C(236, 330, 7, '#3a2530'), P('M290 222 L372 250 L352 300 L270 262Z', '#d9903f'), E(312, 282, 40, 12, '#fff1c9', 'transform="rotate(22 312 282)"'));
    // Toca-discos.
    s.add(R(470, 438, 200, 44, '#3a2530', 6), R(470, 438, 200, 8, '#4a303a', 4), E(556, 438, 78, 15, '#0d0a10'), E(556, 438, 60, 11, '#1c1620'), E(556, 438, 22, 4.4, '#e0703f'), C(556, 438, 2, '#fff'), L('M650 426 L610 436 L596 440', '#c9c2b8', 4), C(650, 426, 7, '#c9c2b8'));
    for (const [x, y, sc] of [[520, 360, 1], [600, 330, 0.8], [472, 320, 0.7]]) s.add(T(x, y, 0, E(0, 12, 7, 5, '#ffd9b0') + R(5, -16, 2.6, 28, '#ffd9b0') + P('M7.6 -16 q14 2 12 16 q-4 -8 -12 -8Z', '#ffd9b0'), sc).replace('<g ', '<g opacity="0.55" '));
    // Caneca com fumaça, caderno e lápis, à direita.
    s.add(R(1240, 430, 70, 56, '#e9dcc9', 8), R(1240, 430, 70, 12, '#fff3e0', 6), E(1275, 436, 28, 5, '#5a3320'), `<path d="M1310 444 q28 4 22 22 q-4 12 -22 10" fill="none" stroke="#e9dcc9" stroke-width="8"/>`);
    for (const dx of [-12, 4, 18]) s.add(L(`M${1275 + dx} 420 q-14 -22 0 -42 q14 -20 0 -44`, '#fff', 5, `opacity="0.22" ${s.blur(4)}`));
    s.add(T(1500, 520, -8, R(-130, -40, 260, 86, '#f2e8d5', 4) + R(-2, -40, 4, 86, '#c9b89a') + [0, 1, 2, 3, 4].map((k) => R(-116, -24 + k * 13, 100, 2, '#9a8a70', 0, 'opacity="0.6"') + R(16, -24 + k * 13, 96, 2, '#9a8a70', 0, 'opacity="0.6"')).join('')), T(1660, 540, 24, R(-70, -5, 120, 10, '#e0b040', 2) + poly([[50, -5], [70, 0], [50, 5]], '#f2d9b0') + R(-70, -5, 14, 10, '#e88a8a', 2)));
    s.add(R(0, 0, W, H, s.lin([[0, '#1b2452', 0.0], [1, '#1b2452', 0.18]], [0, 0, 1, 0])));
    s.finish({ vig: 0.55 });
  },

  'erro-fatal': (s) => {
    s.bg([[0, '#07050f'], [1, '#12061f']]);
    let grid = ''; for (let x = 0; x < W; x += 50) grid += R(x, 0, 1, H, '#ff2bd6', 0, 'opacity="0.07"'); for (let y = 0; y < H; y += 50) grid += R(0, y, W, 1, '#2bf0ff', 0, 'opacity="0.07"');
    s.add(grid, s.glow(420, 420, 520, '#ff2bd6', 0.3), s.glow(1400, 200, 560, '#2bf0ff', 0.26));
    // Janelas de erro em cascata.
    const win = (x, y, w, h, hue) => {
      let o = R(x + 10, y + 12, w, h, '#000', 6, 'opacity="0.5"') + R(x, y, w, h, '#2b2450', 6) + R(x, y, w, 30, s.lin([[0, hue], [1, '#5b2bff']], [0, 0, 1, 0]), 6) + R(x, y + 20, w, 10, '#2b2450');
      o += R(x, y + 20, w, 10, s.lin([[0, hue], [1, '#5b2bff']], [0, 0, 1, 0])) + R(x + w - 26, y + 7, 16, 16, '#ff4d6d', 3) + L(`M${x + w - 22} ${y + 11} l8 8 m0 -8 l-8 8`, '#fff', 2) + R(x + 10, y + 11, w * 0.34, 8, '#fff', 2, 'opacity="0.85"');
      o += poly([[x + 26, y + 104], [x + 56, y + 52], [x + 86, y + 104]], '#ffd23f') + R(x + 53, y + 68, 6, 20, '#1d1830', 2) + C(x + 56, y + 95, 3.6, '#1d1830');
      o += R(x + 106, y + 56, w - 130, 9, '#cfc8ff', 2, 'opacity="0.8"') + R(x + 106, y + 74, (w - 130) * 0.8, 9, '#cfc8ff', 2, 'opacity="0.55"') + R(x + 106, y + 92, (w - 130) * 0.55, 9, '#cfc8ff', 2, 'opacity="0.4"');
      o += R(x + w - 196, y + h - 44, 84, 28, '#2e2750', 4) + R(x + w - 100, y + h - 44, 84, 28, hue, 4) + R(x + w - 176, y + h - 34, 44, 7, '#cfc8ff', 2) + R(x + w - 80, y + h - 34, 44, 7, '#fff', 2);
      return o + R(x, y, w, h, 'none', 6, 'stroke="#fff" stroke-opacity="0.38" stroke-width="1.5"');
    };
    let wins = ''; const N = 10;
    for (let k = 0; k < N; k += 1) { const t = k / (N - 1); wins += G(win(-60 + k * 158, 372 - k * 34 + Math.sin(k * 1.3) * 12, 360, 190, k % 3 === 0 ? '#ff2bd6' : k % 3 === 1 ? '#2bf0ff' : '#b14dff'), `opacity="${f(Math.min(1, 0.45 + t * 0.9))}"`); }
    const gid = s.id('w'); s.defs.push(`<g id="${gid}">${wins}</g>`);
    // Separação de cores: cópias deslocadas em ciano e magenta.
    s.add(`<use href="#${gid}" x="-9" y="0" opacity="0.5" style="mix-blend-mode:screen" filter="url(#${(() => { const i = s.id('h'); s.defs.push(`<filter id="${i}"><feColorMatrix type="matrix" values="0 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 1 0"/></filter>`); return i; })()})"/>`);
    s.add(`<use href="#${gid}" x="9" y="0" opacity="0.5" style="mix-blend-mode:screen" filter="url(#${(() => { const i = s.id('h'); s.defs.push(`<filter id="${i}"><feColorMatrix type="matrix" values="1 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0"/></filter>`); return i; })()})"/>`);
    s.add(`<use href="#${gid}"/>`);
    // Fatias deslocadas (a imagem "rasgada").
    for (let k = 0; k < 7; k += 1) { const y = s.r.b(40, 540); const h = s.r.b(6, 22); const dx = s.r.b(-60, 60); const cp = s.clip(`<rect x="0" y="${f(y)}" width="${W}" height="${f(h)}"/>`); s.add(R(0, y, W, h, '#0b0716'), G(`<use href="#${gid}" x="${f(dx)}"/>`, cp), R(0, y, W, 1.5, k % 2 ? '#2bf0ff' : '#ff2bd6', 0, 'opacity="0.7"')); }
    // Blocos de falha e pixels soltos.
    for (let k = 0; k < 24; k += 1) s.add(R(s.r.b(0, W), s.r.b(0, H), s.r.b(30, 220), s.r.b(2, 7), s.r.pick(['#ff2bd6', '#2bf0ff', '#fff', '#b14dff', '#ffd23f']), 0, `opacity="${f(s.r.b(0.25, 0.85))}"`));
    for (let k = 0; k < 90; k += 1) { const q = s.r.pick([6, 10, 14]); s.add(R(Math.round(s.r.b(0, W) / q) * q, Math.round(s.r.b(0, H) / q) * q, q, q, s.r.pick(['#ff2bd6', '#2bf0ff', '#b14dff', '#1d1830']), 0, `opacity="${f(s.r.b(0.2, 0.7))}"`)); }
    // Linhas de varredura.
    const pid = s.id('p'); s.defs.push(`<pattern id="${pid}" width="4" height="4" patternUnits="userSpaceOnUse"><rect width="4" height="1.4" fill="#000"/></pattern>`);
    s.add(R(0, 0, W, H, `url(#${pid})`, 0, 'opacity="0.28"'));
    s.finish({ vig: 0.55 });
  },

  'album-de-fotos': (s) => {
    s.bg([[0, '#dcc5a2'], [1, '#c2a179']], [0, 0, 1, 1]);
    let fib = ''; for (let k = 0; k < 420; k += 1) { const x = s.r.b(0, W); const y = s.r.b(0, H); fib += L(`M${f(x)} ${f(y)} l${f(s.r.b(-16, 16))} ${f(s.r.b(-5, 5))}`, s.r() < 0.5 ? '#8a6a44' : '#f2e2c4', 1, `opacity="${f(s.r.b(0.1, 0.3))}"`); }
    s.add(fib, s.glow(900, 260, 700, '#fff3d9', 0.5));
    // Lombada de couro à esquerda.
    s.add(R(0, 0, 70, H, s.lin([[0, '#4a2c1a'], [0.7, '#6b4226'], [1, '#3a2012']], [0, 0, 1, 0])), R(70, 0, 10, H, '#000', 0, `opacity="0.25" ${s.blur(6)}`));
    for (let y = 16; y < H; y += 26) s.add(R(52, y, 3, 14, '#e8cf9a', 1.5, 'opacity="0.85"'));
    // Mancha de café e escrita.
    s.add(`<circle cx="930" cy="430" r="66" fill="none" stroke="#7a5230" stroke-width="7" opacity="0.2"/>`, `<circle cx="936" cy="426" r="60" fill="none" stroke="#7a5230" stroke-width="2" opacity="0.2"/>`);
    const scribble = (x, y, w, n, c = '#5a3d24') => { let o = ''; for (let j = 0; j < n; j += 1) { let d = `M${x} ${y + j * 22}`; let cx = x; while (cx < x + w * (j === n - 1 ? 0.6 : 1)) { const st = s.r.b(8, 18); d += ` q${f(st / 2)} ${f(s.r.b(-9, -3))} ${f(st)} 0`; cx += st; if (s.r() < 0.18) { cx += 12; d += ` m12 0`; } } o += L(d, c, 1.8, 'opacity="0.55"'); } return o; };
    s.add(scribble(740, 150, 300, 3), scribble(800, 300, 220, 2));
    // Varal com fotos pequenas.
    s.add(L(`M80 44 Q900 150 ${W} 36`, '#6b4a2a', 2.4));
    const mini = (x, y, rot, c1, c2) => T(x, y, rot, R(-34, 0, 68, 78, '#000', 2, `opacity="0.25" ${s.blur(4)}`) + R(-36, -4, 72, 82, '#fbf6ea', 2) + R(-30, 2, 60, 56, s.lin([[0, c1], [1, c2]])) + R(-5, -14, 10, 24, '#c98a4a', 2) + R(-5, -6, 10, 2, '#7a5230'));
    s.add(mini(640, 104, -5, '#f2b880', '#b0667a'), mini(820, 118, 3, '#9fc7d6', '#6a8fb0'), mini(1000, 118, -3, '#e8d58a', '#b08350'), mini(1170, 106, 6, '#c9d6a8', '#6f9a6a'));
    // Polaroides.
    const scenes = {
      praia: (w, h) => R(0, 0, w, h, s.lin([[0, '#8fd0e8'], [0.55, '#ffe2b0'], [0.56, '#3fa7c9'], [0.78, '#2f86b0'], [0.79, '#f0d79a'], [1, '#e0c080']])) + C(w * 0.72, h * 0.3, h * 0.13, '#fff3b0') + L(`M${w * 0.24} ${h * 0.95} q10 -70 30 -90`, '#5a3d24', 5) + [0, 1, 2, 3, 4].map((k) => T(w * 0.24 + 30, h * 0.95 - 90, -150 + k * 45, P('M0 0 Q28 -12 54 6 Q26 0 0 0Z', '#3f8f5a'))).join(''),
      serra: (w, h) => R(0, 0, w, h, s.lin([[0, '#f7c59f'], [1, '#f2e2c4']])) + poly([[0, h], [w * 0.32, h * 0.3], [w * 0.62, h]], '#7a8fb0') + poly([[w * 0.3, h], [w * 0.68, h * 0.18], [w, h * 0.8], [w, h]], '#5a6f96') + poly([[w * 0.6, h * 0.32], [w * 0.68, h * 0.18], [w * 0.77, h * 0.34], [w * 0.7, h * 0.3], [w * 0.66, h * 0.36]], '#fff') + R(0, h * 0.86, w, h * 0.14, '#4a7a5a'),
      cidade: (w, h) => R(0, 0, w, h, s.lin([[0, '#5a3d7a'], [0.6, '#ff8a6a'], [1, '#ffd08a']])) + C(w * 0.5, h * 0.62, h * 0.2, '#fff0b8') + [0.02, 0.2, 0.36, 0.56, 0.74, 0.88].map((t, i) => R(w * t, h * (0.5 + (i % 3) * 0.1), w * 0.13, h, '#2a1a3d')).join(''),
      lago: (w, h) => R(0, 0, w, h, s.lin([[0, '#bfe3f2'], [0.5, '#e8f5e0'], [0.51, '#6fb0c9'], [1, '#3f86a8']])) + [0.1, 0.24, 0.8, 0.92].map((t) => poly([[w * (t - 0.08), h * 0.5], [w * t, h * 0.16], [w * (t + 0.08), h * 0.5]], '#3f7a5a')).join('') + poly([[w * 0.4, h * 0.72], [w * 0.62, h * 0.72], [w * 0.57, h * 0.8], [w * 0.44, h * 0.8]], '#8a5230') + poly([[w * 0.5, h * 0.72], [w * 0.5, h * 0.48], [w * 0.6, h * 0.7]], '#fff'),
      festa: (w, h) => R(0, 0, w, h, s.lin([[0, '#ffd9e6'], [1, '#ffe9c2']])) + [[0.3, 0.34, '#ff6b8a'], [0.52, 0.24, '#5ab0e8'], [0.72, 0.36, '#ffd23f']].map(([tx, ty, c]) => E(w * tx, h * ty, w * 0.11, h * 0.15, c) + L(`M${w * tx} ${h * (ty + 0.15)} q8 ${h * 0.2} ${w * (0.5 - tx)} ${h * (0.86 - ty)}`, '#7a5230', 1.5)).join('') + R(w * 0.3, h * 0.74, w * 0.4, h * 0.2, '#f2a0b8', 4) + R(w * 0.3, h * 0.74, w * 0.4, h * 0.06, '#fff', 4),
    };
    const polaroid = (x, y, rot, sc, key, tape) => { const w = 180; const h = 168; let o = R(-w / 2 - 10, -14, w + 30, h + 80, '#3a2412', 4, `opacity="0.35" ${s.blur(10)}`) + R(-w / 2 - 14, -14, w + 28, h + 72, s.lin([[0, '#fffdf6'], [1, '#f2ead8']]), 3); const cp = s.clip(`<rect x="${-w / 2}" y="0" width="${w}" height="${h}"/>`); o += G(G(scenes[key](w, h), `transform="translate(${-w / 2} 0)"`) + R(-w / 2, 0, w, h, '#b08350', 0, 'opacity="0.16"') + R(-w / 2, 0, w, h * 0.5, '#fff', 0, 'opacity="0.07"'), cp); o += scribble(-w / 2 + 20, h + 32, w - 60, 1, '#3a2a5a'); if (tape) o += T(0, -14, s.r.b(-8, 8), R(-48, -13, 96, 26, tape, 1, 'opacity="0.78"') + [0, 1, 2, 3, 4, 5].map((k) => R(-44 + k * 16, -13, 6, 26, '#fff', 0, 'opacity="0.25"')).join('')); return T(x, y, rot, o, sc); };
    s.add(polaroid(250, 150, -8, 1.1, 'praia', '#f2a0a0'), polaroid(500, 250, 6, 1, 'serra', '#9fd6c2'), polaroid(1290, 190, -5, 1.05, 'cidade', '#f2d27a'), polaroid(1530, 130, 7, 1.1, 'lago', '#a8c2f2'), polaroid(1650, 330, -9, 0.9, 'festa', '#f2a0c9'));
    // Tira de filme, clipe, selo e flor seca.
    let film = R(-230, -44, 460, 88, '#1c1410', 4); for (let k = 0; k < 15; k += 1) film += R(-222 + k * 30.4, -38, 14, 9, '#dcc5a2', 2) + R(-222 + k * 30.4, 29, 14, 9, '#dcc5a2', 2); for (let k = 0; k < 4; k += 1) film += R(-216 + k * 112, -22, 100, 44, s.lin([[0, ['#c98a4a', '#8fb0c9', '#b08ab0', '#9ab08a'][k]], [1, '#3a2412']]), 2);
    s.add(T(330, 520, -7, film));
    s.add(L('M1420 36 v70 a14 14 0 0 1 -28 0 v-52 a8 8 0 0 1 16 0 v44', '#9aa0a8', 4), T(1130, 470, 8, R(-46, -56, 92, 112, '#f2ead8', 3) + R(-38, -48, 76, 96, '#b3564a', 2) + C(0, -6, 22, '#f2d27a') + R(-22, 26, 44, 6, '#f2ead8')));
    for (let k = 0; k < 7; k += 1) s.add(T(1010, 520, -90 + k * 30 - 90, E(0, -22, 9, 20, k % 2 ? '#d98aa0' : '#e8a8b8', 'opacity="0.9"')));
    s.add(C(1010, 520, 8, '#e8c15a'), L('M1010 528 q-30 50 -80 60', '#6f8a4a', 4), T(960, 572, 30, E(0, 0, 22, 9, '#7a9a54')));
    s.finish({ vig: 0.34, grain: 0.1 });
  },

  'oceano-profundo': (s) => {
    s.bg([[0, '#35cfe0'], [0.22, '#0f8fb5'], [0.6, '#06406b'], [1, '#020c22']]);
    // Luz da superfície.
    s.add(G(s.rays(820, -60, 22, 900, '#dffcff', 0.3, Math.PI * 0.7, Math.PI * 0.15), s.blur(10)), s.glow(820, -40, 520, '#dffcff', 0.55));
    let surf = ''; for (let k = 0; k < 40; k += 1) surf += E(s.r.b(0, W), s.r.b(0, 26), s.r.b(40, 150), s.r.b(2, 6), '#eaffff', `opacity="${f(s.r.b(0.2, 0.6))}"`);
    s.add(G(surf, s.blur(2)));
    // Baleia ao longe.
    s.add(G(P('M560 250 C640 190 860 170 1010 210 C1090 232 1150 250 1200 236 C1230 226 1250 200 1262 180 C1262 214 1250 246 1226 262 C1250 268 1272 286 1280 304 C1250 296 1216 286 1190 278 C1100 310 900 330 740 310 C650 300 590 280 560 250Z', '#0a4a78') + P('M600 268 C700 300 900 318 1120 290 C980 330 760 326 600 268Z', '#3f8fb5', 'opacity="0.5"') + P('M800 300 q30 50 80 54 q-20 -30 -24 -56Z', '#0a4a78') + C(628, 250, 4, '#031a33'), `opacity="0.62" ${s.blur(1.6)}`));
    // Cardume.
    const fish = (x, y, sc, rot, fill) => T(x, y, rot, E(0, 0, 13, 5.5, fill) + poly([[10, 0], [20, -6], [20, 6]], fill), sc);
    for (let k = 0; k < 60; k += 1) { const a = k * 0.42; const rr = 60 + k * 2.6; s.add(fish(1120 + Math.cos(a) * rr * 1.5, 380 + Math.sin(a) * rr * 0.42, s.r.b(0.6, 1.1), (a * 180) / Math.PI + 90, k % 4 ? '#0b2f55' : '#145a8a')); }
    // Águas-vivas.
    const jelly = (x, y, sc, c1, c2) => { let o = s.glow(0, 0, 110, c1, 0.5) + P('M-46 6 C-46 -52 46 -52 46 6 Q34 16 23 6 Q11 16 0 6 Q-11 16 -23 6 Q-34 16 -46 6Z', s.lin([[0, c2, 0.95], [1, c1, 0.75]])) + E(-14, -22, 12, 7, '#fff', 'opacity="0.35"'); for (let k = 0; k < 7; k += 1) { const tx = -36 + k * 12; const len = s.r.b(70, 150); o += L(`M${tx} 8 q${f(s.r.b(-14, 14))} ${f(len / 3)} 0 ${f(len * 0.6)} t0 ${f(len * 0.4)}`, c2, 2.2, 'opacity="0.7"'); } return T(x, y, s.r.b(-12, 12), o, sc); };
    s.add(jelly(420, 250, 1.15, '#ff5fd2', '#ffc2f0'), jelly(250, 400, 0.7, '#8a6bff', '#d6c9ff'), jelly(1560, 220, 1, '#3ee6d0', '#c9fff5'), jelly(1700, 380, 0.65, '#ff5fd2', '#ffc2f0'), jelly(980, 130, 0.5, '#8a6bff', '#d6c9ff'));
    // Fundo do mar: pedras, algas e corais.
    s.add(s.ridge(520, 22, 9, '#052440'), s.ridge(556, 16, 12, '#031628'));
    const kelp = (x, h, c) => { const n = Math.round(h / 50); let d = `M${x} ${H} q24 -25 0 -50`; let o = ''; for (let k = 0; k < n; k += 1) { if (k) d += ' t0 -50'; const side = k % 2 ? -1 : 1; o += T(x + side * 12, H - k * 50 - 25, side * 28, E(side * 17, 0, 19, 6.5, c)); } return L(d, c, 6) + o; };
    s.add(kelp(60, 420, '#0b5a4a'), kelp(150, 300, '#0f7a5a'), kelp(240, 200, '#0b5a4a'), kelp(1740, 400, '#0b5a4a'), kelp(1650, 260, '#0f7a5a'), kelp(1560, 170, '#0b5a4a'));
    const coral = (x, y, len, ang, w, c, d = 5) => { if (d === 0) return C(x, y, w * 1.3, c); const x2 = x + Math.cos(ang) * len; const y2 = y + Math.sin(ang) * len; return L(`M${f(x)} ${f(y)} L${f(x2)} ${f(y2)}`, c, w) + coral(x2, y2, len * 0.74, ang - s.r.b(0.3, 0.6), w * 0.78, c, d - 1) + coral(x2, y2, len * 0.74, ang + s.r.b(0.3, 0.6), w * 0.78, c, d - 1); };
    for (const [x, y, l, c] of [[360, 590, 50, '#ff6f91'], [470, 600, 36, '#ffb347'], [640, 596, 30, '#3ee6d0'], [1180, 598, 30, '#b28cff'], [1330, 594, 44, '#ff6f91'], [1450, 600, 56, '#3ee6d0'], [900, 600, 22, '#ffb347']]) s.add(s.glow(x, y - l * 1.6, l * 2.6, c, 0.3), G(coral(x, y, l, -Math.PI / 2, l * 0.2, c)));
    for (const [x, c] of [[560, '#ff9ed1'], [1260, '#ffd166'], [760, '#8ae6ff']]) { let o = ''; for (let k = 0; k < 9; k += 1) o += L(`M${x} 600 q${f((k - 4) * 9)} -22 ${f((k - 4) * 12)} -46`, c, 5); s.add(o, E(x, 600, 30, 10, '#052440')); }
    // Bolhas e plâncton.
    for (let k = 0; k < 70; k += 1) { const x = s.r.b(0, W); const y = s.r.b(40, 590); const r = s.r.b(2, 11); s.add(`<circle cx="${f(x)}" cy="${f(y)}" r="${f(r)}" fill="#bff6ff" fill-opacity="0.08" stroke="#d6fbff" stroke-opacity="${f(s.r.b(0.25, 0.7))}" stroke-width="1.2"/>`, C(x - r * 0.35, y - r * 0.35, r * 0.22, '#fff', 'opacity="0.8"')); }
    s.add(s.dots(160, { y1: 60, rmin: 0.6, rmax: 2, color: '#c9fbff', amin: 0.2, amax: 0.7 }));
    s.finish({ vig: 0.55 });
  },

  'floresta-encantada': (s) => {
    s.bg([[0, '#0a2a26'], [0.45, '#0f4034'], [1, '#051512']]);
    s.add(s.glow(760, 40, 620, '#b8ffd9', 0.5), G(s.rays(760, -80, 18, 900, '#d6ffe6', 0.22, Math.PI * 0.6, Math.PI * 0.2), s.blur(8)));
    const trunk = (x, w, fill, lean = 0) => { let o = poly([[x - w / 2, H], [x - w * 0.36 + lean, -10], [x + w * 0.36 + lean, -10], [x + w / 2, H]], fill); o += P(`M${x - w / 2} ${H} q${-w * 0.5} -6 ${-w * 0.8} 10 h${w * 0.8}Z M${x + w / 2} ${H} q${w * 0.5} -6 ${w * 0.8} 10 h${-w * 0.8}Z`, fill); const by = s.r.b(120, 300); o += L(`M${x + lean * 0.6} ${by} q${w * 0.9} -40 ${w * 1.6} -110`, fill, w * 0.16) + L(`M${x + lean * 0.5} ${by + 80} q${-w} -30 ${-w * 1.7} -90`, fill, w * 0.13); return o; };
    // Árvores em três planos, com névoa entre eles.
    let far = ''; for (let x = 20; x < W; x += s.r.b(50, 90)) far += trunk(x, s.r.b(14, 26), '#1d5a4a', s.r.b(-12, 12));
    s.add(G(far, 'opacity="0.55"'), s.fog(200, 400, '#9be8c9', 0.16));
    let mid = ''; for (const x of [130, 330, 520, 760, 960, 1150, 1290, 1700]) mid += trunk(x + s.r.b(-20, 20), s.r.b(34, 56), '#0e3a30', s.r.b(-18, 18));
    s.add(mid, s.fog(300, 300, '#7bd389', 0.14));
    // Copas no alto.
    let can = ''; for (let k = 0; k < 44; k += 1) can += C(s.r.b(-40, W + 40), s.r.b(-60, 50), s.r.b(60, 130), k % 3 ? '#062019' : '#0a2e24');
    s.add(can);
    // Árvore-casa à direita.
    const tx = 1440;
    s.add(P(`M${tx - 150} ${H} C${tx - 120} 480 ${tx - 110} 300 ${tx - 96} -10 H${tx + 110} C${tx + 120} 300 ${tx + 130} 470 ${tx + 190} ${H}Z`, s.lin([[0, '#0a251e'], [0.5, '#12382d'], [1, '#07180f']], [0, 0, 1, 0])), P(`M${tx - 150} ${H} q-70 -30 -130 6Z M${tx + 190} ${H} q60 -36 120 4Z`, '#0a251e'));
    for (let k = 0; k < 9; k += 1) s.add(L(`M${tx - 80 + k * 22} ${s.r.b(40, 200)} q${s.r.b(-10, 10)} 120 ${s.r.b(-8, 8)} ${s.r.b(160, 300)}`, '#051510', 3, 'opacity="0.5"'));
    s.add(s.glow(tx + 10, 500, 190, '#ffcf70', 0.6), P(`M${tx - 36} ${H} V494 a46 46 0 0 1 92 0 V${H}Z`, '#3a2412'), P(`M${tx - 28} ${H} V496 a38 38 0 0 1 76 0 V${H}Z`, s.lin([[0, '#ffe29a'], [1, '#ff9a3d']])), R(tx + 8, 458, 4, 142, '#3a2412'), C(tx + 28, 540, 4, '#3a2412'));
    for (const [dx, y, r] of [[-50, 380, 20], [50, 320, 24], [-20, 230, 17], [60, 170, 14]]) s.add(s.glow(tx + dx, y, r * 3.4, '#ffcf70', 0.6), C(tx + dx, y, r + 5, '#2a1a0d'), C(tx + dx, y, r, s.lin([[0, '#fff0b8'], [1, '#ffb347']])), R(tx + dx - 1.5, y - r, 3, r * 2, '#2a1a0d'), R(tx + dx - r, y - 1.5, r * 2, 3, '#2a1a0d'));
    s.add(L(`M${tx - 96} 300 q-60 10 -86 60`, '#0a251e', 12), L(`M${tx - 180} 360 v40`, '#2a1a0d', 2), s.glow(tx - 180, 414, 60, '#ffcf70', 0.8), R(tx - 190, 400, 20, 28, '#ffd98a', 5), R(tx - 193, 396, 26, 6, '#2a1a0d', 2));
    // Árvores da frente (escuras) nas bordas.
    s.add(trunk(40, 150, '#03100c', 20), trunk(1780, 120, '#03100c', -16));
    // Chão, samambaias e cogumelos.
    s.add(s.ridge(566, 14, 10, '#04140f'));
    const fern = (x, y, sc, flip) => { let o = ''; for (let j = 0; j < 5; j += 1) { const a = (-150 + j * 30) * (Math.PI / 180); const len = 70 * sc; const ex = x + Math.cos(a) * len * (flip ? -1 : 1); const ey = y + Math.sin(a) * len; o += L(`M${x} ${y} Q${f((x + ex) / 2)} ${f(ey - 16 * sc)} ${f(ex)} ${f(ey)}`, '#0f5a3c', 3 * sc); for (let k = 1; k < 6; k += 1) { const px = x + (ex - x) * k / 6; const py = y + (ey - y) * k / 6 - 10 * sc * Math.sin(k / 6 * Math.PI); o += E(px, py - 5 * sc, 3 * sc, 9 * sc, '#12704a', `transform="rotate(${f((a * 180) / Math.PI + 90)} ${f(px)} ${f(py)})"`); } } return o; };
    for (const [x, sc, fl] of [[260, 1.3, 0], [640, 1, 1], [880, 0.8, 0], [1120, 1.1, 1], [1660, 1.2, 0]]) s.add(fern(x, 596, sc, fl));
    const shroom = (x, y, sc, c) => s.add(s.glow(x, y - 44 * sc, 90 * sc, c, 0.55), T(x, y, s.r.b(-8, 8), P('M-7 0 Q-9 -26 -5 -40 H5 Q9 -26 7 0Z', '#e8fff2') + P('M-34 -38 C-34 -74 34 -74 34 -38 Q0 -28 -34 -38Z', c) + E(0, -38, 34, 7, '#fff', 'opacity="0.35"') + C(-14, -54, 4.5, '#fff', 'opacity="0.85"') + C(8, -60, 3.4, '#fff', 'opacity="0.85"') + C(18, -47, 2.8, '#fff', 'opacity="0.85"'), sc));
    for (const [x, y, sc, c] of [[360, 592, 1.5, '#3ef0d0'], [420, 596, 0.9, '#3ef0d0'], [470, 590, 1.1, '#ff7ad9'], [770, 596, 0.7, '#b6ff5a'], [1010, 594, 0.8, '#3ef0d0'], [1210, 596, 1.2, '#ff7ad9'], [1270, 592, 0.8, '#b6ff5a'], [1690, 590, 1.3, '#3ef0d0'], [190, 596, 0.8, '#b6ff5a']]) shroom(x, y, sc, c);
    // Vaga-lumes.
    s.add(s.dots(170, { y1: 60, y2: 580, rmin: 1.2, rmax: 3.4, color: ['#e9ff8a', '#b6ff5a', '#fff7b0'], amin: 0.4, glow: 4.5 }));
    s.finish({ vig: 0.6 });
  },
};
