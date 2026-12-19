// Ferramentas das molduras de perfil (768×768, fundo transparente), no estilo de
// adesivo: contorno escuro grosso, cor viva em três tons (luz, cor, sombra), brilho
// branco e muito detalhe. Algumas são animadas (draw recebe t, de 0 a 1, e o
// gerador monta o WebP animado).
//
// Medidas: a foto fica no meio. O furo da moldura tem raio RI e, com a escala 1.5,
// a borda da foto cai 12px pra dentro do anel. Enfeite que passa da borda de 768
// não é cortado: o gerador mede o desenho inteiro, encolhe tudo até caber e anota a
// escala daquela moldura (server/scripts/molduras-escala.json) pro seed gravar, de
// modo que o anel continua do tamanho da foto. Nada entra no furo, a não ser de propósito.
import { Scene, f, C, E, R, P, L, G, T, poly } from '../banners/kit.mjs';

export { f, C, E, R, P, L, G, T, poly };
export const S = 768; export const CX = 384; export const CY = 384;
export const RI = 244; export const RO = 322; export const M = (RI + RO) / 2; export const OUT = '#17131f';
export const SCALE = 1.5;
export const TAU = Math.PI * 2;

const rad = (d) => (d * Math.PI) / 180;
export const mix = (a, b, t) => { const p = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)); const [x, y] = [p(a), p(b)]; return `#${x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join('')}`; };
export const lt = (c, t = 0.4) => mix(c, '#ffffff', t); export const dk = (c, t = 0.3) => mix(c, '#000000', t);
// Ponto no círculo: 0° = direita, 90° = embaixo, -90° = em cima.
export const pol = (r, deg, cx = CX, cy = CY) => [cx + r * Math.cos(rad(deg)), cy + r * Math.sin(rad(deg))];
const O = (w, x = '') => `stroke="${OUT}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round" paint-order="stroke" ${x}`;
// Formas com contorno (o contorno aparece com metade da espessura, por fora).
export const K = (d, fill, w = 20, x = '') => `<path d="${d}" fill="${fill}" ${O(w, x)}/>`;
export const KC = (cx, cy, r, fill, w = 20, x = '') => `<circle cx="${f(cx)}" cy="${f(cy)}" r="${f(r)}" fill="${fill}" ${O(w, x)}/>`;
export const KE = (cx, cy, rx, ry, fill, w = 20, x = '') => `<ellipse cx="${f(cx)}" cy="${f(cy)}" rx="${f(rx)}" ry="${f(ry)}" fill="${fill}" ${O(w, x)}/>`;
export const KR = (x, y, w, h, fill, rx = 0, ow = 20, ex = '') => `<rect x="${f(x)}" y="${f(y)}" width="${f(w)}" height="${f(h)}" rx="${rx}" fill="${fill}" ${O(ow, ex)}/>`;
export const KP = (pts, fill, w = 20, x = '') => `<polygon points="${pts.map((p) => `${f(p[0])},${f(p[1])}`).join(' ')}" fill="${fill}" ${O(w, x)}/>`;
// Traço com contorno (cordas, hastes, galhos).
export const KL = (d, color, w, ow = 9, x = '') => `<path d="${d}" fill="none" stroke="${OUT}" stroke-width="${w + ow * 2}" stroke-linecap="round" stroke-linejoin="round" ${x}/><path d="${d}" fill="none" stroke="${color}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${x}/>`;
// Linha fina de desenho por dentro das formas.
export const ink = (d, w = 5, a = 0.55) => `<path d="${d}" fill="none" stroke="${OUT}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" opacity="${a}"/>`;
export const circ = (r, cx = CX, cy = CY) => `M${f(cx - r)} ${f(cy)} a${r} ${r} 0 1 0 ${2 * r} 0 a${r} ${r} 0 1 0 ${-2 * r} 0Z`;
export const arc = (r, a1, a2, cx = CX, cy = CY) => { const [x1, y1] = pol(r, a1, cx, cy); const [x2, y2] = pol(r, a2, cx, cy); return `M${f(x1)} ${f(y1)} A${r} ${r} 0 ${Math.abs(a2 - a1) > 180 ? 1 : 0} ${a2 > a1 ? 1 : 0} ${f(x2)} ${f(y2)}`; };
// Coloca um enfeite no círculo: por padrão "pra cima" do enfeite aponta pra fora.
export const at = (deg, r, inner, o = {}) => { const [x, y] = pol(r, deg); return `<g transform="translate(${f(x)} ${f(y)}) rotate(${f(o.rot ?? deg + 90)}) scale(${o.sc ?? 1})">${inner}</g>`; };
export const xy = (x, y, inner, rot = 0, sc = 1) => `<g transform="translate(${f(x)} ${f(y)}) rotate(${f(rot)}) scale(${sc})">${inner}</g>`;
export const flip = (inner) => `<g transform="scale(-1 1)">${inner}</g>`;
// Vai e volta suave (pra animação): 0 → 1 → 0 ao longo de t.
export const wave = (t, ph = 0) => 0.5 - 0.5 * Math.cos((t + ph) * TAU);

export class Frame extends Scene {
  constructor(seed) { super(seed); this.tones = new Map(); this.defs.push(`<mask id="fora" maskUnits="userSpaceOnUse" x="-256" y="-256" width="${S + 512}" height="${S + 512}"><rect x="-256" y="-256" width="${S + 512}" height="${S + 512}" fill="#fff"/><circle cx="${CX}" cy="${CY}" r="${RI}" fill="#000"/></mask>`); }
  // Cor em três tons de adesivo: luz em cima à esquerda, sombra embaixo à direita.
  tone(c, o = {}) { const { l = 0.42, d = 0.3, a = 0.24, b = 0.72 } = o; const key = `${c}${l}${d}${a}${b}`; if (!this.tones.has(key)) this.tones.set(key, this.lin([[0, lt(c, l)], [a, lt(c, l)], [a + 0.001, c], [b, c], [b + 0.001, dk(c, d)], [1, dk(c, d)]], [0.1, 0, 0.9, 1])); return this.tones.get(key); }
  // Degradê macio da mesma cor.
  soft(c, l = 0.35, d = 0.32) { return this.lin([[0, lt(c, l)], [0.5, c], [1, dk(c, d)]]); }
  // Desenha sem deixar entrar no furo da foto.
  fora(...svg) { return this.add(`<g mask="url(#fora)">${svg.join('')}</g>`); }
  // O anel: faixa esmaltada, com borda interna em sombra, filete de luz e brilho.
  ring(fill, o = {}) {
    const { r1 = RI, r2 = RO, w = 22, gloss = 0.7, plain = false, line = null } = o; const t = r2 - r1;
    let s = `<path d="${circ(r2)} ${circ(r1)}" fill="${fill}" fill-rule="evenodd" ${O(w)}/>`;
    if (!plain) {
      s += L(circ(r1 + 7), '#000', 14, 'opacity="0.2"') + L(arc(r2 - t * 0.2, 8, 168), '#000', t * 0.36, 'opacity="0.2"');
      s += L(arc(r2 - 8, 186, 322), '#fff', 6, 'opacity="0.55"') + L(arc(r1 + t * 0.52, 28, 74), '#fff', t * 0.1, 'opacity="0.28"');
      if (line) s += L(circ(r1 + t * 0.5), line, 4, 'opacity="0.6"');
      if (gloss) s += L(arc(r1 + t * 0.4, 198, 258), '#fff', t * 0.2, `opacity="${gloss}"`) + L(arc(r1 + t * 0.4, 270, 283), '#fff', t * 0.2, `opacity="${gloss}"`) + L(arc(r1 + t * 0.4, 292, 296), '#fff', t * 0.2, `opacity="${gloss}"`);
    }
    return this.add(s);
  }
  svg() { return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${S} ${S}" width="${S}" height="${S}"><defs>${this.defs.join('')}</defs>${this.out.join('')}</svg>`; }
}

// ---------- Peças prontas (centradas na origem; "pra cima" é -y) ----------
const starD = (r, inner = 0.46, n = 5) => { let d = ''; for (let k = 0; k < n * 2; k += 1) { const a = -Math.PI / 2 + (k * Math.PI) / n; const rr = k % 2 ? r * inner : r; d += `${k ? 'L' : 'M'}${f(Math.cos(a) * rr)} ${f(Math.sin(a) * rr)} `; } return `${d}Z`; };
export const star = (s, r, c, w = 16) => K(starD(r), s.tone(c), w) + P(starD(r * 0.52), lt(c, 0.5), 'opacity="0.8"') + E(-r * 0.3, -r * 0.34, r * 0.16, r * 0.08, '#fff', 'opacity="0.9" transform="rotate(-35)"');
export const heart = (s, z, c, w = 16) => { const d = (k) => `M0 ${k * 0.9} C${-k * 1.5} ${-k * 0.1} ${-k * 0.8} ${-k * 1.1} 0 ${-k * 0.35} C${k * 0.8} ${-k * 1.1} ${k * 1.5} ${-k * 0.1} 0 ${k * 0.9}Z`; return K(d(z), s.tone(c), w) + E(-z * 0.44, -z * 0.38, z * 0.22, z * 0.13, '#fff', 'opacity="0.9" transform="rotate(-35)"') + C(-z * 0.14, -z * 0.5, z * 0.06, '#fff', 'opacity="0.9"'); };
export const sparkle = (r, fill = '#fff', w = 10) => K(`M0 ${-r} Q${r * 0.12} ${-r * 0.12} ${r} 0 Q${r * 0.12} ${r * 0.12} 0 ${r} Q${-r * 0.12} ${r * 0.12} ${-r} 0 Q${-r * 0.12} ${-r * 0.12} 0 ${-r}Z`, fill, w);
export const gem = (w, c, o = 16) => KP([[-w * 0.5, -w * 0.12], [-w * 0.28, -w * 0.44], [w * 0.28, -w * 0.44], [w * 0.5, -w * 0.12], [0, w * 0.52]], c, o) + poly([[-w * 0.5, -w * 0.12], [-w * 0.28, -w * 0.44], [-w * 0.14, -w * 0.12]], lt(c, 0.45)) + poly([[-w * 0.28, -w * 0.44], [w * 0.28, -w * 0.44], [w * 0.14, -w * 0.12], [-w * 0.14, -w * 0.12]], lt(c, 0.75)) + poly([[w * 0.28, -w * 0.44], [w * 0.5, -w * 0.12], [w * 0.14, -w * 0.12]], dk(c, 0.1)) + poly([[-w * 0.5, -w * 0.12], [-w * 0.14, -w * 0.12], [0, w * 0.52]], lt(c, 0.2)) + poly([[w * 0.14, -w * 0.12], [w * 0.5, -w * 0.12], [0, w * 0.52]], dk(c, 0.3)) + ink(`M${-w * 0.5} ${-w * 0.12} H${w * 0.5} M${-w * 0.14} ${-w * 0.12} L0 ${w * 0.52} L${w * 0.14} ${-w * 0.12}`, 3, 0.35) + poly([[-w * 0.2, -w * 0.38], [-w * 0.04, -w * 0.38], [-w * 0.12, -w * 0.2]], '#fff', 'opacity="0.9"');
export const leaf = (len, c, w = 14) => K(`M0 0 Q${len * 0.5} ${-len * 0.46} ${len} 0 Q${len * 0.5} ${len * 0.46} 0 0Z`, c, w) + P(`M0 0 Q${len * 0.5} ${len * 0.46} ${len} 0Z`, dk(c, 0.22)) + P(`M${len * 0.14} ${-len * 0.07} Q${len * 0.5} ${-len * 0.34} ${len * 0.84} ${-len * 0.06} Q${len * 0.5} ${-len * 0.2} ${len * 0.14} ${-len * 0.07}Z`, lt(c, 0.5), 'opacity="0.8"') + ink(`M${len * 0.08} 0 H${len * 0.9} M${len * 0.34} 0 l${len * 0.12} ${-len * 0.14} M${len * 0.56} 0 l${len * 0.12} ${-len * 0.12} M${len * 0.34} 0 l${len * 0.12} ${len * 0.14} M${len * 0.56} 0 l${len * 0.12} ${len * 0.12}`, Math.max(2.5, len * 0.035), 0.4);
export const flower = (s, r, c, center = '#ffd23f', n = 5, w = 14) => { let o = ''; const pd = `M0 0 C${-r * 0.5} ${-r * 0.3} ${-r * 0.46} ${-r * 0.96} 0 ${-r} C${r * 0.46} ${-r * 0.96} ${r * 0.5} ${-r * 0.3} 0 0Z`; for (let k = 0; k < n; k += 1) o += `<g transform="rotate(${(k * 360) / n})">${K(pd, c, w)}</g>`; for (let k = 0; k < n; k += 1) o += `<g transform="rotate(${(k * 360) / n})">${P(pd, s.soft(c, 0.5, 0.12))}${ink(`M0 ${-r * 0.3} V${-r * 0.72}`, 3, 0.25)}${E(-r * 0.14, -r * 0.7, r * 0.09, r * 0.16, '#fff', 'opacity="0.7"')}</g>`; return o + KC(0, 0, r * 0.26, center, w * 0.6) + [0, 1, 2].map((k) => C(Math.cos(k * 2.1) * r * 0.1, Math.sin(k * 2.1) * r * 0.1, r * 0.045, dk(center, 0.35))).join(''); };
export const flame = (h, c1 = '#ff4d1f', c2 = '#ffa51f', c3 = '#fff27a', w = 16) => K(`M0 ${-h} C${h * 0.14} ${-h * 0.62} ${h * 0.5} ${-h * 0.42} ${h * 0.4} ${-h * 0.02} C${h * 0.36} ${h * 0.22} ${h * 0.16} ${h * 0.3} 0 ${h * 0.3} C${-h * 0.16} ${h * 0.3} ${-h * 0.36} ${h * 0.22} ${-h * 0.4} ${-h * 0.02} C${-h * 0.46} ${-h * 0.3} ${-h * 0.14} ${-h * 0.34} ${-h * 0.2} ${-h * 0.62} C${-h * 0.06} ${-h * 0.56} ${-h * 0.04} ${-h * 0.8} 0 ${-h}Z`, c1, w) + P(`M${h * 0.02} ${-h * 0.56} C${h * 0.12} ${-h * 0.36} ${h * 0.28} ${-h * 0.2} ${h * 0.22} ${h * 0.02} C${h * 0.2} ${h * 0.16} ${h * 0.1} ${h * 0.2} 0 ${h * 0.2} C${-h * 0.12} ${h * 0.2} ${-h * 0.22} ${h * 0.12} ${-h * 0.22} ${-h * 0.02} C${-h * 0.22} ${-h * 0.2} ${-h * 0.06} ${-h * 0.3} ${h * 0.02} ${-h * 0.56}Z`, c2) + P(`M${h * 0.02} ${-h * 0.2} C${h * 0.1} ${-h * 0.08} ${h * 0.12} 0 ${h * 0.08} ${h * 0.1} C${h * 0.04} ${h * 0.15} ${-h * 0.06} ${h * 0.15} ${-h * 0.1} ${h * 0.08} C${-h * 0.12} ${-h * 0.02} ${-h * 0.04} ${-h * 0.08} ${h * 0.02} ${-h * 0.2}Z`, c3);
export const crystal = (h, wd, c = '#4fc3f7', w = 16) => KP([[0, -h], [wd * 0.5, -h * 0.55], [wd * 0.42, h * 0.2], [0, h * 0.34], [-wd * 0.42, h * 0.2], [-wd * 0.5, -h * 0.55]], c, w) + poly([[0, -h], [-wd * 0.5, -h * 0.55], [-wd * 0.42, h * 0.2], [0, h * 0.34]], lt(c, 0.6)) + poly([[0, -h], [wd * 0.5, -h * 0.55], [wd * 0.42, h * 0.2], [wd * 0.14, h * 0.28], [wd * 0.14, -h * 0.5]], dk(c, 0.3)) + poly([[-wd * 0.3, -h * 0.5], [-wd * 0.14, -h * 0.66], [-wd * 0.14, -h * 0.1], [-wd * 0.3, 0]], '#fff', 'opacity="0.8"') + ink(`M0 ${-h} V${h * 0.34}`, 3, 0.25);
export const coin = (s, r, w = 16) => KC(0, 0, r, s.tone('#ffc93c'), w) + `<circle r="${f(r * 0.72)}" fill="${dk('#ffb300', 0.04)}" stroke="#c98200" stroke-width="${f(r * 0.1)}"/>` + K(starD(r * 0.42), '#fff3b0', 0) + E(-r * 0.42, -r * 0.5, r * 0.22, r * 0.11, '#fff', 'opacity="0.9" transform="rotate(-35)"');
export const bow = (s, w, c, ow = 18) => { const dkc = dk(c, 0.28); const loop = (d) => `M0 0 C${d * w * 0.16} ${-w * 0.5} ${d * w * 0.66} ${-w * 0.52} ${d * w * 0.62} ${-w * 0.04} C${d * w * 0.62} ${w * 0.34} ${d * w * 0.2} ${w * 0.3} 0 0Z`; const tail = (d) => `M${d * w * 0.04} ${w * 0.04} L${d * w * 0.4} ${w * 0.62} L${d * w * 0.2} ${w * 0.54} L${d * w * 0.1} ${w * 0.74} L${-d * w * 0.06} ${w * 0.12}Z`; return K(tail(-1), dkc, ow) + K(tail(1), dkc, ow) + K(loop(-1), s.tone(c), ow) + K(loop(1), s.tone(c), ow) + [-1, 1].map((d) => P(`M${d * w * 0.12} ${-w * 0.02} C${d * w * 0.3} ${-w * 0.2} ${d * w * 0.46} ${-w * 0.2} ${d * w * 0.5} ${-w * 0.02} C${d * w * 0.44} ${w * 0.12} ${d * w * 0.3} ${w * 0.12} ${d * w * 0.12} ${-w * 0.02}Z`, dkc, 'opacity="0.55"') + ink(`M${d * w * 0.1} ${-w * 0.06} Q${d * w * 0.3} ${-w * 0.2} ${d * w * 0.5} ${-w * 0.16}`, 4, 0.35) + E(d * w * 0.3, -w * 0.3, w * 0.1, w * 0.04, '#fff', `opacity="0.75" transform="rotate(${d * -20} ${d * w * 0.3} ${-w * 0.3})"`)).join('') + KR(-w * 0.11, -w * 0.14, w * 0.22, w * 0.28, s.tone(c), w * 0.07, ow * 0.8) + ink(`M${-w * 0.04} ${-w * 0.1} v${w * 0.2} M${w * 0.04} ${-w * 0.1} v${w * 0.2}`, 3, 0.3); };
export const note = (s, h, c, w = 12) => KE(-h * 0.18, h * 0.3, h * 0.22, h * 0.16, s.tone(c), w, 'transform="rotate(-18)"') + KR(-h * 0.02, -h * 0.5, h * 0.09, h * 0.8, c, 2, w) + K(`M${h * 0.02} ${-h * 0.5} q${h * 0.36} ${h * 0.04} ${h * 0.3} ${h * 0.4} q${-h * 0.1} ${-h * 0.2} ${-h * 0.3} ${-h * 0.2}Z`, c, w) + E(-h * 0.24, h * 0.24, h * 0.07, h * 0.04, '#fff', 'opacity="0.8"');
export const bubble = (r) => `<circle r="${f(r)}" fill="#bfefff" fill-opacity="0.5" stroke="${OUT}" stroke-width="7"/>` + `<path d="M${f(-r * 0.6)} ${f(r * 0.2)} A${f(r * 0.64)} ${f(r * 0.64)} 0 0 0 ${f(r * 0.2)} ${f(r * 0.6)}" fill="none" stroke="#fff" stroke-width="${f(r * 0.12)}" stroke-linecap="round" opacity="0.6"/>` + C(-r * 0.32, -r * 0.34, r * 0.22, '#fff', 'opacity="0.95"');
// Faixa de fita com as pontas dobradas (pra baixo do anel).
export const ribbon = (s, w, h, c) => { const d = dk(c, 0.3); return K(`M${-w * 0.5} ${-h * 0.2} l${-w * 0.16} ${h * 0.1} l${w * 0.06} ${h * 0.5} l${-w * 0.08} ${h * 0.5} l${w * 0.24} ${-h * 0.06}Z`, d, 18) + K(`M${w * 0.5} ${-h * 0.2} l${w * 0.16} ${h * 0.1} l${-w * 0.06} ${h * 0.5} l${w * 0.08} ${h * 0.5} l${-w * 0.24} ${-h * 0.06}Z`, d, 18) + K(`M${-w * 0.5} ${-h * 0.5} Q0 ${-h * 0.1} ${w * 0.5} ${-h * 0.5} V${h * 0.5} Q0 ${h * 0.9} ${-w * 0.5} ${h * 0.5}Z`, s.tone(c), 20) + P(`M${-w * 0.46} ${-h * 0.34} Q0 ${h * 0.04} ${w * 0.46} ${-h * 0.34} v${h * 0.12} Q0 ${h * 0.16} ${-w * 0.46} ${-h * 0.22}Z`, '#fff', 'opacity="0.3"'); };
// Asa de penas.
export const wing = (s, w, c = '#ffffff') => { let o = ''; const feathers = [[0.98, -34, 0.5], [0.9, -18, 0.56], [0.78, -2, 0.6], [0.62, 14, 0.6], [0.46, 30, 0.56]]; feathers.forEach(([len, a, fat]) => { o += `<g transform="rotate(${a})">${K(`M0 0 Q${w * len * 0.5} ${-w * 0.16 * fat * 2} ${w * len} ${-w * 0.02} Q${w * len * 0.6} ${w * 0.14 * fat * 2} 0 ${w * 0.1}Z`, s.soft(c, 0, 0.14), 16)}${ink(`M${w * 0.1} ${w * 0.03} Q${w * len * 0.5} ${-w * 0.02} ${w * len * 0.9} ${-w * 0.01}`, 3, 0.25)}</g>`; }); return o + KE(w * 0.06, w * 0.04, w * 0.2, w * 0.16, c, 16) + E(w * 0.02, 0, w * 0.1, w * 0.07, '#fff'); };
// Pixels a partir de linhas de texto, com contorno em volta do desenho todo.
export const pixels = (rows, q, colors, w = 14) => { let back = ''; let front = ''; const ox = (-rows[0].length * q) / 2; const oy = (-rows.length * q) / 2; rows.forEach((row, j) => [...row].forEach((ch, i) => { if (ch === '.' || ch === ' ') return; back += `<rect x="${f(ox + i * q)}" y="${f(oy + j * q)}" width="${q}" height="${q}" fill="${OUT}" stroke="${OUT}" stroke-width="${w}" stroke-linejoin="round"/>`; front += R(ox + i * q - 0.3, oy + j * q - 0.3, q + 0.6, q + 0.6, colors[ch] || colors['#']); })); return back + front; };
export { starD };
