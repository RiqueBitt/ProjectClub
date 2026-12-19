// Ferramentas de desenho dos banners da Loja (1800×600, SVG feito à mão por código —
// nada de imagem gerada). Cada cena monta camadas: céu, fundo, meio, frente, partículas
// e um acabamento igual pra todas (vinheta + grão leve).
//
// Regra de composição: na Loja o banner sempre recebe o logo da coleção no MEIO, com
// uma sombra por cima. Por isso o assunto principal fica nos terços da esquerda e da
// direita, e o meio leva só fundo e profundidade. No celular aparece só o miolo: ele
// nunca pode ficar vazio.
export const W = 1800;
export const H = 600;

// Sorteio com semente: a mesma cena sai sempre igual.
export function rng(seed) {
  let a = seed >>> 0;
  const r = () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  r.b = (lo, hi) => lo + r() * (hi - lo);
  r.i = (lo, hi) => Math.floor(r.b(lo, hi + 1));
  r.pick = (arr) => arr[Math.floor(r() * arr.length)];
  return r;
}
export const f = (n) => Math.round(n * 10) / 10;

// Formas soltas (devolvem texto SVG).
export const C = (cx, cy, r, fill, x = '') => `<circle cx="${f(cx)}" cy="${f(cy)}" r="${f(r)}" fill="${fill}" ${x}/>`;
export const E = (cx, cy, rx, ry, fill, x = '') => `<ellipse cx="${f(cx)}" cy="${f(cy)}" rx="${f(rx)}" ry="${f(ry)}" fill="${fill}" ${x}/>`;
export const R = (x, y, w, h, fill, rx = 0, ex = '') => `<rect x="${f(x)}" y="${f(y)}" width="${f(w)}" height="${f(h)}" rx="${rx}" fill="${fill}" ${ex}/>`;
export const P = (d, fill, x = '') => `<path d="${d}" fill="${fill}" ${x}/>`;
export const L = (d, stroke, w = 2, x = '') => `<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${x}/>`;
export const G = (inner, x = '') => `<g ${x}>${inner}</g>`;
export const T = (tx, ty, deg, inner, sc = 1) => `<g transform="translate(${f(tx)} ${f(ty)}) rotate(${f(deg)}) scale(${sc})">${inner}</g>`;
export const poly = (pts, fill, x = '') => `<polygon points="${pts.map((p) => `${f(p[0])},${f(p[1])}`).join(' ')}" fill="${fill}" ${x}/>`;

export class Scene {
  constructor(seed = 1) { this.r = rng(seed); this.defs = []; this.out = []; this.n = 0; }
  id(p = 'i') { this.n += 1; return `${p}${this.n}`; }
  add(...s) { this.out.push(...s); return this; }
  stops(list) { return list.map(([o, c, a]) => `<stop offset="${o}" stop-color="${c}"${a == null ? '' : ` stop-opacity="${a}"`}/>`).join(''); }
  lin(list, d = [0, 0, 0, 1]) { const i = this.id('l'); this.defs.push(`<linearGradient id="${i}" x1="${d[0]}" y1="${d[1]}" x2="${d[2]}" y2="${d[3]}">${this.stops(list)}</linearGradient>`); return `url(#${i})`; }
  rad(list, c = [0.5, 0.5, 0.5]) { const i = this.id('r'); this.defs.push(`<radialGradient id="${i}" cx="${c[0]}" cy="${c[1]}" r="${c[2]}">${this.stops(list)}</radialGradient>`); return `url(#${i})`; }
  blur(sd) { const i = this.id('b'); this.defs.push(`<filter id="${i}" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="${sd}"/></filter>`); return `filter="url(#${i})"`; }
  clip(inner) { const i = this.id('c'); this.defs.push(`<clipPath id="${i}">${inner}</clipPath>`); return `clip-path="url(#${i})"`; }
  bg(list, d) { return this.add(R(0, 0, W, H, this.lin(list, d))); }
  // Luz redonda que some nas bordas.
  glow(cx, cy, r, color, a = 1) { return C(cx, cy, r, this.rad([[0, color, a], [1, color, 0]])); }
  stars(n, o = {}) {
    const { y1 = 0, y2 = H * 0.7, x1 = 0, x2 = W, max = 1.7, color = '#fff' } = o; let s = '';
    for (let k = 0; k < n; k += 1) { const big = this.r() < 0.07; s += C(this.r.b(x1, x2), this.r.b(y1, y2), big ? this.r.b(max, max * 1.7) : this.r.b(0.4, max), color, `opacity="${f(this.r.b(0.25, big ? 1 : 0.85))}"`); }
    return G(s);
  }
  // Serra macia de ponta a ponta (colinas, dunas, neve).
  ridge(y, amp, seg, fill, x = '') {
    const pts = []; for (let k = 0; k <= seg; k += 1) pts.push([k * W / seg, y + this.r.b(-amp, amp)]);
    let d = `M0 ${H} L0 ${f(pts[0][1])}`;
    for (let k = 1; k < pts.length; k += 1) { const [x0, y0] = pts[k - 1]; const [x1, y1] = pts[k]; const mx = (x0 + x1) / 2; d += ` C${f(mx)} ${f(y0)} ${f(mx)} ${f(y1)} ${f(x1)} ${f(y1)}`; }
    return P(`${d} L${W} ${H}Z`, fill, x);
  }
  // Montanhas pontudas.
  peaks(y, amp, seg, fill, x = '') {
    let d = `M0 ${H} L0 ${y}`;
    for (let k = 0; k <= seg; k += 1) { const px = k * W / seg + this.r.b(-W / seg / 3, W / seg / 3); d += ` L${f(px)} ${f(y - (k % 2 ? this.r.b(amp * 0.55, amp) : this.r.b(0, amp * 0.3)))}`; }
    return P(`${d} L${W} ${y} L${W} ${H}Z`, fill, x);
  }
  // Prédios com janelas acesas.
  skyline(y, o = {}) {
    const { hmin = 60, hmax = 220, wmin = 40, wmax = 110, fill = '#111', win = '#ffd98a', lit = 0.35, x1 = 0, x2 = W, gap = 0 } = o; let s = ''; let x = x1;
    while (x < x2) {
      const w = this.r.b(wmin, wmax); const h = this.r.b(hmin, hmax); s += R(x, y - h, w, h + (H - y), fill);
      if (win) for (let wy = y - h + 12; wy < y - 8; wy += 16) for (let wx = x + 8; wx < x + w - 10; wx += 13) if (this.r() < lit) s += R(wx, wy, 5, 8, Array.isArray(win) ? this.r.pick(win) : win, 0, `opacity="${f(this.r.b(0.45, 1))}"`);
      x += w + gap;
    }
    return G(s);
  }
  // Partículas soltas (vaga-lumes, neve, brasas, bolhas).
  dots(n, o = {}) {
    const { x1 = 0, x2 = W, y1 = 0, y2 = H, rmin = 1, rmax = 4, color = '#fff', amin = 0.3, amax = 1, glow = 0 } = o; let s = ''; let g = '';
    for (let k = 0; k < n; k += 1) { const x = this.r.b(x1, x2); const y = this.r.b(y1, y2); const r = this.r.b(rmin, rmax); const a = this.r.b(amin, amax); const c = Array.isArray(color) ? this.r.pick(color) : color; if (glow) g += C(x, y, r * glow, c, `opacity="${f(a * 0.5)}"`); s += C(x, y, r, c, `opacity="${f(a)}"`); }
    return (g ? G(g, this.blur(Math.max(2, rmax * glow * 0.45))) : '') + G(s);
  }
  fog(y, h, color, a = 0.5) { return R(0, y, W, h, this.lin([[0, color, 0], [0.5, color, a], [1, color, 0]])); }
  // Feixes de luz saindo de um ponto.
  rays(cx, cy, n, len, color, a = 0.12, spread = Math.PI, start = 0) {
    let s = '';
    for (let k = 0; k < n; k += 1) { const t = start + ((k + this.r.b(-0.3, 0.3)) / n) * spread; const w = this.r.b(0.015, 0.05); s += P(`M${cx} ${cy} L${f(cx + Math.cos(t - w) * len)} ${f(cy + Math.sin(t - w) * len)} L${f(cx + Math.cos(t + w) * len)} ${f(cy + Math.sin(t + w) * len)}Z`, color, `opacity="${f(a * this.r.b(0.4, 1))}"`); }
    return G(s);
  }
  // Pinheiro em camadas.
  pine(x, y, h, fill) { const w = h * 0.42; let s = R(x - h * 0.03, y - h * 0.12, h * 0.06, h * 0.14, fill); for (let k = 0; k < 4; k += 1) { const t = k / 4; const yy = y - h * 0.1 - t * h * 0.82; const ww = w * (1 - t * 0.72); s += poly([[x - ww / 2, yy], [x + ww / 2, yy], [x, yy - h * 0.36]], fill); } return s; }
  // Acabamento igual pra todas: vinheta nas bordas e grão leve.
  finish(o = {}) {
    const { vig = 0.4, grain = 0.09 } = o; const g = this.id('n');
    this.defs.push(`<filter id="${g}" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" seed="7"/><feColorMatrix type="saturate" values="0"/></filter>`);
    this.add(R(0, 0, W, H, this.rad([[0.5, '#000', 0], [1, '#000', vig]], [0.5, 0.5, 0.78])));
    if (grain) this.add(`<rect width="${W}" height="${H}" filter="url(#${g})" opacity="${grain}" style="mix-blend-mode:overlay"/>`);
    return this;
  }
  svg() { return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}"><defs>${this.defs.join('')}</defs>${this.out.join('')}</svg>`; }
}
