// Banners do carrossel da Central (components/home/CentralCarousel.jsx): Assinatura e
// os de reserva de Evento e Novidade (quando a staff não põe imagem). O carrossel é
// baixo e largo e corta em cima e embaixo; no celular corta os lados. Por isso o
// desenho principal fica no meio-direita (x 950–1450, y 130–470) e a esquerda fica
// escura, que é onde entra o texto.
import { Scene, W, H, f, C, E, R, P, L, G, T, poly } from './kit.mjs';

const spark = (s, x, y, r, c = '#fff') => s.glow(x, y, r * 1.6, c, 0.55) + P(`M${x} ${y - r} Q${x} ${y} ${x + r} ${y} Q${x} ${y} ${x} ${y + r} Q${x} ${y} ${x - r} ${y} Q${x} ${y} ${x} ${y - r}Z`, c);
const confetti = (s, n, x1, colors) => { let o = ''; for (let k = 0; k < n; k += 1) { const c = s.r.pick(colors); const x = s.r.b(x1, W); const y = s.r.b(0, H); const a = f(s.r.b(0.5, 1)); o += s.r() < 0.6 ? T(x, y, s.r.b(0, 180), R(-8, -3, 16, 6, c, 2)).replace('<g ', `<g opacity="${a}" `) : C(x, y, s.r.b(3, 6), c, `opacity="${a}"`); } return o; };
const gem = (s, x, y, sc, c1, c2, rot = 0) => T(x, y, rot, s.glow(0, 0, 60, c1, 0.5) + poly([[-30, -10], [-16, -30], [16, -30], [30, -10], [0, 36]], c2) + poly([[-30, -10], [-16, -30], [-8, -10]], c1) + poly([[-16, -30], [16, -30], [8, -10], [-8, -10]], '#fff', 'opacity="0.85"') + poly([[16, -30], [30, -10], [8, -10]], c1, 'opacity="0.7"') + poly([[-8, -10], [8, -10], [0, 36]], '#fff', 'opacity="0.35"') + `<polygon points="-30,-10 -16,-30 16,-30 30,-10 0,36" fill="none" stroke="#fff" stroke-width="2" opacity="0.8"/>`, sc);

const scenes = {
  assinatura: (s) => {
    s.bg([[0, '#150b01'], [0.4, '#3d2903'], [0.75, '#a3740f'], [1, '#e6b93f']], [0, 0, 1, 0.35]);
    // Losangos bem leves.
    let lat = ''; for (let k = -10; k < 40; k += 1) lat += `M${k * 70} 0 l600 600 M${k * 70 + 600} 0 l-600 600 `;
    s.add(L(lat, '#ffe7a6', 1.2, 'opacity="0.07"'));
    const cx = 1240; const cy = 300;
    s.add(s.glow(cx, cy, 640, '#fff0b8', 0.75), G(s.rays(cx, cy, 30, 1100, '#fff6d1', 0.26, Math.PI * 2, 0), s.blur(3)));
    // A esquerda fica escura: é onde entra o texto.
    s.add(R(0, 0, 1000, H, s.lin([[0, '#150b01', 0.96], [0.55, '#2a1b02', 0.7], [1, '#3d2903', 0]], [0, 0, 1, 0])));
    // Louros.
    const laurel = (dir) => { let o = `<path d="M${cx + dir * 60} ${cy + 220} Q${cx + dir * 330} ${cy + 130} ${cx + dir * 250} ${cy - 190}" fill="none" stroke="#8a5f0a" stroke-width="7" stroke-linecap="round"/>`; for (let k = 0; k < 10; k += 1) { const t = (k + 0.5) / 10; const x = cx + dir * (60 + 250 * Math.sin(t * Math.PI * 0.62) + 20 * t); const y = cy + 220 - t * 410; const a = dir > 0 ? -60 + t * 70 : 240 - t * 70; o += T(x, y, a, P('M0 0 Q30 -22 64 0 Q30 22 0 0Z', s.lin([[0, '#fff0b8'], [1, '#c9930f']], [0, 0, 1, 0]))); o += T(x, y, a + (dir > 0 ? 70 : -70), P('M0 0 Q24 -16 50 0 Q24 16 0 0Z', '#b8860b', 'opacity="0.9"')); } return o; };
    s.add(G(laurel(1) + laurel(-1), `transform="translate(${cx} ${cy}) scale(0.78) translate(${-cx} ${-cy})"`));
    // Coroa.
    const gold = () => s.lin([[0, '#fff6c9'], [0.35, '#ffd95a'], [0.7, '#e0a416'], [1, '#9a6a06']]);
    let cr = E(0, 150, 210, 22, '#3d2903', `opacity="0.6" ${s.blur(12)}`);
    const body = 'M-180 90 L-206 -80 L-104 10 L-60 -130 L0 -10 L60 -130 L104 10 L206 -80 L180 90Z';
    cr += P(body, gold()) + P('M-180 90 L-206 -80 L-150 -30 L-140 90Z M-60 -130 L-40 -70 L-56 10 L-104 10Z M60 -130 L90 -40 L104 10 L56 10Z', '#fff', 'opacity="0.35"') + P('M180 90 L206 -80 L160 -40 L140 90Z M0 -10 L60 -130 L30 30Z', '#7a4f04', 'opacity="0.3"');
    cr += `<path d="${body}" fill="none" stroke="#fff3c4" stroke-width="4" stroke-linejoin="round" opacity="0.9"/>`;
    cr += R(-190, 78, 380, 70, gold(), 16) + R(-190, 78, 380, 16, '#fff', 12, 'opacity="0.4"') + R(-190, 128, 380, 20, '#7a4f04', 12, 'opacity="0.35"') + `<rect x="-190" y="78" width="380" height="70" rx="16" fill="none" stroke="#fff3c4" stroke-width="3" opacity="0.8"/>`;
    cr += [[-206, -80], [-60, -130], [60, -130], [206, -80]].map(([x, y]) => C(x, y, 20, gold()) + C(x - 6, y - 6, 6, '#fff', 'opacity="0.8"')).join('') + C(0, -22, 16, gold());
    cr += E(0, 113, 34, 22, s.rad([[0, '#ff8a9a'], [0.6, '#e11d48'], [1, '#7a0c26']], [0.35, 0.3, 0.8])) + E(-8, 106, 10, 6, '#fff', 'opacity="0.6"');
    cr += [[-110, '#5ad6ff', '#1f6fd6'], [110, '#5ad6ff', '#1f6fd6']].map(([x, a, b]) => E(x, 113, 22, 16, s.rad([[0, a], [1, b]], [0.35, 0.3, 0.8])) + E(x - 6, 108, 6, 4, '#fff', 'opacity="0.7"')).join('') + [-160, -56, 56, 160].map((x) => C(x, 113, 7, '#fff8e0')).join('');
    s.add(T(cx, cy + 32, -7, cr, 0.8), T(cx, cy + 32, -7, gem(s, 0, -176, 1.5, '#bff6ff', '#5ad6ff'), 0.8));
    // Joias, brilhos e pó de ouro.
    s.add(gem(s, 900, 210, 0.9, '#ffd0f0', '#ff5fb0', -14), gem(s, 1570, 190, 1.05, '#bff6ff', '#5ad6ff', 12), gem(s, 1620, 410, 0.85, '#fff3c4', '#ffb347', -8), gem(s, 960, 420, 0.7, '#d6c2ff', '#8a6bff', 16));
    for (const [x, y, r] of [[760, 300, 22], [1010, 110, 18], [1480, 90, 24], [1540, 330, 16], [1760, 280, 20], [680, 150, 12], [1100, 500, 14], [1420, 500, 18]]) s.add(spark(s, x, y, r, '#fff8e0'));
    s.add(s.dots(160, { x1: 500, rmin: 1.4, rmax: 5, color: ['#fff3c4', '#ffe08a', '#fff'], amin: 0.3, amax: 0.9, glow: 3.5 }));
    s.finish({ vig: 0.45 });
  },

  evento: (s) => {
    s.bg([[0, '#0d0730'], [0.5, '#32168a'], [1, '#8a2fd6']], [0, 0, 1, 0.5]);
    s.add(s.glow(1250, 620, 700, '#ff5fb0', 0.4), s.stars(120, { y2: H, max: 1.4 }));
    // Holofotes.
    let beams = ''; [[820, 1040, '#fff'], [1250, 1250, '#ffd0f0'], [1680, 1460, '#bff6ff']].forEach(([x0, x1, c]) => { beams += poly([[x0 - 14, -20], [x0 + 14, -20], [x1 + 230, H + 20], [x1 - 230, H + 20]], s.lin([[0, c, 0.5], [1, c, 0.02]])); });
    s.add(G(beams, s.blur(8)));
    // Bandeirinhas.
    let bun = ''; const cols = ['#ffd23f', '#ff5fb0', '#5ad6ff', '#7be495', '#ff8a3d'];
    for (let k = 0; k < 7; k += 1) { const x0 = 520 + k * 190; bun += `<path d="M${x0} 30 q95 60 190 0" fill="none" stroke="#fff" stroke-width="2.5" opacity="0.7"/>`; for (let j = 0; j < 4; j += 1) { const t = (j + 0.5) / 4; const x = x0 + t * 190; const y = 30 + 4 * t * (1 - t) * 30; bun += poly([[x - 18, y], [x + 18, y], [x, y + 40]], cols[(k * 4 + j) % cols.length]); } }
    s.add(bun);
    // Calendário.
    const cal = R(-136, -116, 290, 290, '#0d0730', 34, `opacity="0.5" ${s.blur(16)}`) + R(-145, -145, 290, 290, s.lin([[0, '#fff'], [1, '#e6e0ff']]), 34) + P('M-145 -111 a34 34 0 0 1 34 -34 h222 a34 34 0 0 1 34 34 v46 h-290Z', s.lin([[0, '#ff6b9a'], [1, '#e11d6e']])) + [-70, 70].map((x) => R(x - 10, -170, 20, 56, '#fff', 10) + R(x - 10, -170, 20, 56, 'none', 10, 'stroke="#32168a" stroke-width="5"')).join('') + [0, 1, 2].map((j) => [0, 1, 2, 3].map((i) => R(-106 + i * 58, -34 + j * 54, 38, 34, j === 1 && i === 2 ? '#ffd23f' : '#d9d0ff', 9)).join('')).join('');
    let star = ''; for (let k = 0; k < 10; k += 1) { const a = -Math.PI / 2 + k * Math.PI / 5; const r = k % 2 ? 9 : 20; star += `${k ? 'L' : 'M'}${f(29 + Math.cos(a) * r)} ${f(37 + Math.sin(a) * r)} `; }
    s.add(s.glow(1240, 300, 330, '#fff', 0.35), T(1240, 310, 7, cal + P(`${star}Z`, '#fff')));
    // Ingresso.
    s.add(T(960, 400, -16, R(-112, -52, 230, 110, '#0d0730', 14, `opacity="0.45" ${s.blur(10)}`) + P('M-120 -60 h240 v40 a20 20 0 0 0 0 40 v40 h-240 v-40 a20 20 0 0 0 0 -40Z', s.lin([[0, '#ffe45e'], [1, '#ffb01f']])) + L('M50 -52 v104', '#8a5a00', 3, 'stroke-dasharray="6 9"') + R(-96, -30, 110, 12, '#8a5a00', 6, 'opacity="0.7"') + R(-96, -4, 80, 10, '#8a5a00', 5, 'opacity="0.45"') + R(-96, 18, 96, 10, '#8a5a00', 5, 'opacity="0.45"') + C(86, 0, 16, '#8a5a00', 'opacity="0.6"')));
    // Balões.
    const balloon = (x, y, r, c1, c2) => `<path d="M${x} ${y + r * 1.2} q-26 90 10 190" fill="none" stroke="#fff" stroke-width="2" opacity="0.6"/>` + E(x, y, r, r * 1.2, s.rad([[0, c1], [1, c2]], [0.35, 0.3, 0.85])) + poly([[x - 8, y + r * 1.18], [x + 8, y + r * 1.18], [x, y + r * 1.34]], c2) + E(x - r * 0.35, y - r * 0.45, r * 0.2, r * 0.32, '#fff', 'opacity="0.5"');
    s.add(balloon(1560, 220, 62, '#7df0ff', '#1f8fd6'), balloon(1660, 300, 54, '#ffe98a', '#ff9a1f'), balloon(1490, 330, 46, '#ff9ed1', '#e11d6e'));
    // Serpentinas e confete.
    for (const [x, y, c] of [[720, 120, '#5ad6ff'], [1080, 520, '#ffd23f'], [1420, 110, '#7be495'], [1720, 500, '#ff5fb0']]) s.add(L(`M${x} ${y} q30 -40 60 0 t60 0 t60 0`, c, 7));
    s.add(confetti(s, 190, 520, cols.concat('#fff')));
    for (const [x, y, r] of [[700, 300, 18], [1050, 150, 20], [1440, 470, 16], [1760, 150, 18]]) s.add(spark(s, x, y, r));
    s.finish({ vig: 0.5 });
  },

  novidade: (s) => {
    s.bg([[0, '#031c30'], [0.5, '#0a5273'], [1, '#17b8cc']], [0, 0, 1, 0.5]);
    s.add(s.glow(1260, 300, 620, '#7df0ff', 0.4));
    let dots = ''; for (let x = 520; x < W; x += 44) for (let y = 20; y < H; y += 44) dots += C(x + ((y / 44) % 2 ? 22 : 0), y, 2.2, '#fff', `opacity="${f(0.05 + ((x - 520) / 1280) * 0.13)}"`);
    s.add(dots);
    // Megafone.
    const mg = E(20, 150, 190, 22, '#031c30', `opacity="0.45" ${s.blur(12)}`) + P('M-150 -44 L60 -140 V140 L-150 44Z', s.lin([[0, '#ffffff'], [1, '#bfe9f5']])) + P('M-150 0 L60 0 V140 L-150 44Z', '#7fc4d6', 'opacity="0.45"') + E(60, 0, 44, 140, s.lin([[0, '#ff9a5a'], [1, '#e8552e']])) + E(66, 0, 28, 112, '#7a2412') + E(72, 0, 12, 60, '#ffb38a', 'opacity="0.5"') + R(-216, -50, 72, 100, s.lin([[0, '#ff9a5a'], [1, '#e8552e']]), 18) + R(-216, -50, 72, 26, '#fff', 14, 'opacity="0.3"') + P('M-130 46 l26 96 a16 16 0 0 1 -30 10 l-36 -100Z', '#0a3a52') + R(-20, -150, 30, 16, '#0a3a52', 8);
    s.add(T(1180, 320, -16, mg));
    // Ondas de som.
    for (let k = 0; k < 4; k += 1) s.add(`<path d="M${1340 + k * 56} ${150 - k * 30} q${70 + k * 14} ${120 + k * 26} ${-20} ${250 + k * 60}" fill="none" stroke="${k % 2 ? '#fff' : '#ffe45e'}" stroke-width="${10 - k * 1.5}" stroke-linecap="round" opacity="${f(0.95 - k * 0.2)}"/>`);
    // Balões de fala e cartões.
    const bubble = (x, y, w, h, c, rot, inner) => T(x, y, rot, R(-w / 2 + 6, -h / 2 + 10, w, h, '#031c30', 20, `opacity="0.4" ${s.blur(8)}`) + R(-w / 2, -h / 2, w, h, c, 20) + poly([[-w * 0.2, h / 2 - 2], [-w * 0.34, h / 2 + 26], [-w * 0.02, h / 2 - 2]], c) + inner);
    s.add(bubble(1600, 170, 180, 110, '#fff', 8, R(-64, -28, 128, 12, '#0a5273', 6, 'opacity="0.7"') + R(-64, -4, 90, 12, '#0a5273', 6, 'opacity="0.45"') + R(-64, 20, 108, 12, '#0a5273', 6, 'opacity="0.45"')));
    s.add(bubble(1660, 420, 120, 96, '#ffe45e', -8, R(-7, -30, 14, 36, '#8a5a00', 7) + C(0, 22, 8, '#8a5a00')));
    s.add(bubble(900, 190, 130, 90, '#ff7a5a', -10, P('M0 22 C-34 -4 -22 -30 0 -12 C22 -30 34 -4 0 22Z', '#fff')));
    // Selo de novidade.
    let burst = ''; for (let k = 0; k < 28; k += 1) { const a = (k / 28) * 2 * Math.PI; const r = k % 2 ? 62 : 78; burst += `${k ? 'L' : 'M'}${f(Math.cos(a) * r)} ${f(Math.sin(a) * r)} `; }
    let st = ''; for (let k = 0; k < 10; k += 1) { const a = -Math.PI / 2 + k * Math.PI / 5; const r = k % 2 ? 15 : 34; st += `${k ? 'L' : 'M'}${f(Math.cos(a) * r)} ${f(Math.sin(a) * r)} `; }
    s.add(T(940, 430, 12, P(`${burst}Z`, '#031c30', `opacity="0.4" transform="translate(6 10)" ${s.blur(8)}`) + P(`${burst}Z`, s.lin([[0, '#ff8fb0'], [1, '#e11d6e']])) + P(`${st}Z`, '#fff')));
    // Aviãozinho e brilhos.
    s.add(T(760, 330, -18, poly([[0, 0], [90, -28], [34, 8]], '#fff') + poly([[34, 8], [90, -28], [44, 28]], '#cfeaf2') + poly([[34, 8], [44, 28], [26, 18]], '#9fd0de')), L('M640 380 q50 -6 100 -34', '#fff', 2.4, 'stroke-dasharray="5 10" opacity="0.6"'));
    for (const [x, y, r] of [[1080, 110, 20], [1470, 500, 18], [1760, 300, 22], [700, 150, 14], [1300, 520, 12], [1500, 80, 14]]) s.add(spark(s, x, y, r));
    s.add(s.dots(70, { x1: 560, rmin: 1.4, rmax: 4, color: ['#fff', '#ffe45e', '#bff6ff'], amin: 0.3, amax: 0.8 }));
    s.finish({ vig: 0.5 });
  },
};

export default Object.keys(scenes).map((slug, i) => ({
  slug: `central-${slug}`, group: 'Central — carrossel do topo', label: { assinatura: 'Assinatura', evento: 'Evento (quando não tem imagem)', novidade: 'Novidade (quando não tem imagem)' }[slug], out: `banners/central/${slug}.webp`,
  svg: () => { const s = new Scene(4000 + i * 13); scenes[slug](s); return s.svg(); },
}));
