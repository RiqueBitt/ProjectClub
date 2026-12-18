// Cenas da Loja, parte D: Operação Tática, Arte de Rua, Galeria, Cidade Sombria,
// Nostalgia, Fonte Mania.
import { W, H, f, C, E, R, P, L, G, T, poly } from './kit.mjs';
import { cloud } from './loja-a.mjs';

export default {
  'operacao-tatica': (s) => {
    s.bg([[0, '#0c120a'], [0.5, '#1a2412'], [1, '#0a0f08']], [0, 0, 1, 1]);
    s.add(s.glow(1400, 300, 620, '#6bd35a', 0.2), s.glow(300, 520, 420, '#d4c35a', 0.12));
    // Curvas de nível (mapa).
    const blob = (cx, cy, r, wob, n = 40) => { const ph = s.r.b(0, 6); const pts = []; for (let k = 0; k < n; k += 1) { const a = (k / n) * 2 * Math.PI; const rr = r * (1 + wob * Math.sin(a * 3 + ph) + wob * 0.6 * Math.sin(a * 5 + ph * 2)); pts.push([cx + Math.cos(a) * rr * 1.5, cy + Math.sin(a) * rr]); } return `M${pts.map((p) => `${f(p[0])} ${f(p[1])}`).join(' L')}Z`; };
    for (const [cx, cy] of [[520, 200], [1050, 430], [820, 90], [230, 470], [1620, 110]]) for (let k = 1; k < 7; k += 1) s.add(`<path d="${blob(cx, cy, k * 32, 0.12)}" fill="none" stroke="#8fa35a" stroke-width="1.4" opacity="${f(0.34 - k * 0.035)}"/>`);
    // Grade com marcações.
    for (let x = 0; x < W; x += 100) s.add(R(x, 0, 1, H, '#d4c35a', 0, 'opacity="0.09"'));
    for (let y = 0; y < H; y += 100) s.add(R(0, y, W, 1, '#d4c35a', 0, 'opacity="0.09"'));
    for (let x = 100; x < W; x += 100) for (let y = 100; y < H; y += 100) s.add(L(`M${x - 5} ${y} h10 M${x} ${y - 5} v10`, '#d4c35a', 1.4, 'opacity="0.4"'));
    // Painel de camuflagem à esquerda.
    const cp = s.clip('<polygon points="0,0 300,0 180,600 0,600"/>');
    let camo = R(0, 0, 320, H, '#3d4a2a'); for (let k = 0; k < 46; k += 1) camo += `<path d="${blob(s.r.b(-20, 300), s.r.b(0, H), s.r.b(18, 46), 0.3, 18)}" fill="${s.r.pick(['#232b17', '#56633a', '#7a7a4a', '#1a2010'])}"/>`;
    s.add(G(camo + R(0, 0, 320, H, s.lin([[0, '#000', 0.1], [1, '#000', 0.55]], [0, 0, 1, 0])), cp));
    const hz = s.clip('<polygon points="300,0 330,0 210,600 180,600"/>');
    let stripes = R(150, 0, 220, H, '#d4c35a'); for (let y = -40; y < H + 40; y += 44) stripes += poly([[150, y], [370, y - 60], [370, y - 38], [150, y + 22]], '#14180c');
    s.add(G(stripes, hz));
    // Rota tracejada com pontos.
    const route = 'M360 500 C520 420 600 470 760 380 S980 300 1100 340 S1260 320 1330 300';
    s.add(L(route, '#d4c35a', 3, 'stroke-dasharray="14 12" opacity="0.9"'));
    for (const [x, y] of [[360, 500], [760, 380], [1100, 340]]) s.add(s.glow(x, y, 26, '#d4c35a', 0.6), poly([[x, y - 11], [x + 11, y], [x, y + 11], [x - 11, y]], '#14180c', 'stroke="#d4c35a" stroke-width="3"'));
    // Helicópteros.
    const heli = (x, y, sc) => T(x, y, -4, E(0, 0, 34, 15, '#0a0f08') + P('M24 -6 L92 -12 L96 -4 L24 6Z', '#0a0f08') + R(88, -26, 5, 22, '#0a0f08') + R(-70, -24, 150, 3, '#0a0f08', 1.5, 'opacity="0.8"') + R(-3, -24, 6, 12, '#0a0f08') + L('M-24 22 H26 M-14 14 v8 M14 14 v8', '#0a0f08', 3) + E(-14, -3, 12, 7, '#6bd35a', 'opacity="0.5"'), sc);
    s.add(heli(560, 150, 1), heli(700, 220, 0.65));
    // Radar.
    const rx = 1400; const ry = 300; const rr = 214;
    s.add(C(rx, ry, rr + 22, '#0a0f08'), `<circle cx="${rx}" cy="${ry}" r="${rr + 22}" fill="none" stroke="#d4c35a" stroke-width="3"/>`, C(rx, ry, rr, s.rad([[0, '#1f3a1a'], [1, '#0a140a']])));
    for (let k = 0; k < 72; k += 1) { const a = (k / 72) * 2 * Math.PI; const l = k % 6 ? 6 : 14; s.add(L(`M${f(rx + Math.cos(a) * (rr + 4))} ${f(ry + Math.sin(a) * (rr + 4))} L${f(rx + Math.cos(a) * (rr + 4 + l))} ${f(ry + Math.sin(a) * (rr + 4 + l))}`, '#d4c35a', k % 6 ? 1.4 : 2.6, 'opacity="0.85"')); }
    for (const r of [52, 104, 158, 212]) s.add(`<circle cx="${rx}" cy="${ry}" r="${r}" fill="none" stroke="#6bd35a" stroke-width="1.6" opacity="0.6"/>`);
    s.add(L(`M${rx - rr} ${ry} H${rx + rr} M${rx} ${ry - rr} V${ry + rr}`, '#6bd35a', 1.4, 'opacity="0.5"'));
    const rc = s.clip(`<circle cx="${rx}" cy="${ry}" r="${rr}"/>`); let sweep = '';
    for (let k = 0; k < 26; k += 1) { const a1 = -0.5 - k * 0.05; const a2 = a1 - 0.055; sweep += poly([[rx, ry], [rx + Math.cos(a1) * rr * 1.1, ry + Math.sin(a1) * rr * 1.1], [rx + Math.cos(a2) * rr * 1.1, ry + Math.sin(a2) * rr * 1.1]], '#7dff6b', `opacity="${f(0.5 * (1 - k / 26))}"`); }
    s.add(G(sweep, rc), L(`M${rx} ${ry} L${f(rx + Math.cos(-0.5) * rr)} ${f(ry + Math.sin(-0.5) * rr)}`, '#c9ffbf', 3));
    for (const [dx, dy, c] of [[90, -60, '#7dff6b'], [-70, 80, '#7dff6b'], [40, 130, '#7dff6b'], [-120, -90, '#ff5a4a'], [150, 40, '#7dff6b']]) s.add(s.glow(rx + dx, ry + dy, 22, c, 0.9), C(rx + dx, ry + dy, 5, c), `<circle cx="${rx + dx}" cy="${ry + dy}" r="12" fill="none" stroke="${c}" stroke-width="1.4" opacity="0.6"/>`);
    s.add(C(rx, ry, rr, s.lin([[0, '#fff', 0.1], [0.5, '#fff', 0]], [0, 0, 1, 1])));
    // Mira.
    const mx = 980; const my = 190;
    s.add(`<circle cx="${mx}" cy="${my}" r="56" fill="none" stroke="#d4c35a" stroke-width="3"/>`, `<circle cx="${mx}" cy="${my}" r="30" fill="none" stroke="#d4c35a" stroke-width="1.6" opacity="0.7"/>`, L(`M${mx - 80} ${my} h50 M${mx + 30} ${my} h50 M${mx} ${my - 80} v50 M${mx} ${my + 30} v50`, '#d4c35a', 3), C(mx, my, 4, '#ff5a4a'), s.glow(mx, my, 20, '#ff5a4a', 0.8));
    // Cantoneiras e barras de leitura.
    const brk = (x, y, sx, sy) => L(`M${x} ${y + 40 * sy} V${y} H${x + 40 * sx}`, '#d4c35a', 4);
    s.add(brk(360, 26, 1, 1), brk(W - 26, 26, -1, 1), brk(360, H - 26, 1, -1), brk(W - 26, H - 26, -1, -1));
    for (let k = 0; k < 5; k += 1) s.add(R(400, 60 + k * 16, s.r.b(60, 170), 6, '#d4c35a', 3, `opacity="${f(0.75 - k * 0.1)}"`));
    for (let k = 0; k < 7; k += 1) s.add(R(1700 + k * 9, 560 - k * 6, 5, 10 + k * 6, k < 5 ? '#6bd35a' : '#3a4a2a', 1));
    for (let x = 420; x < 1150; x += 18) s.add(R(x, 560, 1.6, (x - 420) % 90 ? 8 : 18, '#d4c35a', 0, 'opacity="0.7"'));
    const pid = s.id('p'); s.defs.push(`<pattern id="${pid}" width="4" height="4" patternUnits="userSpaceOnUse"><rect width="4" height="1.2" fill="#000"/></pattern>`);
    s.add(R(0, 0, W, H, `url(#${pid})`, 0, 'opacity="0.2"'));
    s.finish({ vig: 0.55 });
  },

  'arte-de-rua': (s) => {
    s.bg([[0, '#3a2420'], [1, '#22140f']]);
    // Tijolos.
    let br = ''; const bh = 30; const bw = 76;
    for (let j = 0; j * bh < 500; j += 1) for (let i = -1; i * bw < W; i += 1) { const x = i * bw + (j % 2 ? bw / 2 : 0); const t = s.r(); br += R(x + 2, j * bh + 2, bw - 4, bh - 4, t < 0.2 ? '#6b3a2e' : t < 0.6 ? '#7a4434' : t < 0.85 ? '#8a5040' : '#5a3026', 2); }
    s.add(R(0, 0, W, 500, '#2a1814'), br, R(0, 0, W, 500, s.lin([[0, '#000', 0.35], [0.4, '#000', 0], [1, '#000', 0.4]])), s.glow(1500, 60, 620, '#ffe2a8', 0.3));
    // Névoa de spray no fundo.
    for (const [x, y, r, c] of [[380, 250, 300, '#ff2bd6'], [640, 300, 220, '#00e5ff'], [1380, 270, 320, '#39ff14'], [1120, 200, 180, '#ffe45e']]) s.add(C(x, y, r, c, `opacity="0.2" ${s.blur(50)}`));
    // Peça de grafite à esquerda: formas-bolha com contorno, brilho e sombra.
    const bubble = (d, fill, tx = 0, ty = 0) => G(P(d, '#0b0b12', 'transform="translate(12 14)"') + P(d, fill, 'stroke="#0b0b12" stroke-width="12" stroke-linejoin="round"') + `<path d="${d}" fill="none" stroke="#fff" stroke-width="3" stroke-linejoin="round" opacity="0.5" transform="translate(-5 -5)"/>`, `transform="translate(${tx} ${ty})"`);
    s.add(bubble('M270 380 C150 300 120 230 170 190 C210 160 250 180 270 220 C290 180 330 160 370 190 C420 230 390 300 270 380Z', s.lin([[0, '#ff5fd2'], [1, '#b0109a']])));
    const st5 = (cx, cy, r) => { let d = ''; for (let k = 0; k < 10; k += 1) { const a = -Math.PI / 2 + k * Math.PI / 5; const rr = k % 2 ? r * 0.5 : r; d += `${k ? 'L' : 'M'}${f(cx + Math.cos(a) * rr)} ${f(cy + Math.sin(a) * rr)} `; } return `${d}Z`; };
    s.add(bubble(st5(500, 280, 110), s.lin([[0, '#5af0ff'], [1, '#0a8fb0']])));
    s.add(bubble('M690 150 L610 300 L668 300 L630 400 L760 250 L700 250 L740 150Z', s.lin([[0, '#ffe45e'], [1, '#ff9a1f']])));
    for (const [x, y, w, h] of [[200, 214, 30, 12], [476, 236, 26, 10], [690, 180, 20, 9]]) s.add(E(x, y, w, h, '#fff', 'opacity="0.7" transform="rotate(-20 ' + x + ' ' + y + ')"'));
    // Coroa e setas.
    s.add(P('M300 130 l14 -70 l40 44 l34 -62 l34 62 l40 -44 l14 70Z', '#39ff14', 'stroke="#0b0b12" stroke-width="9" stroke-linejoin="round"'), [314, 388, 462].map((x, i) => C(x, 58 - (i === 1 ? 18 : 0), 9, '#fff')).join(''));
    s.add(P('M760 250 q70 -60 150 -30 l-10 -34 l76 60 l-90 30 l8 -30 q-60 -14 -110 30Z', '#ff2bd6', 'stroke="#0b0b12" stroke-width="8" stroke-linejoin="round"'));
    // Estrelas de estêncil.
    const star = (x, y, r, c, rot = 0) => { let d = ''; for (let k = 0; k < 10; k += 1) { const a = -Math.PI / 2 + k * Math.PI / 5; const rr = k % 2 ? r * 0.42 : r; d += `${k ? 'L' : 'M'}${f(Math.cos(a) * rr)} ${f(Math.sin(a) * rr)} `; } return T(x, y, rot, P(`${d}Z`, c)); };
    s.add(star(920, 120, 30, '#fff', 12), star(1010, 180, 18, '#39ff14', -10), star(880, 390, 22, '#00e5ff', 20), star(1100, 100, 14, '#ffe45e', 0), star(100, 110, 22, '#ffe45e', -14));
    // Mancha verde e tinta escorrendo, à direita.
    let spl = ''; for (let k = 0; k < 16; k += 1) { const a = (k / 16) * 2 * Math.PI; const rr = s.r.b(120, 200); spl += `${k ? 'L' : 'M'}${f(1400 + Math.cos(a) * rr * 1.25)} ${f(250 + Math.sin(a) * rr * 0.8)} `; }
    s.add(G(P(`${spl}Z`, '#39ff14', 'stroke="#39ff14" stroke-width="40" stroke-linejoin="round"'), s.blur(2)), E(1360, 210, 90, 40, '#c9ffbf', 'opacity="0.35"'));
    for (const [x, len, w] of [[1260, 150, 14], [1320, 220, 18], [1400, 120, 12], [1470, 250, 20], [1540, 170, 14]]) s.add(R(x, 300, w, len, '#39ff14', w / 2), C(x + w / 2, 300 + len, w * 0.75, '#39ff14'));
    s.add(P('M1330 206 v34 M1450 206 v34 M1310 270 q80 70 160 0', 'none', 'stroke="#0b0b12" stroke-width="14" stroke-linejoin="round" stroke-linecap="round"'));
    // Escorridos do alto.
    for (let k = 0; k < 26; k += 1) { const x = s.r.b(0, W); const len = s.r.b(30, 160); const w = s.r.b(6, 16); const c = s.r.pick(['#39ff14', '#ff2bd6', '#00e5ff', '#ffe45e']); s.add(R(x, -10, w, len, c, w / 2), C(x + w / 2, len - 10, w * 0.7, c)); }
    // Respingos.
    for (let k = 0; k < 120; k += 1) s.add(C(s.r.b(0, W), s.r.b(0, 480), s.r.b(1.4, 7), s.r.pick(['#39ff14', '#ff2bd6', '#00e5ff', '#ffe45e', '#fff']), `opacity="${f(s.r.b(0.5, 1))}"`));
    // Calçada.
    s.add(R(0, 500, W, 100, s.lin([[0, '#4a4a52'], [1, '#22222a']])), R(0, 500, W, 6, '#6a6a74'));
    for (let x = 0; x < W; x += 220) s.add(R(x, 506, 3, 94, '#1a1a20', 0, 'opacity="0.6"'));
    for (const [x, c] of [[380, '#ff2bd6'], [1400, '#39ff14'], [640, '#00e5ff']]) s.add(E(x, 520, 200, 18, c, `opacity="0.22" ${s.blur(14)}`));
    // Latas de spray.
    const can = (x, y, sc, c, rot = 0) => T(x, y, rot, E(0, 4, 40, 8, '#000', `opacity="0.4" ${s.blur(5)}`) + R(-28, -120, 56, 120, s.lin([[0, '#1a1a20'], [0.3, c], [0.7, c], [1, '#1a1a20']], [0, 0, 1, 0]), 6) + R(-28, -92, 56, 36, '#fff', 0, 'opacity="0.85"') + R(-20, -84, 30, 6, '#0b0b12', 3) + R(-20, -72, 40, 6, '#0b0b12', 3, 'opacity="0.5"') + P('M-28 -120 q28 -22 56 0Z', '#c9c9d2') + R(-10, -146, 20, 22, '#e9e9f0', 4) + R(8, -140, 8, 6, '#0b0b12'), sc);
    s.add(can(1620, 590, 1.25, '#39ff14'), can(1720, 596, 1, '#ff2bd6'), can(1150, 584, 0.9, '#00e5ff', 90), can(90, 590, 1.1, '#ffe45e'));
    s.finish({ vig: 0.55 });
  },

  galeria: (s) => {
    s.bg([[0, '#f3eee5'], [0.78, '#e4dccd'], [0.781, '#cbbfa8'], [1, '#a8987c']]);
    // Veios do mármore.
    for (let k = 0; k < 26; k += 1) { let x = s.r.b(-100, W); let y = s.r.b(0, 440); let d = `M${f(x)} ${f(y)}`; for (let j = 0; j < 6; j += 1) { x += s.r.b(60, 170); y += s.r.b(-46, 46); d += ` T${f(x)} ${f(y)}`; } s.add(L(d, k % 5 ? '#b9ae9c' : '#c9a24a', s.r.b(0.8, 2.4), `opacity="${f(s.r.b(0.18, 0.45))}"`)); }
    // Rodapé e moldura da parede.
    s.add(R(0, 380, W, 6, '#c9bfae'), R(0, 392, W, 2, '#fff', 0, 'opacity="0.7"'), R(0, 452, W, 16, s.lin([[0, '#f6f1e8'], [1, '#c9bfae']])));
    for (let x = 60; x < W; x += 290) s.add(R(x, 402, 230, 40, 'none', 2, 'stroke="#c9bfae" stroke-width="3"'));
    // Trilho de luz e focos.
    s.add(R(0, 20, W, 8, '#3a3630'));
    const frame = (x, y, w, h, art) => { const cp = s.clip(`<rect x="${x}" y="${y}" width="${w}" height="${h}"/>`); return R(x - 22, y - 14, w + 56, h + 56, '#5a4a30', 4, `opacity="0.3" ${s.blur(12)}`) + R(x - 26, y - 26, w + 52, h + 52, s.lin([[0, '#f2dc9a'], [0.5, '#b8955a'], [1, '#7a5a28']], [0, 0, 1, 1]), 3) + R(x - 16, y - 16, w + 32, h + 32, s.lin([[0, '#7a5a28'], [1, '#e8cf8a']], [0, 0, 1, 1]), 2) + R(x - 8, y - 8, w + 16, h + 16, '#f6f1e8') + G(art(x, y, w, h), cp) + R(x, y, w, h, s.lin([[0, '#fff', 0.14], [0.5, '#fff', 0]], [0, 0, 1, 1])) + R(x + w / 2 - 30, y + h + 44, 60, 16, '#e8cf8a', 2) + R(x + w / 2 - 20, y + h + 50, 40, 3, '#7a5a28', 1, 'opacity="0.6"'); };
    const spot = (x, y2, w2) => { s.add(R(x - 3, 28, 6, 18, '#3a3630'), T(x, 50, 0, P('M-14 0 h28 l8 26 h-44Z', '#2a2620')), poly([[x - 16, 76], [x + 16, 76], [x + w2, y2], [x - w2, y2]], s.lin([[0, '#fff8e0', 0.5], [1, '#fff8e0', 0]])), s.glow(x, 78, 30, '#fff3c4', 0.9)); };
    const land = (x, y, w, h) => R(x, y, w, h, s.lin([[0, '#f7c59f'], [0.5, '#ffe2b8'], [0.7, '#9fc7d6']])) + C(x + w * 0.7, y + h * 0.36, h * 0.12, '#fff3c4') + poly([[x, y + h * 0.72], [x + w * 0.3, y + h * 0.36], [x + w * 0.56, y + h * 0.72]], '#6f86a8') + poly([[x + w * 0.34, y + h * 0.72], [x + w * 0.66, y + h * 0.44], [x + w, y + h * 0.72]], '#55698a') + R(x, y + h * 0.72, w, h * 0.28, s.lin([[0, '#4f8a6a'], [1, '#2f5a48']])) + L(`M${x} ${y + h * 0.84} q${w * 0.3} -14 ${w * 0.5} 0 t${w * 0.5} 0`, '#8fd0e8', 6);
    const abs1 = (x, y, w, h) => R(x, y, w, h, '#f2ead8') + C(x + w * 0.38, y + h * 0.4, w * 0.3, '#d9483b') + C(x + w * 0.64, y + h * 0.6, w * 0.24, '#f2b134', 'opacity="0.92"') + R(x + w * 0.1, y + h * 0.76, w * 0.8, h * 0.08, '#1f3a5f') + L(`M${x + w * 0.1} ${y + h * 0.14} L${x + w * 0.9} ${y + h * 0.3}`, '#1a1a1a', 3);
    const abs2 = (x, y, w, h) => R(x, y, w, h, '#1f3a5f') + R(x, y, w, h * 0.42, '#e8793a') + R(x, y + h * 0.42, w, h * 0.06, '#f2ead8') + C(x + w * 0.5, y + h * 0.26, w * 0.2, '#f6d27a') + poly([[x + w * 0.2, y + h], [x + w * 0.5, y + h * 0.56], [x + w * 0.8, y + h]], '#12233f');
    const abs3 = (x, y, w, h) => R(x, y, w, h, '#efe6d2') + [0, 1, 2, 3].map((k) => R(x + w * (0.08 + k * 0.23), y + h * (0.12 + (k % 2) * 0.1), w * 0.17, h * (0.7 - (k % 2) * 0.2), ['#2f6f5a', '#d9483b', '#f2b134', '#1f3a5f'][k])).join('') + L(`M${x + w * 0.05} ${y + h * 0.9} H${x + w * 0.95}`, '#1a1a1a', 4);
    spot(310, 400, 230); spot(590, 380, 120); spot(1270, 400, 140); spot(1570, 400, 220);
    s.add(frame(170, 130, 280, 180, land), frame(540, 170, 110, 130, abs1), frame(1200, 110, 140, 210, abs2), frame(1440, 130, 260, 170, abs3));
    // Coluna com vaso dourado, ao centro (bem leve).
    s.add(G(R(866, 300, 68, 170, s.lin([[0, '#d6ccb9'], [0.4, '#fff'], [1, '#c2b7a2']], [0, 0, 1, 0])) + R(852, 288, 96, 14, '#e9e1d2', 3) + R(852, 456, 96, 14, '#e9e1d2', 3) + [0, 1, 2, 3].map((k) => R(876 + k * 14, 304, 3, 150, '#b9ae9c', 0, 'opacity="0.6"')).join('') + P('M878 288 q-20 -50 12 -70 q-6 -16 4 -22 h12 q10 6 4 22 q32 20 12 70Z', s.lin([[0, '#f6dc94'], [0.5, '#c9a24a'], [1, '#7a5a22']], [0, 0, 1, 0])) + E(900, 196, 14, 4, '#7a5a22'), 'opacity="0.9"'));
    // Piso polido.
    s.add(R(0, 468, W, 132, s.lin([[0, '#d9cdb6'], [1, '#8f8068']])));
    for (let k = -12; k <= 12; k += 1) s.add(L(`M${900 + k * 90} 468 L${900 + k * 250} ${H}`, '#7a6c54', 1.6, 'opacity="0.35"'));
    for (const y of [490, 520, 562]) s.add(R(0, y, W, 1.6, '#7a6c54', 0, 'opacity="0.35"'));
    for (const [x, w] of [[310, 300], [1570, 300], [1270, 170], [595, 140], [900, 110]]) s.add(E(x, 500, w / 2, 24, '#fff', `opacity="0.4" ${s.blur(14)}`));
    // Banco e cordões de veludo.
    s.add(R(760, 520, 280, 20, '#3a2a22', 6), R(780, 540, 14, 44, '#2a1e18'), R(1006, 540, 14, 44, '#2a1e18'), E(900, 588, 170, 10, '#000', `opacity="0.25" ${s.blur(6)}`));
    const post = (x) => E(x, 592, 26, 6, '#7a5a22') + R(x - 5, 490, 10, 102, s.lin([[0, '#7a5a22'], [0.4, '#f6dc94'], [1, '#7a5a22']], [0, 0, 1, 0])) + C(x, 484, 10, '#e8cf8a');
    const rope = (x1, x2) => `<path d="M${x1} 498 Q${(x1 + x2) / 2} 560 ${x2} 498" fill="none" stroke="#9a1f2e" stroke-width="9" stroke-linecap="round"/><path d="M${x1} 496 Q${(x1 + x2) / 2} 556 ${x2} 496" fill="none" stroke="#d94a5a" stroke-width="2.5" opacity="0.6"/>`;
    s.add(rope(120, 330), rope(330, 540), rope(1260, 1470), rope(1470, 1680), post(120), post(330), post(540), post(1260), post(1470), post(1680));
    s.add(s.dots(60, { y1: 60, y2: 440, rmin: 1, rmax: 2.6, color: ['#e8cf8a', '#c9a24a'], amin: 0.3, amax: 0.8 }));
    s.finish({ vig: 0.3, grain: 0.07 });
  },

  'cidade-sombria': (s) => {
    s.bg([[0, '#08080a'], [0.6, '#232327'], [1, '#101012']]);
    s.add(s.glow(520, 120, 300, '#fff', 0.14), C(520, 120, 46, '#c9c9cf', 'opacity="0.55"'));
    for (const [x, y, w] of [[480, 120, 420], [900, 80, 380], [200, 180, 320], [1350, 110, 420]]) s.add(cloud(s, x, y, w, '#17171a', `opacity="0.85" ${s.blur(5)}`));
    s.add(G(s.skyline(450, { hmin: 80, hmax: 260, wmin: 40, wmax: 100, fill: '#2c2c31', win: '#8a8a92', lit: 0.1 }), 'opacity="0.7"'), s.fog(300, 200, '#9a9aa4', 0.18));
    s.add(s.skyline(470, { hmin: 90, hmax: 330, wmin: 70, wmax: 150, fill: '#151518', win: ['#f2f2f2', '#b9b9c2'], lit: 0.12, x1: 300, x2: 1250 }));
    // Prédio da frente à esquerda, com escada de incêndio.
    s.add(R(0, 0, 330, 520, '#0c0c0e'), R(326, 0, 4, 520, '#2a2a2f'));
    for (let j = 0; j < 5; j += 1) for (let i = 0; i < 3; i += 1) { const x = 36 + i * 96; const y = 40 + j * 96; const on = (i + j * 2) % 4 === 0; s.add(R(x, y, 56, 68, on ? '#e9e9ec' : '#1a1a1e'), on ? s.glow(x + 28, y + 34, 70, '#fff', 0.35) : '', R(x + 26, y, 4, 68, '#0c0c0e'), R(x, y + 32, 56, 4, '#0c0c0e'), R(x - 6, y + 68, 68, 6, '#242428')); }
    for (let j = 0; j < 4; j += 1) { const y = 118 + j * 96; s.add(R(230, y, 130, 5, '#3a3a40'), R(230, y - 30, 130, 3, '#3a3a40'), [...Array(8)].map((_, k) => R(232 + k * 18, y - 30, 2.4, 30, '#3a3a40')).join(''), L(`M350 ${y} L250 ${y + 96}`, '#3a3a40', 4), [...Array(6)].map((_, k) => L(`M${340 - k * 17} ${y + 10 + k * 16} h-18`, '#3a3a40', 2.4)).join('')); }
    // Letreiro vertical.
    s.add(R(1160, 110, 54, 230, '#0c0c0e'), `<rect x="1166" y="116" width="42" height="218" fill="none" stroke="#f2f2f2" stroke-width="2.5"/>`, [0, 1, 2, 3, 4].map((k) => R(1176, 130 + k * 40, 22, 26, 'none', 2, 'stroke="#f2f2f2" stroke-width="3"')).join(''), s.glow(1187, 225, 150, '#fff', 0.22));
    // Rua molhada.
    s.add(R(0, 470, W, 130, s.lin([[0, '#1c1c20'], [1, '#050506']])), R(0, 470, W, 3, '#4a4a52'));
    let refl = ''; for (let k = 0; k < 50; k += 1) refl += R(s.r.b(300, W), 474, s.r.b(6, 30), s.r.b(30, 120), '#fff', 0, `opacity="${f(s.r.b(0.03, 0.14))}"`);
    s.add(G(refl, s.blur(4)));
    for (let k = 0; k < 30; k += 1) s.add(R(s.r.b(0, W), s.r.b(480, 598), s.r.b(60, 280), 1.4, '#fff', 0, `opacity="${f(s.r.b(0.05, 0.2))}"`));
    // Carro ao longe: dois faróis.
    s.add(s.glow(820, 470, 80, '#fff', 0.7), C(800, 468, 6, '#fff'), C(840, 468, 6, '#fff'), E(820, 520, 60, 46, '#fff', `opacity="0.2" ${s.blur(14)}`));
    // Poste e cone de luz.
    const lx = 1420;
    s.add(poly([[lx - 60, 96], [lx - 18, 96], [lx + 250, 520], [lx - 330, 520]], s.lin([[0, '#fff', 0.42], [1, '#fff', 0.02]])), E(lx - 40, 520, 290, 30, '#fff', `opacity="0.3" ${s.blur(12)}`));
    s.add(R(lx + 40, 70, 9, 460, '#060607'), `<path d="M${lx + 44} 76 q0 -36 -40 -36 h-30" fill="none" stroke="#060607" stroke-width="8"/>`, P(`M${lx - 72} 60 h60 l10 30 h-80Z`, '#060607'), E(lx - 40, 92, 28, 7, '#fff'), s.glow(lx - 40, 96, 80, '#fff', 0.9), R(lx + 30, 520, 30, 14, '#060607', 3));
    // Figura de chapéu e guarda-chuva.
    const fx = 1350; const fy = 524; const k = '#040405';
    s.add(E(fx + 80, fy + 6, 150, 12, '#000', `opacity="0.6" ${s.blur(6)}`), P(`M${fx - 26} ${fy} L${fx - 34} ${fy - 150} q34 -22 68 0 L${fx + 26} ${fy} h-18 l-8 -70 l-8 70Z`, k), C(fx, fy - 176, 20, k), E(fx, fy - 190, 40, 8, k), P(`M${fx - 22} ${fy - 190} q22 -34 44 0Z`, k), L(`M${fx + 30} ${fy - 130} L${fx + 56} ${fy - 170} V${fy - 276}`, k, 6), P(`M${fx - 70} ${fy - 270} q126 -110 252 0 q-22 -14 -42 0 q-22 -14 -42 0 q-22 -14 -42 0 q-22 -14 -42 0 q-22 -14 -42 0 q-22 -14 -42 0Z`, k), `<path d="M${fx - 70} ${fy - 270} q126 -110 252 0" fill="none" stroke="#8a8a92" stroke-width="2" opacity="0.7"/>`, L(`M${fx - 34} ${fy - 150} q-6 60 2 150`, '#5a5a62', 2, 'opacity="0.8"'));
    // Chuva.
    let rain = ''; for (let i = 0; i < 520; i += 1) { const x = s.r.b(-40, W); const y = s.r.b(-20, H); const l = s.r.b(14, 46); rain += L(`M${f(x)} ${f(y)} l${f(l * 0.22)} ${f(l)}`, '#fff', s.r.b(0.8, 1.8), `opacity="${f(s.r.b(0.08, 0.34))}"`); }
    s.add(rain);
    for (let i = 0; i < 50; i += 1) { const x = s.r.b(0, W); const y = s.r.b(486, 596); s.add(`<ellipse cx="${f(x)}" cy="${f(y)}" rx="${f(s.r.b(6, 16))}" ry="${f(s.r.b(1.6, 4))}" fill="none" stroke="#fff" stroke-width="1" opacity="${f(s.r.b(0.12, 0.4))}"/>`); }
    s.add(s.fog(380, 160, '#b9b9c2', 0.12));
    s.finish({ vig: 0.62, grain: 0.17 });
  },

  nostalgia: (s) => {
    s.bg([[0, '#1d6fd6'], [0.45, '#5ab0f2'], [0.72, '#bfe6ff'], [1, '#bfe6ff']]);
    for (const [x, y, w] of [[250, 120, 420], [760, 80, 340], [1180, 150, 460], [1620, 90, 320], [540, 230, 260], [980, 250, 220]]) s.add(cloud(s, x + 6, y + 10, w, '#9fc9f2', 'opacity="0.6"'), cloud(s, x, y, w, '#fff', 'opacity="0.96"'));
    // Morro verde.
    s.add(P(`M0 ${H} V470 C300 380 620 360 900 420 C1200 484 1500 400 ${W} 360 V${H}Z`, s.lin([[0, '#7ad63f'], [0.5, '#3fa82a'], [1, '#1f7a1f']])), P(`M0 ${H} V520 C340 440 700 470 1000 520 C1300 570 1600 500 ${W} 470 V${H}Z`, s.lin([[0, '#5fc233'], [1, '#1a6b1a']])), E(600, 430, 420, 40, '#d6ff8a', `opacity="0.35" ${s.blur(22)}`));
    // Janelas clássicas.
    const face = '#d6d2c8';
    const win = (x, y, w, h, body, rot = 0) => T(x, y, rot, R(6, 8, w, h, '#000', 0, `opacity="0.3" ${s.blur(6)}`) + R(0, 0, w, h, face) + R(0, 0, w, 2, '#fff') + R(0, 0, 2, h, '#fff') + R(0, h - 2, w, 2, '#6a665e') + R(w - 2, 0, 2, h, '#6a665e') + R(4, 4, w - 8, 24, s.lin([[0, '#0b2a7a'], [1, '#9cc4f2']], [0, 0, 1, 0])) + R(10, 11, w * 0.4, 9, '#fff', 2, 'opacity="0.9"') + R(w - 28, 8, 18, 16, face) + L(`M${w - 23} 12 l8 8 m0 -8 l-8 8`, '#1a1a1a', 2) + body(w, h));
    const btn = (x, y, w = 76) => R(x, y, w, 24, face) + R(x, y, w, 2, '#fff') + R(x, y, 2, 24, '#fff') + R(x, y + 22, w, 2, '#4a4640') + R(x + w - 2, y, 2, 24, '#4a4640') + R(x + w / 2 - 14, y + 9, 28, 6, '#1a1a1a', 2);
    const err = (w, h) => C(44, 78, 22, '#e23d3d') + L('M35 69 l18 18 m0 -18 l-18 18', '#fff', 5) + R(84, 62, w - 110, 8, '#1a1a1a', 2, 'opacity="0.8"') + R(84, 80, (w - 110) * 0.7, 8, '#1a1a1a', 2, 'opacity="0.55"') + btn(w / 2 - 38, h - 40);
    s.add(win(110, 150, 300, 150, err, -4), win(170, 200, 300, 150, err, -2), win(230, 250, 300, 150, err, 1));
    // Lista de contatos ("Disponível").
    const buddy = (w, h) => R(10, 36, w - 20, h - 46, '#fff') + [0, 1, 2, 3, 4].map((k) => C(30, 62 + k * 30, 8, k < 3 ? '#39c24a' : '#b9b9b9') + R(48, 56 + k * 30, s.r.b(60, 110), 9, '#2a2a2a', 2, 'opacity="0.7"')).join('') + R(18, 40, 90, 8, '#0b2a7a', 2, 'opacity="0.7"');
    s.add(win(600, 300, 200, 210, buddy, 3));
    // Monitor de tubo.
    const mx = 1180; const my = 170;
    s.add(E(mx + 190, my + 366, 250, 22, '#0f4a14', `opacity="0.5" ${s.blur(10)}`), R(mx + 120, my + 290, 140, 40, '#bdb6a6', 4), R(mx + 60, my + 322, 260, 30, s.lin([[0, '#e2dccf'], [1, '#a9a292']]), 8));
    s.add(R(mx, my, 380, 300, s.lin([[0, '#efe9dc'], [1, '#c2bbab']]), 22), R(mx + 26, my + 24, 328, 226, '#2a2a2a', 14), R(mx + 34, my + 32, 312, 210, s.lin([[0, '#18a39a'], [1, '#0b6f80']]), 10), C(mx + 330, my + 274, 9, '#7ad63f'), s.glow(mx + 330, my + 274, 20, '#7ad63f', 0.8), R(mx + 40, my + 266, 90, 10, '#a9a292', 5));
    for (let k = 0; k < 4; k += 1) s.add(R(mx + 48, my + 46 + k * 44, 26, 22, ['#ffd23f', '#fff', '#5ab0f2', '#ff7ac6'][k], 3), R(mx + 44, my + 72 + k * 44, 34, 5, '#fff', 2, 'opacity="0.8"'));
    s.add(win(mx + 104, my + 62, 220, 130, (w, h) => R(16, 44, w - 32, 10, '#1a1a1a', 2, 'opacity="0.7"') + R(16, 68, w - 32, 18, '#fff') + R(16, 68, w - 32, 2, '#6a665e') + [...Array(9)].map((_, k) => R(20 + k * 16, 72, 12, 10, '#0b2a7a')).join('') + btn(w / 2 - 38, h - 34)));
    s.add(R(mx + 34, my + 222, 312, 20, face), R(mx + 34, my + 222, 312, 2, '#fff'), R(mx + 38, my + 225, 54, 14, '#3fa82a', 2), R(mx + 290, my + 226, 50, 12, '#b9b4a8', 2), R(mx + 34, my + 32, 312, 100, '#fff', 10, 'opacity="0.06"'));
    // Teclado e mouse.
    s.add(poly([[mx + 10, my + 400], [mx + 370, my + 400], [mx + 400, my + 430], [mx - 20, my + 430]], '#d9d3c6'), R(mx - 20, my + 430, 420, 10, '#a9a292', 3));
    for (let j = 0; j < 3; j += 1) for (let i = 0; i < 20; i += 1) s.add(R(mx + 14 + i * 17.6 - j * 6 + (j * i * 0.6), my + 404 + j * 8, 13, 5, '#f6f2e8', 1.5));
    s.add(`<path d="M${mx + 470} ${my + 420} q-40 -50 -70 -70" fill="none" stroke="#8a8478" stroke-width="3"/>`, E(mx + 480, my + 424, 26, 16, '#e9e3d6'), L(`M${mx + 472} ${my + 412} v10`, '#a9a292', 2));
    // CD com reflexo furta-cor.
    const cx = 1690; const cy = 300; const cr = 96; const cc = s.clip(`<circle cx="${cx}" cy="${cy}" r="${cr}"/>`);
    let disc = C(cx, cy, cr, '#e6e9f2'); ['#ff5a8a', '#ffb347', '#fff27a', '#7dff9a', '#5ad6ff', '#9a7dff', '#ff7ae0'].forEach((c, i) => { const a = -0.9 + i * 0.26; disc += poly([[cx, cy], [cx + Math.cos(a) * 140, cy + Math.sin(a) * 140], [cx + Math.cos(a + 0.26) * 140, cy + Math.sin(a + 0.26) * 140]], c, 'opacity="0.75"') + poly([[cx, cy], [cx - Math.cos(a) * 140, cy - Math.sin(a) * 140], [cx - Math.cos(a + 0.26) * 140, cy - Math.sin(a + 0.26) * 140]], c, 'opacity="0.45"'); });
    s.add(E(cx + 6, cy + 10, cr, cr, '#0f4a14', `opacity="0.35" ${s.blur(8)}`), G(disc, `${cc} ${s.blur(3)}`), `<circle cx="${cx}" cy="${cy}" r="${cr}" fill="none" stroke="#fff" stroke-width="3" opacity="0.9"/>`, C(cx, cy, 30, '#dfe3ee', 'opacity="0.9"'), C(cx, cy, 13, '#5ab0f2'), `<circle cx="${cx}" cy="${cy}" r="30" fill="none" stroke="#9aa0b0" stroke-width="2"/>`);
    // Disquete.
    s.add(T(1010, 500, -12, R(4, 6, 130, 130, '#000', 6, `opacity="0.3" ${s.blur(6)}`) + P('M0 0 H118 L130 12 V130 H0Z', '#2a3f8f') + R(26, 0, 70, 44, '#c9ccd6') + R(72, 6, 16, 30, '#2a3f8f') + R(16, 66, 98, 64, '#f6f2e8') + R(26, 80, 78, 4, '#5ab0f2') + R(26, 94, 60, 4, '#9aa0b0') + R(26, 108, 70, 4, '#9aa0b0')));
    // Seta do mouse, ampulheta e purpurina.
    s.add(T(880, 190, 0, P('M0 0 V46 L11 36 L19 54 L27 50 L19 33 H34Z', '#fff', 'stroke="#1a1a1a" stroke-width="3" stroke-linejoin="round"'), 1.4));
    const spark = (x, y, r, c) => P(`M${x} ${y - r} Q${x} ${y} ${x + r} ${y} Q${x} ${y} ${x} ${y + r} Q${x} ${y} ${x - r} ${y} Q${x} ${y} ${x} ${y - r}Z`, c);
    for (let k = 0; k < 46; k += 1) s.add(spark(s.r.b(0, W), s.r.b(20, 560), s.r.b(5, 18), s.r.pick(['#fff', '#fff27a', '#ffd0f0', '#bff6ff'])).replace('<path ', `<path opacity="${f(s.r.b(0.5, 1))}" `));
    s.finish({ vig: 0.28, grain: 0.06 });
  },

  'fonte-mania': (s) => {
    s.bg([[0, '#3b1a8f'], [0.55, '#8a2fd6'], [1, '#ff5fb0']], [0, 0, 1, 1]);
    for (const [x, y, r, c] of [[300, 120, 380, '#ff7ac6'], [1500, 480, 460, '#ffb347'], [1000, 60, 340, '#5ad6ff'], [700, 560, 300, '#b28cff']]) s.add(C(x, y, r, c, `opacity="0.3" ${s.blur(70)}`));
    // Letras soltas ao fundo.
    const fonts = ['FM balium', 'FM kiwi-soda', 'FM matcha-cih', 'FM minecraft', 'FM cartas-de-abril', 'FM eastern-rhodopes', 'FM satyr-sp'];
    const txt = (ch, x, y, size, font, fill, extra = '') => `<text x="${x}" y="${y}" font-family="'${font}'" font-size="${size}" fill="${fill}" text-anchor="middle" dominant-baseline="central" ${extra}>${ch}</text>`;
    'abcdefghijklmnopqrstuvwxyz'.split('').forEach((ch, i) => { s.add(T(s.r.b(40, W - 40), s.r.b(30, H - 30), s.r.b(-30, 30), txt(i % 2 ? ch.toUpperCase() : ch, 0, 0, s.r.b(40, 96), fonts[i % fonts.length], '#fff', `opacity="${f(s.r.b(0.07, 0.16))}"`))); });
    // Ondas do chão.
    s.add(s.ridge(520, 22, 6, '#ff7ac6', 'opacity="0.85"'), s.ridge(556, 16, 7, '#ff9ed6'), s.ridge(586, 10, 9, '#ffc2e6'));
    // Teclas com letras.
    const tile = (x, y, size, rot, ch, font, c1, c2, ink = '#fff') => T(x, y, rot, R(-size / 2 + 6, -size / 2 + 16, size, size, '#1a0a4a', size * 0.2, `opacity="0.4" ${s.blur(10)}`) + R(-size / 2, -size / 2 + 12, size, size, c2, size * 0.2) + R(-size / 2, -size / 2, size, size, c1, size * 0.2) + R(-size / 2 + size * 0.08, -size / 2 + size * 0.06, size * 0.84, size * 0.34, '#fff', size * 0.14, 'opacity="0.2"') + txt(ch, 0, size * 0.03, size * 0.62, font, ink));
    s.add(tile(170, 180, 190, -10, 'A', fonts[0], '#ffcf33', '#c98f00', '#3b1a8f'), tile(400, 330, 150, 8, 'g', fonts[3], '#5ad6ff', '#1f8fc2'), tile(250, 440, 130, -6, '&amp;', fonts[5], '#ff5fb0', '#c2267e'), tile(560, 150, 110, 14, 'R', fonts[1], '#7be495', '#2f9a5a', '#12402a'), tile(90, 400, 100, 16, '?', fonts[2], '#b28cff', '#6a3cd6'));
    s.add(tile(1620, 190, 200, 9, 'M', fonts[6], '#ff5fb0', '#c2267e'), tile(1390, 310, 160, -8, 'e', fonts[4], '#fff', '#c9c2e6', '#8a2fd6'), tile(1560, 450, 130, 7, 'K', fonts[3], '#ffcf33', '#c98f00', '#3b1a8f'), tile(1240, 160, 110, -14, 'a', fonts[2], '#5ad6ff', '#1f8fc2'), tile(1730, 420, 104, -12, '!', fonts[0], '#7be495', '#2f9a5a', '#12402a'), tile(1210, 440, 96, 12, 'z', fonts[1], '#b28cff', '#6a3cd6'));
    // Brilhos.
    const spark = (x, y, r) => P(`M${x} ${y - r} Q${x} ${y} ${x + r} ${y} Q${x} ${y} ${x} ${y + r} Q${x} ${y} ${x - r} ${y} Q${x} ${y} ${x} ${y - r}Z`, '#fff');
    for (const [x, y, r] of [[700, 110, 22], [860, 400, 16], [1060, 260, 20], [980, 110, 12], [760, 300, 12], [330, 80, 16], [1480, 90, 18], [1100, 470, 14]]) s.add(s.glow(x, y, r * 1.6, '#fff', 0.5), spark(x, y, r));
    s.add(s.dots(70, { rmin: 1.4, rmax: 4, color: ['#fff', '#ffe45e', '#bff6ff'], amin: 0.3, amax: 0.8 }));
    s.finish({ vig: 0.35 });
  },
};
