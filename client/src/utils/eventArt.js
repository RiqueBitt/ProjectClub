// Desenhos do estilo "Detalhado" das outras datas (Ano Novo, Carnaval,
// Halloween, Festa Junina e Aniversário do Project Club). O Natal tem os
// dele em natalArt.js. Tudo é vetor feito à mão em código (sem imagem baixada
// nem gerada por IA): cada função devolve um texto SVG. O que é parado vira
// uma imagem só (faixa da barra, cena do banner, cena do cartão); o que se
// mexe são elementos com animação em CSS (EventDecor.jsx + styles/eventos.css).

export const svgUrl = (svg) => `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;

const f1 = (n) => Math.round(n * 10) / 10;

// Números "aleatórios" fixos: o desenho sai igual em toda abertura.
function seeded(seed) {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
}
const pick = (R, list) => list[Math.floor(R() * list.length) % list.length];

const open = (w, h, extra = '') => `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" ${extra}>`;

// ---------- Peças em comum ----------
const DEF_SHADOW = '<filter id="sh" x="-30%" y="-30%" width="160%" height="190%"><feDropShadow dx="0" dy="1.6" stdDeviation="1.3" flood-color="#000" flood-opacity=".55"/></filter>';
const DEF_GOLD = '<linearGradient id="gold" x1="0" x2="1" y1="0" y2="1"><stop offset="0" stop-color="#fff4c9"/><stop offset=".45" stop-color="#f2c35b"/><stop offset="1" stop-color="#9c6a1c"/></linearGradient>';
const DEF_SILVER = '<linearGradient id="silver" x1="0" x2="1" y1="0" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset=".5" stop-color="#c9d1de"/><stop offset="1" stop-color="#7d8799"/></linearGradient>';
const DEF_GLOSS = '<radialGradient id="gloss" cx=".34" cy=".3" r=".8"><stop offset="0" stop-color="#fff" stop-opacity=".9"/><stop offset=".22" stop-color="#fff" stop-opacity=".15"/><stop offset=".45" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".4"/></radialGradient>';
const DEF_BLUR = '<filter id="bk" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="3"/></filter><filter id="gl" x="-100%" y="-100%" width="300%" height="300%"><feGaussianBlur stdDeviation="1.6"/></filter>';
const DEF_PGLOW = '<radialGradient id="pg" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#ffb43d" stop-opacity=".6"/><stop offset="1" stop-color="#ff7a1a" stop-opacity="0"/></radialGradient>';
const DEF_FIRE = '<radialGradient id="fg" cx=".5" cy=".6" r=".5"><stop offset="0" stop-color="#ffcf5a" stop-opacity=".75"/><stop offset=".5" stop-color="#ff7a1a" stop-opacity=".28"/><stop offset="1" stop-color="#ff5a1a" stop-opacity="0"/></radialGradient>';

function star5(cx, cy, r, attrs) {
  let d = '';
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5; const rr = i % 2 ? r * 0.45 : r;
    d += `${i ? 'L' : 'M'}${f1(cx + Math.cos(a) * rr)} ${f1(cy + Math.sin(a) * rr)} `;
  }
  return `<path d="${d}Z" ${attrs}/>`;
}
function spark(cx, cy, r, fill, op = 1) {
  const x = f1(cx); const y = f1(cy);
  return `<path d="M${x} ${f1(cy - r)} Q${x} ${y} ${f1(cx + r)} ${y} Q${x} ${y} ${x} ${f1(cy + r)} Q${x} ${y} ${f1(cx - r)} ${y} Q${x} ${y} ${x} ${f1(cy - r)}Z" fill="${fill}" opacity="${op}"/>`;
}
function stars(R, n, w, y0, y1, max = 1.1) {
  let h = '';
  for (let i = 0; i < n; i++) h += `<circle cx="${f1(R() * w)}" cy="${f1(y0 + R() * (y1 - y0))}" r="${f1(R() * max + 0.2)}" fill="#fff" opacity="${f1(0.3 + R() * 0.65)}"/>`;
  return h;
}
function burst(R, cx, cy, r, colors, rays = 16) {
  let h = `<circle cx="${cx}" cy="${cy}" r="${f1(r * 0.9)}" fill="${colors[0]}" opacity=".12" filter="url(#bk)"/>`;
  for (let i = 0; i < rays; i++) {
    const a = (i / rays) * Math.PI * 2 + R() * 0.2; const l = r * (0.75 + R() * 0.3); const c = colors[i % colors.length];
    const x1 = cx + Math.cos(a) * r * 0.25; const y1 = cy + Math.sin(a) * r * 0.25;
    const x2 = cx + Math.cos(a) * l; const y2 = cy + Math.sin(a) * l + l * 0.06;
    h += `<path d="M${f1(x1)} ${f1(y1)} Q${f1((x1 + x2) / 2)} ${f1((y1 + y2) / 2 - 1)} ${f1(x2)} ${f1(y2)}" stroke="${c}" stroke-width="${f1(r / 22 + 0.4)}" stroke-linecap="round" fill="none" opacity=".9"/>`
      + `<circle cx="${f1(x2)}" cy="${f1(y2)}" r="${f1(r / 16 + 0.5)}" fill="#fff"/><circle cx="${f1(x2)}" cy="${f1(y2 + 3)}" r="${f1(r / 30 + 0.3)}" fill="${c}" opacity=".7"/>`;
  }
  return h;
}

/** Abóbora de Halloween (≈20×18 em escala 1), com o rosto aceso. */
export function pumpkin(x, y, s = 1, glow = true) {
  return `<g transform="translate(${f1(x)} ${f1(y)}) scale(${s})">${glow ? '<circle r="15" fill="url(#pg)"/>' : ''}`
    + '<ellipse cx="-5.2" cy="0" rx="6" ry="7.4" fill="#b8480b"/><ellipse cx="5.2" cy="0" rx="6" ry="7.4" fill="#b8480b"/><ellipse cx="0" cy="0" rx="6.6" ry="8" fill="#ee7a16"/>'
    + '<path d="M-5.2 -7.2 Q-8.6 0 -5.2 7.2 M5.2 -7.2 Q8.6 0 5.2 7.2 M0 -8 V8" stroke="#a3400a" stroke-width=".6" fill="none" opacity=".7"/>'
    + '<path d="M-.6 -7.6 q-.6 -3.2 1.6 -4.6 l1.1 1 q-1.6 1.3 -1.1 3.6z" fill="#46742a"/><path d="M1 -9.8 q3 -1.5 4 .5" stroke="#46742a" stroke-width=".7" fill="none"/>'
    + '<path d="M-6.2 -1.4 L-3.6 -5 L-1.4 -1.4Z M6.2 -1.4 L3.6 -5 L1.4 -1.4Z M-.9 .3 L0 -1.4 L.9 .3Z" fill="#ffd54d"/>'
    + '<path d="M-6.2 1.6 Q0 7.8 6.2 1.6 Q4.8 3 3.4 2.5 L2.6 3.9 L1.2 2.9 L0 4.1 L-1.2 2.9 L-2.6 3.9 L-3.4 2.5 Q-4.8 3 -6.2 1.6Z" fill="#ffd54d"/>'
    + '<ellipse cx="-2.6" cy="-4.6" rx="1.4" ry="2.4" fill="#fff" opacity=".18" transform="rotate(-20)"/></g>';
}
/** Morcego (≈24×10), asas abertas. */
export function bat(x, y, s = 1, fill = '#160b22') {
  return `<g transform="translate(${f1(x)} ${f1(y)}) scale(${s})" fill="${fill}"><path d="M0 -1.6 C-2 -5 -6.5 -6 -12 -3.6 C-10.2 -2 -10.2 0 -10.4 1.2 C-8.4 .1 -6.4 .2 -5.2 2 C-4 .9 -2 1 0 3.2 C2 1 4 .9 5.2 2 C6.4 .2 8.4 .1 10.4 1.2 C10.2 0 10.2 -2 12 -3.6 C6.5 -6 2 -5 0 -1.6Z"/>`
    + '<circle cx="0" cy="-1" r="2.2"/><path d="M-1.6 -2.4 l-.6 -2.6 l1.6 1.5z M1.6 -2.4 l.6 -2.6 l-1.6 1.5z"/><circle cx="-.8" cy="-1.2" r=".45" fill="#ffd54d"/><circle cx=".8" cy="-1.2" r=".45" fill="#ffd54d"/></g>';
}
/** Fantasminha de lençol (≈14×16). */
export function ghost(x, y, s = 1) {
  return `<g transform="translate(${f1(x)} ${f1(y)}) scale(${s})"><path d="M-6.5 7 V-1 a6.5 6.5 0 0 1 13 0 V7 l-2.2 -2 l-2.1 2 l-2.2 -2 l-2.2 2 l-2.1 -2z" fill="#f3f0ff"/><path d="M4 -5 a6.5 6.5 0 0 1 2.5 4 V7 l-2.2 -2z" fill="#c9c2e8" opacity=".6"/>`
    + '<ellipse cx="-2.2" cy="-1.2" rx="1.2" ry="1.7" fill="#1b1230"/><ellipse cx="2.2" cy="-1.2" rx="1.2" ry="1.7" fill="#1b1230"/><ellipse cx="0" cy="2.4" rx="1" ry="1.3" fill="#1b1230"/><circle cx="-3.8" cy="1" r=".9" fill="#ff9ac8" opacity=".5"/><circle cx="3.8" cy="1" r=".9" fill="#ff9ac8" opacity=".5"/></g>';
}
/** Teia no canto (de 0,0 pra baixo e pra direita). */
function cobweb(x, y, r, flip = false) {
  const sx = flip ? -1 : 1;
  let h = `<g transform="translate(${x} ${y}) scale(${sx} 1)" stroke="#dcd6ff" stroke-width=".6" fill="none" opacity=".55">`;
  const angles = [0, 18, 36, 54, 72, 90].map((a) => (a * Math.PI) / 180);
  angles.forEach((a) => { h += `<path d="M0 0 L${f1(Math.cos(a) * r)} ${f1(Math.sin(a) * r)}"/>`; });
  for (let k = 1; k <= 4; k++) {
    const rr = (r * k) / 4.4; let d = '';
    angles.forEach((a, i) => {
      const px = Math.cos(a) * rr; const py = Math.sin(a) * rr;
      if (!i) { d += `M${f1(px)} ${f1(py)} `; return; }
      const am = (a + angles[i - 1]) / 2; const rm = rr * 0.86;
      d += `Q${f1(Math.cos(am) * rm)} ${f1(Math.sin(am) * rm)} ${f1(px)} ${f1(py)} `;
    });
    h += `<path d="${d}"/>`;
  }
  return `${h}</g>`;
}
/** Máscara de Carnaval com plumas (≈30×20). */
export function mask(x, y, s = 1, c1 = '#c21f8f', c2 = '#ffd23f', flip = false) {
  return `<g transform="translate(${f1(x)} ${f1(y)}) scale(${flip ? -s : s} ${s})">`
    + `<path d="M-9 -4 C-12 -12 -10 -17 -6 -19 C-7 -14 -6 -10 -4 -6Z" fill="${c2}"/><path d="M-7 -5 C-14 -10 -16 -15 -14 -20 C-12 -15 -9 -11 -5 -7Z" fill="#4fd1ff"/><path d="M-8 -5 C-9 -12 -6 -18 -2 -20 C-4 -15 -4 -10 -5 -6Z" fill="#ff5fa8"/>`
    + '<path d="M-6 -17 L-7.5 -8 M-11 -16 L-8.4 -7 M-3.4 -18 L-5.4 -8" stroke="#fff" stroke-width=".45" opacity=".6"/>'
    + `<path d="M-13 -2 C-13 -8 -6 -9 0 -5.5 C6 -9 13 -8 13 -2 C13 4.5 6.5 6.5 2.3 3.2 L0 1.2 L-2.3 3.2 C-6.5 6.5 -13 4.5 -13 -2Z" fill="${c1}" stroke="url(#gold)" stroke-width="1.2"/>`
    + '<path d="M-13 -2 C-13 -8 -6 -9 0 -5.5 C6 -9 13 -8 13 -2" fill="none" stroke="#fff" stroke-width=".5" opacity=".45" transform="translate(0 1.4) scale(.9)"/>'
    + '<path d="M-9.6 -1.8 C-8.4 -4.6 -4.8 -4.4 -3.4 -1.6 C-5 .4 -8.2 .6 -9.6 -1.8Z M9.6 -1.8 C8.4 -4.6 4.8 -4.4 3.4 -1.6 C5 .4 8.2 .6 9.6 -1.8Z" fill="#1a0b2e"/>'
    + `<circle cx="0" cy="-3.2" r="1.3" fill="${c2}"/><circle cx="-11" cy="1" r=".8" fill="#fff"/><circle cx="11" cy="1" r=".8" fill="#fff"/><circle cx="-6" cy="3.4" r=".7" fill="${c2}"/><circle cx="6" cy="3.4" r=".7" fill="${c2}"/>`
    + '<path d="M-13 -2 C-13 -8 -6 -9 0 -5.5 C6 -9 13 -8 13 -2 C13 4.5 6.5 6.5 2.3 3.2 L0 1.2 L-2.3 3.2 C-6.5 6.5 -13 4.5 -13 -2Z" fill="url(#gloss)" opacity=".35"/></g>';
}
/** Balão de festa (≈12×15 + barbante). */
export function balloon(x, y, s = 1, c = '#ff5fa8', str = 18) {
  return `<g transform="translate(${f1(x)} ${f1(y)}) scale(${s})"><path d="M0 8 q-2 ${str / 3} 1 ${f1(str * 0.6)} t-1 ${f1(str * 0.4)}" stroke="#e8e3f5" stroke-width=".55" fill="none" opacity=".8"/>`
    + `<path d="M0 -8 C6 -8 7.6 -2 6.4 2 C5.4 5.6 2.6 7.6 0 8 C-2.6 7.6 -5.4 5.6 -6.4 2 C-7.6 -2 -6 -8 0 -8Z" fill="${c}"/>`
    + '<path d="M0 -8 C6 -8 7.6 -2 6.4 2 C5.4 5.6 2.6 7.6 0 8 C-2.6 7.6 -5.4 5.6 -6.4 2 C-7.6 -2 -6 -8 0 -8Z" fill="url(#gloss)"/>'
    + `<path d="M-1.3 9.4 L0 7.6 L1.3 9.4Z" fill="${c}"/><ellipse cx="-2.6" cy="-4" rx="1.3" ry="2.4" fill="#fff" opacity=".55" transform="rotate(25 -2.6 -4)"/></g>`;
}
/** Bolo de aniversário com velas (≈60×52, base em y=0). */
export function cake(x, y, s = 1) {
  const R = seeded(77);
  let h = `<g transform="translate(${f1(x)} ${f1(y)}) scale(${s})" filter="url(#sh)">`
    + '<ellipse cx="0" cy="1" rx="36" ry="4.6" fill="#ece8f7"/><ellipse cx="0" cy="0" rx="34" ry="3.6" fill="#fff"/>'
    + '<rect x="-29" y="-22" width="58" height="22" rx="3" fill="#ff7fbf"/><rect x="-29" y="-22" width="58" height="22" rx="3" fill="url(#gloss)" opacity=".25"/>'
    + '<path d="M-29 -11 H29" stroke="#ffd1ea" stroke-width="2.4"/>';
  let d = 'M-29.5 -22.5 H29.5 V-18 ';
  for (let k = 0; k < 8; k++) { const x0 = 29.5 - k * 7.375; d += `Q${f1(x0 - 1.8)} ${f1(-13 + (k % 2) * 3)} ${f1(x0 - 3.7)} -18 Q${f1(x0 - 5.6)} -16.5 ${f1(x0 - 7.375)} -18 `; }
  h += `<path d="${d}Z" fill="#fff6fb"/>`
    + '<rect x="-19" y="-39" width="38" height="17" rx="2.6" fill="#8f6bff"/><rect x="-19" y="-39" width="38" height="17" rx="2.6" fill="url(#gloss)" opacity=".25"/>';
  d = 'M-19.5 -39.5 H19.5 V-35.5 ';
  for (let k = 0; k < 6; k++) { const x0 = 19.5 - k * 6.5; d += `Q${f1(x0 - 1.6)} ${f1(-31 + (k % 2) * 2.5)} ${f1(x0 - 3.25)} -35.5 Q${f1(x0 - 4.9)} -34 ${f1(x0 - 6.5)} -35.5 `; }
  h += `<path d="${d}Z" fill="#fff6fb"/>`;
  for (let i = 0; i < 22; i++) h += `<rect x="${f1(-26 + R() * 52)}" y="${f1(R() < 0.5 ? -15 + R() * 12 : -32 + R() * 7)}" width="2.2" height=".9" rx=".45" fill="${pick(R, ['#ffd23f', '#4fd1ff', '#3ff08c', '#fff', '#ff5a64'])}" transform="rotate(${Math.round(R() * 180)})" transform-origin="center"/>`;
  [-11, -4, 3, 10].forEach((cx, i) => {
    const c = ['#4fd1ff', '#ffd23f', '#3ff08c', '#ff5a64'][i];
    h += `<rect x="${cx - 1.4}" y="-49" width="2.8" height="10" rx="1" fill="${c}"/><path d="M${cx - 1.4} -46 l2.8 -2 M${cx - 1.4} -43 l2.8 -2" stroke="#fff" stroke-width=".7" opacity=".8"/>`
      + `<circle cx="${cx}" cy="-53" r="5" fill="url(#fg)"/><path d="M${cx} -57 C${cx + 2.4} -54 ${cx + 1.8} -50.6 ${cx} -50.4 C${cx - 1.8} -50.6 ${cx - 2.4} -54 ${cx} -57Z" fill="#ffb02e"/><path d="M${cx} -55 C${cx + 1.2} -53 ${cx + 1} -51.2 ${cx} -51 C${cx - 1} -51.2 ${cx - 1.2} -53 ${cx} -55Z" fill="#fff3b0"/>`;
  });
  return `${h}</g>`;
}
/** Fogueira de São João (≈44×46, base em y=0). */
export function bonfire(x, y, s = 1, glow = true) {
  let h = `<g transform="translate(${f1(x)} ${f1(y)}) scale(${s})">`;
  if (glow) h += '<ellipse cx="0" cy="-14" rx="40" ry="34" fill="url(#fg)"/>';
  h += '<path d="M-6 -30 L0 -4 L6 -30 L2 -4 L12 -24 L4 -2 L-4 -2 L-12 -24 L-2 -4Z" fill="#5a3418" opacity=".9"/>';
  [[-20, -2, 30], [20, -2, -30], [-18, -6, 14], [18, -6, -14]].forEach(([lx, ly, a]) => {
    h += `<g transform="translate(${lx} ${ly}) rotate(${a})"><rect x="-3" y="-15" width="6" height="22" rx="2.6" fill="#7a4520"/><path d="M-1.2 -13 v18 M1.4 -12 v16" stroke="#5a2f12" stroke-width=".7"/><ellipse cx="0" cy="-15" rx="3" ry="1.6" fill="#c08a52"/><ellipse cx="0" cy="-15" rx="1.6" ry=".8" fill="#8a5a2e"/></g>`;
  });
  h += '<path d="M0 -44 C6 -36 14 -30 13 -18 C12.4 -8 6 -3 0 -3 C-6 -3 -12.4 -8 -13 -18 C-13.6 -26 -8 -30 -6 -36 C-4 -30 -2 -28 -1 -32 C0 -36 -2 -40 0 -44Z" fill="#ff5a1f"/>'
    + '<path d="M1 -36 C5 -30 9 -25 8.6 -16 C8.2 -9 4 -5 0 -5 C-4 -5 -8.2 -9 -8.6 -16 C-9 -22 -5 -25 -3.4 -29 C-2 -25 -.6 -24 0 -27 C.6 -30 -.4 -33 1 -36Z" fill="#ffa21f"/>'
    + '<path d="M0 -26 C3 -21 5 -17 4.6 -12 C4.2 -8 2 -6 0 -6 C-2 -6 -4.2 -8 -4.6 -12 C-5 -16 -2 -19 0 -26Z" fill="#ffe27a"/>';
  return `${h}</g>`;
}
/** Lanterna de papel de Festa Junina (≈14×24, pendurada em y=0). */
export function lantern(x, y, s = 1, c1 = '#e63946', c2 = '#ffd166') {
  return `<g transform="translate(${f1(x)} ${f1(y)}) scale(${s})" filter="url(#sh)"><path d="M0 0 v3" stroke="#3a2a1a" stroke-width=".8"/><rect x="-3" y="2.6" width="6" height="2" rx=".6" fill="#3a2a1a"/>`
    + `<path d="M0 4.4 C7.6 6 9.4 13 7 19 L3.4 22.6 H-3.4 L-7 19 C-9.4 13 -7.6 6 0 4.4Z" fill="${c1}"/>`
    + `<path d="M0 4.4 C3.4 7 4 14 3 22.6 M0 4.4 C-3.4 7 -4 14 -3 22.6" stroke="${c2}" stroke-width="1.6" fill="none"/>`
    + '<path d="M-7.6 11 H7.6 M-7.4 16 H7.4" stroke="#fff" stroke-width=".5" opacity=".5"/>'
    + '<path d="M0 4.4 C7.6 6 9.4 13 7 19 L3.4 22.6 H-3.4 L-7 19 C-9.4 13 -7.6 6 0 4.4Z" fill="url(#gloss)" opacity=".45"/>'
    + '<rect x="-3.6" y="22.2" width="7.2" height="1.8" rx=".6" fill="#3a2a1a"/><path d="M-1.6 24 v4 M0 24 v5 M1.6 24 v4" stroke="#ffd166" stroke-width=".7"/></g>';
}
/** Bandeirinha de Festa Junina (≈11×14), pendurada pelo topo. */
function flag(x, y, a, c, dots, R) {
  let h = `<g transform="translate(${f1(x)} ${f1(y)}) rotate(${f1(a)})"><path d="M-5.2 0 H5.2 V13.4 L0 9.8 L-5.2 13.4Z" fill="${c}"/><path d="M-5.2 0 H5.2 V1.6 H-5.2Z" fill="#000" opacity=".18"/>`;
  if (dots === 1) for (let i = 0; i < 4; i++) h += `<circle cx="${f1(-3 + R() * 6)}" cy="${f1(3 + R() * 6)}" r="${f1(0.7 + R() * 0.5)}" fill="#fff" opacity=".85"/>`;
  if (dots === 2) h += '<path d="M-5.2 5 H5.2 M-5.2 8 H5.2" stroke="#fff" stroke-width="1" opacity=".6"/>';
  if (dots === 3) h += '<circle cx="0" cy="5.2" r="2" fill="#fff" opacity=".85"/><circle cx="0" cy="5.2" r=".8" fill="#ffd166"/>';
  return `${h}<path d="M-5.2 0 H5.2 V13.4 L0 9.8 L-5.2 13.4Z" fill="url(#gloss)" opacity=".25"/></g>`;
}
/** Bola espelhada (globo de discoteca), pendurada em y=0. */
function discoBall(x, y, r, L, R) {
  let h = `<g transform="translate(${f1(x)} ${f1(y)})"><path d="M0 0 V${L}" stroke="#d9dde6" stroke-width=".7" opacity=".8"/><g transform="translate(0 ${f1(L + r)})" filter="url(#sh)"><circle r="${r}" fill="#8892a6"/>`;
  for (let yy = -r + 1.2; yy < r - 0.8; yy += 2.3) {
    const hw = Math.sqrt(Math.max(0, r * r - yy * yy)) - 0.6;
    for (let xx = -hw + 0.4; xx < hw - 0.8; xx += 2.3) {
      const lit = 0.35 + R() * 0.65 - (xx + yy) / (r * 4);
      h += `<rect x="${f1(xx)}" y="${f1(yy - 1)}" width="1.9" height="1.9" fill="${lit > 0.75 ? '#ffffff' : lit > 0.5 ? '#d6dbe6' : '#9aa3b6'}"/>`;
    }
  }
  return `${h}<circle r="${r}" fill="url(#gloss)" opacity=".55"/>${spark(-r * 0.35, -r * 0.4, r * 0.55, '#fff')}<rect x="-1.6" y="${-r - 1.6}" width="3.2" height="2" rx=".6" fill="#c9d1de"/></g></g>`;
}

// ---------- Varal (faixa embaixo da barra de cima) ----------
// Mesma geometria do Natal: ganchos a cada 160px, faixa de 60px de altura.
export const STRIP = { hook: 160, height: 60 };
function sagY(x, o) {
  const t = ((((x - o.offset) % o.period) + o.period) % o.period) / o.period;
  return o.top + o.sag * 4 * t * (1 - t);
}
function sagSlope(x, o) {
  const t = ((((x - o.offset) % o.period) + o.period) % o.period) / o.period;
  return (Math.atan((o.sag * 4 * (1 - 2 * t)) / o.period) * 180) / Math.PI;
}
function sagPath(W, o) {
  let d = '';
  for (let x0 = o.offset - o.period; x0 < W + o.period; x0 += o.period) d += `M${x0} ${o.top} Q${x0 + o.period / 2} ${o.top + o.sag * 2} ${x0 + o.period} ${o.top} `;
  return d;
}


// Fio com lâmpadas (as lâmpadas são spans animados, iguais às do Natal).
function bulbWire(W, o, colors, spans, step = 30, skip = () => false) {
  const d = sagPath(W, o);
  let h = `<path d="${d}" stroke="#000" stroke-opacity=".35" stroke-width="2" fill="none" transform="translate(0 1)"/><path d="${d}" stroke="#2c3a30" stroke-width="1.3" fill="none"/>`;
  for (let x = 14, i = 0; x < W; x += step, i++) {
    if (skip(x)) continue;
    spans.push({ k: 'bulb', x, y: Math.round(sagY(x, o) + 1), a: Math.round(-sagSlope(x, o) * 1.6), c: colors[i % colors.length], i });
  }
  return h;
}

const ROPE_A = { period: 160, offset: 0, top: 6, sag: 11 };
const ROPE_B = { period: 160, offset: 80, top: 9, sag: 8 };

/**
 * Desenho parado do varal de cada data + onde ficam as peças que se mexem
 * (spans animados no CSS). Devolve { svg, spans: [{ k, x, y, i }] }.
 */
export function stripArt(season, width) {
  const W = Math.max(200, Math.ceil(width));
  const H = STRIP.height;
  const R = seeded(W + season.length * 31);
  const spans = [];
  let h = open(W, H) + `<defs>${DEF_SHADOW}${DEF_GOLD}${DEF_SILVER}${DEF_GLOSS}${DEF_PGLOW}${DEF_FIRE}${DEF_BLUR}</defs>`;

  if (season === 'anonovo') {
    // Dois festões de franja (dourado e prateado), estrelas e globos espelhados.
    // Festão de franja: um monte de fiozinhos em volta da curva.
    const tinsel = (o, shades) => {
      const d = sagPath(W, o);
      let t = `<path d="${d}" stroke="#000" stroke-opacity=".35" stroke-width="9" fill="none" transform="translate(0 2)"/><path d="${d}" stroke="${shades[0]}" stroke-width="5" fill="none"/>`;
      for (let x = -4; x < W + 4; x += 1.6) {
        const y = sagY(x, o); const a = R() * Math.PI * 2; const l = 3 + R() * 3.4;
        t += `<path d="M${f1(x)} ${f1(y)} l${f1(Math.cos(a) * l)} ${f1(Math.sin(a) * l)}" stroke="${shades[1 + Math.floor(R() * (shades.length - 1))]}" stroke-width="1.1"/>`;
      }
      return t;
    };
    h += tinsel(ROPE_B, ['#7d8799', '#c9d1de', '#ffffff', '#9aa3b6', '#e6ebf3']) + tinsel(ROPE_A, ['#a8761a', '#ffe08a', '#f2c35b', '#fff4c9', '#c8901f']);
    for (let x = 80, i = 0; x < W; x += 160, i++) {
      h += discoBall(x, sagY(x, ROPE_A) + 3, 9, 10 + (i % 2) * 7, R);
      spans.push({ k: 'twinkle', x: x - 3, y: Math.round(sagY(x, ROPE_A) + 3 + 10 + (i % 2) * 7 + 6), i: i + 3 });
    }
    for (let x = 40, i = 0; x < W; x += 80, i++) {
      const y = sagY(x, ROPE_A) + 2; const L = 6 + (i % 3) * 5;
      h += `<circle cx="${x}" cy="${f1(y + L + 5)}" r="9" fill="#ffd23f" opacity=".22" filter="url(#gl)"/><path d="M${x} ${f1(y)} V${f1(y + L)}" stroke="#f2c35b" stroke-width=".7"/>${star5(x, y + L + 5, 6.2, 'fill="url(#gold)" stroke="#fff4c9" stroke-width=".6" filter="url(#sh)"')}`;
    }
    for (let x = 0; x < W + 1; x += 160) {
      h += `<g transform="translate(${x} 6)" filter="url(#sh)">${star5(0, 0, 8, 'fill="url(#gold)" stroke="#fff4c9" stroke-width=".8"')}<circle r="2" fill="#fff4c9"/></g>`;
    }
    for (let x = 12, i = 0; x < W; x += 26 + R() * 18, i++) spans.push({ k: 'twinkle', x: Math.round(x), y: Math.round(sagY(x, i % 2 ? ROPE_A : ROPE_B)), i });
  }

  if (season === 'carnaval') {
    // Serpentinas onduladas cruzando a faixa, serpentinas enroladas penduradas,
    // máscaras com plumas nos ganchos e confete parado.
    const cols = ['#ff4fa3', '#ffd23f', '#4fd1ff', '#3ff08c', '#a46bff', '#ff8a1f'];
    cols.slice(0, 4).forEach((c, j) => {
      let d = `M-20 ${6 + j * 3}`;
      for (let x = -20; x < W + 40; x += 20) d += ` Q${x + 10} ${f1(6 + j * 3 + (((x / 20) + j) % 2 ? 7 : -5))} ${x + 20} ${6 + j * 3}`;
      h += `<path d="${d}" stroke="#000" stroke-opacity=".3" stroke-width="3.4" fill="none" transform="translate(0 1.2)"/><path d="${d}" stroke="${c}" stroke-width="2.8" fill="none"/><path d="${d}" stroke="#fff" stroke-width=".8" fill="none" opacity=".45" transform="translate(0 -.6)"/>`;
    });
    for (let x = 22, i = 0; x < W; x += 34 + R() * 20, i++) {
      if (x % 160 > 135 || x % 160 < 25) continue;
      const c = cols[i % cols.length]; const n = 3 + Math.floor(R() * 3); let d = `M${f1(x)} ${12}`;
      for (let k = 0; k < n; k++) d += ` c4.6 0 4.6 4.4 0 4.4 c-4.6 0 -4.6 4.4 0 4.4`;
      h += `<path d="${d}" stroke="${c}" stroke-width="2.2" fill="none" stroke-linecap="round" filter="url(#sh)"/>`;
    }
    h += bulbWire(W, { period: 160, offset: 80, top: 16, sag: 9 }, ['#ff4fa3', '#ffd23f', '#4fd1ff', '#3ff08c', '#a46bff', '#ff8a1f'], spans, 26, (x) => x % 160 < 22 || x % 160 > 138);
    for (let x = 0, i = 0; x < W + 1; x += 160, i++) {
      [-9, 0, 9].forEach((dx, k) => {
        const L = 26 + (k % 2) * 8; const c = cols[(i + k * 2) % cols.length];
        h += `<path d="M${x + dx * 0.4} 26 Q${x + dx} ${26 + L / 2} ${x + dx} ${26 + L}" stroke="#ffd23f" stroke-width=".7" fill="none"/><g filter="url(#sh)"><circle cx="${x + dx}" cy="${26 + L + 3}" r="3.6" fill="${c}"/><circle cx="${x + dx}" cy="${26 + L + 3}" r="3.6" fill="url(#gloss)"/></g>`;
      });
      h += `<g filter="url(#sh)">${mask(x, 18, 1.2, ['#c21f8f', '#2a7bff', '#14a35b', '#7b2fbf'][i % 4], '#ffd23f', i % 2 === 1)}</g>`;
    }
    for (let i = 0; i < W / 9; i++) {
      const x = R() * W; const y = 2 + R() * 22; const c = pick(R, cols);
      h += R() < 0.5 ? `<circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(0.9 + R())}" fill="${c}"/>` : `<rect x="${f1(x)}" y="${f1(y)}" width="3.4" height="1.6" fill="${c}" transform="rotate(${Math.round(R() * 180)} ${f1(x)} ${f1(y)})"/>`;
    }
    for (let x = 60, i = 0; x < W; x += 30 + R() * 30, i++) {
      if (x % 160 > 140 || x % 160 < 20) continue;
      spans.push({ k: 'sequin', x: Math.round(x), y: Math.round(4 + R() * 16), i });
    }
  }

  if (season === 'halloween') {
    // Cordão escuro com abóboras acesas, morcegos e fantasminhas; teia no canto
    // e aranhas descendo (essas se mexem).
    const d = sagPath(W, ROPE_A);
    h += `<path d="${d}" stroke="#000" stroke-opacity=".4" stroke-width="2.4" fill="none" transform="translate(0 1)"/><path d="${d}" stroke="#3b2a1e" stroke-width="1.6" fill="none"/>`;
    h += cobweb(0, 0, 44);
    h += bulbWire(W, { period: 160, offset: 0, top: 3, sag: 7 }, ['#ff8a1f', '#a46bff', '#7dff5a', '#ff8a1f', '#ffd23f'], spans, 40, (x) => x % 160 < 16 || x % 160 > 144);
    const kinds = ['p', 'b', 'g', 'b'];
    for (let x = 20, i = 0; x < W; x += 40, i++) {
      const y = sagY(x, ROPE_A) + 1; const k = kinds[i % 4];
      if (k === 'p') {
        const L = 4 + (i % 3) * 3;
        h += `<path d="M${x} ${f1(y)} V${f1(y + L)}" stroke="#3b2a1e" stroke-width=".8"/><g filter="url(#sh)">${pumpkin(x, y + L + 11, 1.15)}</g>`;
        spans.push({ k: 'flame', x, y: Math.round(y + L + 11), i });
      } else if (k === 'b') {
        h += `<path d="M${x} ${f1(y)} V${f1(y + 4)}" stroke="#3b2a1e" stroke-width=".7"/><g filter="url(#sh)">${bat(x, y + 9, 1.15, '#1a0d26')}</g>`;
      } else {
        h += `<path d="M${x} ${f1(y)} V${f1(y + 3)}" stroke="#3b2a1e" stroke-width=".7"/><g filter="url(#sh)">${ghost(x, y + 11, 1.1)}</g>`;
      }
    }
    for (let x = 0; x < W + 1; x += 160) h += `<circle cx="${x}" cy="${ROPE_A.top}" r="2.4" fill="#3b2a1e"/><path d="M${x - 5} ${ROPE_A.top + 1} q5 -6 10 0" stroke="#7a2fbf" stroke-width="1.8" fill="none"/>`;
    for (let x = 150; x < W; x += 470) spans.push({ k: 'spider', x, y: 0, i: x });
  }

  if (season === 'festajunina') {
    // Dois varais de bandeirinhas cruzados e lanternas de papel nos ganchos.
    const cols = ['#e63946', '#f4a261', '#2a9d8f', '#ffd166', '#8338ec', '#06d6a0', '#ef476f', '#118ab2', '#ff8a1f'];
    h += bulbWire(W, { period: 160, offset: 0, top: 27, sag: 11 }, ['#ffd27a', '#ffb43d', '#fff1c2'], spans, 22, (x) => x % 160 < 16 || x % 160 > 144);
    {
      const o = ROPE_A; const d = sagPath(W, o);
      h += `<path d="${d}" stroke="#000" stroke-opacity=".3" stroke-width="1.6" fill="none" transform="translate(0 1)"/><path d="${d}" stroke="#e9dcc2" stroke-width="1" fill="none"/>`;
      for (let x = 10; x < W; x += 15) {
        if (Math.abs(((x % 160) + 160) % 160) < 9 || ((x % 160) + 160) % 160 > 151) continue;
        h += `<g filter="url(#sh)" transform="translate(${f1(x)} ${f1(sagY(x, o))}) scale(1.3) translate(${f1(-x)} ${f1(-sagY(x, o))})">${flag(x, sagY(x, o), sagSlope(x, o), pick(R, cols), Math.floor(R() * 4), R)}</g>`;
      }
    }
    for (let x = 0, i = 0; x < W + 1; x += 160, i++) {
      const cs = [['#e63946', '#ffd166'], ['#2a9d8f', '#f4a261'], ['#8338ec', '#ffd166'], ['#ff8a1f', '#e63946']][i % 4];
      h += lantern(x, ROPE_A.top - 1, 1.15, cs[0], cs[1]);
      spans.push({ k: 'lantern', x, y: ROPE_A.top + 15, i });
    }
  }

  if (season === 'aniversario') {
    // Bandeirolas com "PARABÉNS" e serpentinas; os balões amarrados se mexem.
    const word = 'PARABÉNS★'.split('');
    const cols = ['#ff5fa8', '#ffd23f', '#4fd1ff', '#3ff08c', '#a46bff', '#ff8a1f'];
    const d = sagPath(W, ROPE_A);
    h += `<path d="${d}" stroke="#000" stroke-opacity=".3" stroke-width="1.6" fill="none" transform="translate(0 1)"/><path d="${d}" stroke="#f4eefe" stroke-width="1" fill="none"/>`;
    let li = 0;
    h += bulbWire(W, { period: 160, offset: 0, top: 30, sag: 11 }, cols, spans, 26, (x) => x % 160 < 22 || x % 160 > 138);
    for (let x = 14; x < W; x += 20) {
      const off = ((x % 160) + 160) % 160;
      if (off < 12 || off > 148) continue;
      const y = sagY(x, ROPE_A); const a = sagSlope(x, ROPE_A); const ch = word[li % word.length]; const c = cols[li % cols.length]; li++;
      h += `<g transform="translate(${f1(x)} ${f1(y)}) rotate(${f1(a)})" filter="url(#sh)"><path d="M-9 0 H9 L0 21Z" fill="${c}"/><path d="M-9 0 H9 L0 21Z" fill="url(#gloss)" opacity=".3"/><path d="M-9 0 H9" stroke="#fff" stroke-width="1" opacity=".5"/>`
        + (ch === '★' ? star5(0, 6.6, 4.2, 'fill="#fff"') : `<text x="0" y="10.4" text-anchor="middle" font-family="Arial Black, Arial, sans-serif" font-weight="900" font-size="9.6" fill="#fff" stroke="#000" stroke-opacity=".25" stroke-width=".6">${ch}</text>`)
        + '</g>';
    }
    for (let x = 30, i = 0; x < W; x += 52 + R() * 30, i++) {
      const c = cols[(i + 2) % cols.length]; let dd = `M${f1(x)} ${f1(sagY(x, ROPE_A) + 2)}`;
      for (let k = 0; k < 3; k++) dd += ' c4 0 4 4 0 4 c-4 0 -4 4 0 4';
      if (((x % 160) + 160) % 160 > 20 && ((x % 160) + 160) % 160 < 140) h += `<path d="${dd}" stroke="${c}" stroke-width="1.6" fill="none" opacity=".9"/>`;
    }
    for (let x = 0, i = 0; x < W + 1; x += 160, i++) {
      h += `<g transform="translate(${x} ${ROPE_A.top})" filter="url(#sh)"><path d="M0 0 c-5 -5 -9 1 0 0 c9 -6 6 5 0 0" fill="none" stroke="#ffd23f" stroke-width="2"/><circle r="1.6" fill="#ffd23f"/></g>`;
      spans.push({ k: 'balloon', x: x - 9, y: ROPE_A.top, i: i * 2, c: cols[(i * 2) % cols.length] });
      spans.push({ k: 'balloon', x: x + 9, y: ROPE_A.top, i: i * 2 + 1, c: cols[(i * 2 + 3) % cols.length] });
    }
  }
  return { svg: `${h}</svg>`, spans };
}

// ---------- Cena do banner da comunidade (parte de baixo) ----------
export function bannerArt(season, year = new Date().getFullYear()) {
  const R = seeded(season.length * 977 + 13);
  let h = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 220 112" preserveAspectRatio="xMidYMax slice"><defs>'
    + DEF_SHADOW + DEF_GOLD + DEF_GLOSS + DEF_PGLOW + DEF_FIRE + DEF_BLUR;
  const sky = (a, b, c) => `<linearGradient id="sky" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="${a}" stop-opacity="0"/><stop offset=".35" stop-color="${a}" stop-opacity=".8"/><stop offset=".72" stop-color="${b}"/><stop offset="1" stop-color="${c}"/></linearGradient>`;

  if (season === 'anonovo') {
    h += `${sky('#060a22', '#151a45', '#2a1d4f')}</defs><rect width="220" height="112" fill="url(#sky)"/>${stars(R, 34, 220, 28, 70)}`;
    h += burst(R, 52, 46, 17, ['#ffd23f', '#fff1b0']) + burst(R, 116, 36, 22, ['#ff5fa8', '#ffd1ea']) + burst(R, 176, 48, 15, ['#4fd1ff', '#c4f1ff']);
    for (let i = 0; i < 18; i++) h += spark(R() * 220, 30 + R() * 40, 1 + R() * 1.6, pick(R, ['#ffd23f', '#fff', '#ff9ad0']), 0.8);
    h += '<path d="M116 92 Q114 70 116 50" stroke="#ffd9a0" stroke-width=".7" fill="none" stroke-dasharray="1.5 2" opacity=".7"/>';
    let city = '';
    for (let x = -4; x < 224;) {
      const w = 9 + R() * 14; const hh = 12 + R() * 26; const top = 94 - hh;
      city += `<rect x="${f1(x)}" y="${f1(top)}" width="${f1(w)}" height="${f1(hh + 2)}" fill="${R() < 0.5 ? '#0d0f26' : '#131536'}"/>`;
      if (R() < 0.25) city += `<path d="M${f1(x + w / 2)} ${f1(top)} v-6" stroke="#0d0f26" stroke-width="1.2"/><circle cx="${f1(x + w / 2)}" cy="${f1(top - 6)}" r=".9" fill="#ff5a64"/>`;
      for (let wy = top + 3; wy < 90; wy += 4) for (let wx = x + 2; wx < x + w - 2.5; wx += 3.4) if (R() < 0.38) city += `<rect x="${f1(wx)}" y="${f1(wy)}" width="1.6" height="1.8" fill="${R() < 0.8 ? '#ffd56b' : '#ffe9b8'}" opacity="${f1(0.6 + R() * 0.4)}"/>`;
      x += w + 0.6;
    }
    h += city + '<rect y="94" width="220" height="18" fill="#0a0c22"/>';
    for (let i = 0; i < 26; i++) { const x = R() * 220; h += `<rect x="${f1(x)}" y="${f1(96 + R() * 14)}" width="${f1(3 + R() * 8)}" height=".8" fill="${pick(R, ['#ffd56b', '#ff5fa8', '#4fd1ff'])}" opacity="${f1(0.25 + R() * 0.4)}"/>`; }
    h += `<text x="110" y="108" text-anchor="middle" font-family="Georgia, serif" font-style="italic" font-weight="700" font-size="12" fill="url(#gold)" opacity=".95">${year}</text>`;
  }

  if (season === 'carnaval') {
    h += `${sky('#1a0630', '#4a0f5c', '#7a1a6a')}</defs><rect width="220" height="112" fill="url(#sky)"/>`;
    [[20, '#ff4fa3'], [110, '#ffd23f'], [200, '#4fd1ff']].forEach(([x, c]) => { h += `<path d="M${x} 112 L${x - 26} 20 L${x + 26} 20Z" fill="${c}" opacity=".12"/>`; });
    h += stars(R, 16, 220, 28, 55, 0.8);
    let crowd = 'M0 112 V94 ';
    for (let x = 0; x <= 220; x += 7) crowd += `Q${x + 3.5} ${f1(84 + R() * 6)} ${x + 7} ${f1(93 + R() * 3)} `;
    h += `<path d="${crowd}V112Z" fill="#1c0a2a"/>`;
    for (let i = 0; i < 30; i++) h += `<circle cx="${f1(R() * 220)}" cy="${f1(88 + R() * 8)}" r=".9" fill="${pick(R, ['#ffd23f', '#ff4fa3', '#4fd1ff', '#3ff08c'])}"/>`;
    // Carro alegórico: base com saia brilhante, máscara gigante e leque de plumas.
    h += '<g transform="translate(110 100)" filter="url(#sh)">';
    ['#ff4fa3', '#ffd23f', '#4fd1ff', '#3ff08c', '#a46bff', '#ff8a1f', '#ff4fa3', '#ffd23f', '#4fd1ff'].forEach((c, i) => {
      const a = -80 + i * 20;
      h += `<path d="M0 -26 L${f1(Math.sin((a * Math.PI) / 180) * 46)} ${f1(-26 - Math.cos((a * Math.PI) / 180) * 46)}" stroke="${c}" stroke-width="7" stroke-linecap="round" opacity=".95"/><path d="M0 -26 L${f1(Math.sin((a * Math.PI) / 180) * 44)} ${f1(-26 - Math.cos((a * Math.PI) / 180) * 44)}" stroke="#fff" stroke-width="1" stroke-dasharray="2 3" opacity=".5"/>`;
    });
    h += `${mask(0, -26, 1.9, '#c21f8f', '#ffd23f')}<path d="M-50 -6 Q0 -16 50 -6 L46 6 H-46Z" fill="url(#gold)"/><path d="M-46 6 H46 V10 H-46Z" fill="#7a1a6a"/>`;
    for (let i = 0; i < 12; i++) h += `<circle cx="${-44 + i * 8}" cy="0" r="1.6" fill="${['#fff', '#ff4fa3', '#4fd1ff'][i % 3]}"/>`;
    h += '</g>';
    for (let i = 0; i < 70; i++) {
      const x = R() * 220; const y = 24 + R() * 86; const c = pick(R, ['#ffd23f', '#ff4fa3', '#4fd1ff', '#3ff08c', '#fff', '#a46bff']);
      h += R() < 0.5 ? `<circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(0.6 + R() * 0.9)}" fill="${c}"/>` : `<rect x="${f1(x)}" y="${f1(y)}" width="2.6" height="1.2" fill="${c}" transform="rotate(${Math.round(R() * 180)} ${f1(x)} ${f1(y)})"/>`;
    }
  }

  if (season === 'halloween') {
    h += `${sky('#0d0418', '#2a0f3e', '#3d1440')}<radialGradient id="moon" cx=".5" cy=".5" r=".5"><stop offset=".55" stop-color="#ffe9b0"/><stop offset=".7" stop-color="#ffcf6b" stop-opacity=".35"/><stop offset="1" stop-color="#ff9a3d" stop-opacity="0"/></radialGradient></defs>`;
    h += `<rect width="220" height="112" fill="url(#sky)"/>${stars(R, 24, 220, 26, 70, 0.8)}<circle cx="150" cy="52" r="30" fill="url(#moon)"/><circle cx="150" cy="52" r="16" fill="#fff1c7"/><circle cx="144" cy="48" r="3.4" fill="#f0d9a0" opacity=".7"/><circle cx="156" cy="57" r="2.4" fill="#f0d9a0" opacity=".7"/>`;
    h += bat(138, 44, 0.7, '#120818') + bat(162, 38, 0.5, '#120818') + bat(96, 40, 0.55, '#120818') + bat(60, 50, 0.4, '#120818');
    h += '<path d="M-10 112 V90 Q40 74 92 80 Q140 60 190 74 Q210 78 230 84 V112Z" fill="#160a20"/>';
    // Casa assombrada no morro.
    h += '<g transform="translate(150 78)" fill="#0d0614"><path d="M-22 4 V-16 L-12 -28 L-2 -16 V-22 L6 -36 L14 -22 V-10 L22 -18 L28 -10 V4Z"/><rect x="4" y="-44" width="3" height="10"/><path d="M5.5 -46 l-3 3 h6z"/></g>';
    [[136, 64], [144, 66], [154, 54], [158, 62], [168, 70], [134, 72]].forEach(([x, y]) => { h += `<rect x="${x}" y="${y}" width="3.4" height="4" fill="#ffb43d"/><rect x="${x - 2}" y="${y - 2}" width="7.4" height="8" fill="#ffb43d" opacity=".25" filter="url(#gl)"/>`; });
    // Árvore torta à esquerda.
    h += '<path d="M28 96 C30 80 26 70 30 58 C24 52 14 52 8 44 M30 66 C38 58 46 60 52 52 M29 58 C32 48 28 40 34 32 M33 38 C38 34 42 36 46 30 M12 47 C10 42 6 40 2 40" stroke="#0d0614" stroke-width="3" fill="none" stroke-linecap="round"/>';
    [[64, 96], [80, 98], [100, 96]].forEach(([x, y], i) => { h += `<path d="M${x - 4} ${y} V${y - 9} Q${x} ${y - 14} ${x + 4} ${y - 9} V${y}Z" fill="#2c2238"/><path d="M${x - 1.6} ${y - 8} h3.2 M${x} ${y - 9.6} v4" stroke="#4a3f58" stroke-width=".7"/>${i === 1 ? '' : ''}`; });
    h += '<path d="M0 104 Q60 96 120 102 T220 100 V112 H0Z" fill="#0f0718"/>';
    h += pumpkin(46, 102, 0.7) + pumpkin(118, 104, 0.85) + pumpkin(196, 102, 0.6);
    h += '<path d="M0 98 Q55 92 110 98 T220 96" stroke="#b9a6ff" stroke-width="7" fill="none" opacity=".12" filter="url(#bk)"/>';
  }

  if (season === 'festajunina') {
    h += `${sky('#0a1030', '#1c2350', '#3a2a40')}</defs><rect width="220" height="112" fill="url(#sky)"/>${stars(R, 30, 220, 26, 64)}`;
    [[40, 38, '#e63946'], [176, 34, '#ffd166'], [96, 30, '#ff8a1f']].forEach(([x, y, c]) => { h += `<g opacity=".85">${lantern(x, y, 0.5, c, '#fff1b0')}</g><circle cx="${x}" cy="${y + 12}" r="1.2" fill="#ffd56b" filter="url(#gl)"/>`; });
    [[-10, 56, 230, 56, 8], [-10, 64, 230, 62, 6]].forEach(([x0, y0, x1, y1, sag]) => {
      h += `<path d="M${x0} ${y0} Q110 ${y0 + sag * 2} ${x1} ${y1}" stroke="#e9dcc2" stroke-width=".5" fill="none"/>`;
      for (let x = -4; x < 224; x += 8) {
        const t = (x - x0) / (x1 - x0); const y = (1 - t) * (1 - t) * y0 + 2 * t * (1 - t) * (y0 + sag * 2) + t * t * y1;
        h += `<path d="M${f1(x - 3)} ${f1(y)} h6 v6 l-3 -2 l-3 2z" fill="${pick(R, ['#e63946', '#f4a261', '#2a9d8f', '#ffd166', '#8338ec', '#06d6a0', '#ef476f'])}"/>`;
      }
    });
    h += '<path d="M0 112 V92 Q60 86 110 90 T220 88 V112Z" fill="#3a2414"/><path d="M0 100 Q70 96 130 100 T220 98 V112 H0Z" fill="#4a2e18"/>';
    // Barraquinhas dos lados.
    [[10, '#e63946'], [178, '#2a9d8f']].forEach(([x, c]) => {
      h += `<rect x="${x}" y="78" width="32" height="18" fill="#7a4a24"/><rect x="${x + 3}" y="82" width="26" height="8" fill="#2a1a0e"/><rect x="${x + 6}" y="84" width="4" height="4" fill="#ffd56b" opacity=".9"/><rect x="${x + 14}" y="84" width="4" height="4" fill="#ffd56b" opacity=".9"/><rect x="${x + 22}" y="84" width="4" height="4" fill="#ffd56b" opacity=".9"/>`;
      for (let k = 0; k < 6; k++) h += `<path d="M${x - 3 + k * 6.3} 72 h6.3 v6 q-3.15 3 -6.3 0z" fill="${k % 2 ? '#fff' : c}"/>`;
    });
    // Mastro de São João.
    h += '<path d="M150 96 V46" stroke="#8a5a2e" stroke-width="2"/><rect x="146" y="46" width="12" height="9" fill="#ffd166"/><circle cx="152" cy="50.5" r="2.4" fill="#e63946"/><path d="M146 55 l2 3 l2 -3 l2 3 l2 -3 l2 3 l2 -3" stroke="#e63946" stroke-width=".8" fill="none"/>';
    h += bonfire(100, 100, 0.95);
    for (let i = 0; i < 14; i++) h += `<circle cx="${f1(94 + R() * 14)}" cy="${f1(40 + R() * 22)}" r="${f1(0.5 + R() * 0.6)}" fill="#ffd27a" opacity="${f1(0.5 + R() * 0.5)}"/>`;
  }

  if (season === 'aniversario') {
    h += `${sky('#1d0f45', '#4a2378', '#7a2a7a')}</defs><rect width="220" height="112" fill="url(#sky)"/>`;
    for (let i = 0; i < 60; i++) {
      const x = R() * 220; const y = 22 + R() * 80; const c = pick(R, ['#ffd23f', '#ff5fa8', '#4fd1ff', '#3ff08c', '#fff', '#a46bff']);
      h += R() < 0.5 ? `<circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(0.5 + R() * 0.9)}" fill="${c}" opacity=".85"/>` : `<rect x="${f1(x)}" y="${f1(y)}" width="2.4" height="1.1" fill="${c}" transform="rotate(${Math.round(R() * 180)} ${f1(x)} ${f1(y)})"/>`;
    }
    [[22, 58, '#ff5fa8'], [36, 50, '#ffd23f'], [14, 46, '#4fd1ff'], [196, 54, '#3ff08c'], [184, 46, '#a46bff'], [206, 42, '#ff8a1f']].forEach(([x, y, c]) => { h += balloon(x, y, 1.05, c, 40); });
    h += '<path d="M0 112 V96 Q110 88 220 96 V112Z" fill="#2a1450"/><rect x="40" y="96" width="140" height="16" fill="#3a1d66"/><path d="M40 96 H180" stroke="#ffd23f" stroke-width="1.2" opacity=".6"/>';
    h += cake(110, 96, 0.95);
  }
  return `${h}</svg>`;
}

// ---------- Cena do cartão do selo (360×190) ----------
export function cardArt(season, year = new Date().getFullYear()) {
  const R = seeded(season.length * 4219 + 7);
  let h = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 190" preserveAspectRatio="xMidYMid slice"><defs>${DEF_SHADOW}${DEF_GOLD}${DEF_SILVER}${DEF_GLOSS}${DEF_PGLOW}${DEF_FIRE}${DEF_BLUR}`;
  const bg = (a, b, c) => `<linearGradient id="hs" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="${a}"/><stop offset=".65" stop-color="${b}"/><stop offset="1" stop-color="${c}"/></linearGradient>`;

  if (season === 'anonovo') {
    h += `${bg('#05081e', '#141a46', '#2b1d50')}</defs><rect width="360" height="190" fill="url(#hs)"/>${stars(R, 70, 360, 0, 130, 1.2)}`;
    h += burst(R, 70, 52, 34, ['#ffd23f', '#fff1b0', '#ffb43d'], 22) + burst(R, 290, 48, 38, ['#ff5fa8', '#ffd1ea'], 22) + burst(R, 182, 30, 24, ['#4fd1ff', '#c4f1ff'], 18) + burst(R, 330, 110, 18, ['#3ff08c', '#d4ffe8'], 14) + burst(R, 24, 112, 16, ['#a46bff', '#e6d6ff'], 14);
    for (let i = 0; i < 30; i++) h += spark(R() * 360, R() * 150, 1 + R() * 2.2, pick(R, ['#ffd23f', '#fff', '#ff9ad0', '#9be7ff']), 0.85);
    h += `<text x="180" y="112" text-anchor="middle" font-family="Georgia, serif" font-style="italic" font-weight="700" font-size="58" fill="#000" opacity=".35" transform="translate(0 3)">${year}</text>`
      + `<text x="180" y="112" text-anchor="middle" font-family="Georgia, serif" font-style="italic" font-weight="700" font-size="58" fill="url(#gold)" stroke="#fff4c9" stroke-width=".8">${year}</text>`;
    // Duas taças brindando, com respingos.
    const glass = (x, a) => `<g transform="translate(${x} 176) rotate(${a})" filter="url(#sh)"><path d="M-9 -58 H9 L7 -34 Q0 -26 -7 -34Z" fill="#ffe9a8" opacity=".9"/><path d="M-8.4 -52 H8.4 L7 -34 Q0 -26 -7 -34Z" fill="#f2c35b"/><path d="M-9 -58 H9 L7 -34 Q0 -26 -7 -34Z" fill="url(#gloss)" opacity=".55"/><path d="M0 -30 V-6" stroke="#e8edf5" stroke-width="2.4"/><ellipse cx="0" cy="-4" rx="10" ry="2.6" fill="#e8edf5"/><circle cx="-3" cy="-44" r="1" fill="#fff"/><circle cx="2" cy="-40" r=".8" fill="#fff"/><circle cx="0" cy="-48" r=".7" fill="#fff"/></g>`;
    h += glass(160, -14) + glass(200, 14);
    for (let i = 0; i < 8; i++) { const a = -Math.PI / 2 + (i - 3.5) * 0.3; h += `<circle cx="${f1(180 + Math.cos(a) * (14 + R() * 8))}" cy="${f1(118 + Math.sin(a) * (14 + R() * 8))}" r="${f1(1 + R())}" fill="#fff1b0"/>`; }
    h += '<path d="M0 182 Q180 168 360 182 V190 H0Z" fill="#0a0c22"/>';
    for (let i = 0; i < 40; i++) { const x = R() * 360; const y = 150 + R() * 36; h += `<rect x="${f1(x)}" y="${f1(y)}" width="3" height="1.4" fill="${pick(R, ['#ffd23f', '#ff5fa8', '#4fd1ff', '#fff'])}" transform="rotate(${Math.round(R() * 180)} ${f1(x)} ${f1(y)})"/>`; }
  }

  if (season === 'carnaval') {
    h += `${bg('#1a0630', '#541265', '#8a1f6e')}</defs><rect width="360" height="190" fill="url(#hs)"/>`;
    [[40, '#ff4fa3'], [180, '#ffd23f'], [320, '#4fd1ff']].forEach(([x, c]) => { h += `<path d="M${x} 190 L${x - 46} 0 L${x + 46} 0Z" fill="${c}" opacity=".1"/>`; });
    // Serpentinas atravessando a cena.
    ['#ff4fa3', '#ffd23f', '#4fd1ff', '#3ff08c'].forEach((c, j) => {
      let d = `M-20 ${30 + j * 34}`;
      for (let x = -20; x < 380; x += 40) d += ` q20 ${j % 2 ? 18 : -18} 40 0`;
      h += `<path d="${d}" stroke="${c}" stroke-width="3" fill="none" opacity=".55"/>`;
    });
    h += '<g transform="translate(180 108)" filter="url(#sh)">';
    ['#a46bff', '#ff4fa3', '#ffd23f', '#4fd1ff', '#3ff08c', '#ff8a1f', '#ff4fa3', '#ffd23f', '#4fd1ff', '#a46bff', '#3ff08c'].forEach((c, i) => {
      const a = ((-100 + i * 20) * Math.PI) / 180; const L = 70 + (i % 2) * 10;
      const x2 = Math.sin(a) * L; const y2 = -Math.cos(a) * L;
      h += `<path d="M0 -10 Q${f1(x2 * 0.5 + 6)} ${f1(y2 * 0.5)} ${f1(x2)} ${f1(y2 - 10)}" stroke="${c}" stroke-width="10" stroke-linecap="round" fill="none"/><path d="M0 -10 Q${f1(x2 * 0.5 + 6)} ${f1(y2 * 0.5)} ${f1(x2)} ${f1(y2 - 10)}" stroke="#fff" stroke-width="1.2" stroke-dasharray="3 3" fill="none" opacity=".55"/>`;
    });
    h += `${mask(0, -6, 3.6, '#c21f8f', '#ffd23f')}</g>`;
    h += mask(54, 150, 1.5, '#2a7bff', '#ffd23f') + mask(306, 150, 1.5, '#14a35b', '#ff4fa3', true);
    for (let i = 0; i < 120; i++) {
      const x = R() * 360; const y = R() * 190; const c = pick(R, ['#ffd23f', '#ff4fa3', '#4fd1ff', '#3ff08c', '#fff', '#a46bff', '#ff8a1f']);
      h += R() < 0.5 ? `<circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(0.7 + R() * 1.2)}" fill="${c}"/>` : `<rect x="${f1(x)}" y="${f1(y)}" width="3.6" height="1.7" fill="${c}" transform="rotate(${Math.round(R() * 180)} ${f1(x)} ${f1(y)})"/>`;
    }
  }

  if (season === 'halloween') {
    h += `${bg('#0b0316', '#2a0e3e', '#3a1238')}<radialGradient id="moon" cx=".5" cy=".5" r=".5"><stop offset=".5" stop-color="#ffe9b0"/><stop offset=".7" stop-color="#ffcf6b" stop-opacity=".3"/><stop offset="1" stop-color="#ff9a3d" stop-opacity="0"/></radialGradient></defs>`;
    h += `<rect width="360" height="190" fill="url(#hs)"/>${stars(R, 50, 360, 0, 120)}<circle cx="262" cy="62" r="56" fill="url(#moon)"/><circle cx="262" cy="62" r="28" fill="#fff1c7"/><circle cx="252" cy="54" r="5" fill="#f0d9a0" opacity=".7"/><circle cx="272" cy="70" r="3.6" fill="#f0d9a0" opacity=".7"/><circle cx="268" cy="50" r="2" fill="#f0d9a0" opacity=".7"/>`;
    h += bat(246, 50, 1.2, '#120818') + bat(284, 40, 0.8, '#120818') + bat(206, 34, 0.9, '#120818') + bat(320, 66, 0.6, '#120818') + bat(150, 46, 0.7, '#120818');
    h += '<path d="M-10 190 V146 Q70 120 150 130 Q230 104 300 122 Q340 130 370 140 V190Z" fill="#170a22"/>';
    h += '<g transform="translate(262 128)" fill="#0d0614"><path d="M-36 6 V-26 L-20 -44 L-4 -26 V-34 L10 -58 L24 -34 V-16 L36 -28 L46 -16 V6Z"/><rect x="7" y="-70" width="5" height="14"/><path d="M9.5 -72 l-5 5 h10z"/></g>';
    [[238, 108], [250, 110], [266, 92], [272, 104], [290, 116], [236, 120]].forEach(([x, y]) => { h += `<rect x="${x}" y="${y}" width="5" height="6" fill="#ffb43d"/><rect x="${x - 3}" y="${y - 3}" width="11" height="12" fill="#ffb43d" opacity=".25" filter="url(#gl)"/>`; });
    h += '<path d="M46 160 C50 134 42 116 50 96 C40 86 22 86 12 72 M50 110 C64 96 78 100 88 86 M48 96 C54 80 46 66 56 52 M54 62 C62 56 70 58 76 48 M16 76 C12 68 6 64 0 64" stroke="#0d0614" stroke-width="5" fill="none" stroke-linecap="round"/>';
    h += '<path d="M60 50 v20" stroke="#cfc6ff" stroke-width=".6"/><g transform="translate(60 74)"><ellipse rx="3.4" ry="4" fill="#1a0d26"/><circle cy="-4" r="2.4" fill="#1a0d26"/><path d="M-3 -2 l-5 -3 M-3 0 l-6 0 M-3 2 l-5 3 M3 -2 l5 -3 M3 0 l6 0 M3 2 l5 3" stroke="#1a0d26" stroke-width=".9"/><circle cx="-.9" cy="-4.4" r=".5" fill="#ff5a64"/><circle cx=".9" cy="-4.4" r=".5" fill="#ff5a64"/></g>';
    h += '<path d="M0 172 Q90 160 180 168 T360 164 V190 H0Z" fill="#0f0718"/>';
    h += `<g filter="url(#sh)">${pumpkin(150, 162, 2.1)}${pumpkin(196, 170, 1.4)}${pumpkin(106, 172, 1.1)}</g>${ghost(330, 150, 1.8)}${cobweb(0, 0, 70)}`;
    h += '<path d="M0 176 Q80 166 170 176 T360 170" stroke="#b9a6ff" stroke-width="14" fill="none" opacity=".12" filter="url(#bk)"/>';
  }

  if (season === 'festajunina') {
    h += `${bg('#080e2c', '#1c2350', '#43283c')}</defs><rect width="360" height="190" fill="url(#hs)"/>${stars(R, 60, 360, 0, 110)}`;
    h += '<circle cx="306" cy="34" r="13" fill="#fff6d8"/><circle cx="312" cy="30" r="12" fill="#121a44"/>';
    [[-10, 22, 370, 26, 14, 12], [-10, 44, 370, 40, 10, 11]].forEach(([x0, y0, x1, y1, sag, step]) => {
      const cy = y0 + sag * 2;
      h += `<path d="M${x0} ${y0} Q180 ${cy} ${x1} ${y1}" stroke="#e9dcc2" stroke-width=".8" fill="none"/>`;
      for (let x = -4; x < 366; x += step) {
        const t = (x - x0) / (x1 - x0); const y = (1 - t) * (1 - t) * y0 + 2 * t * (1 - t) * cy + t * t * y1;
        const a = (Math.atan((2 * (1 - t) * (cy - y0) + 2 * t * (y1 - cy)) / (x1 - x0)) * 180) / Math.PI;
        h += flag(x, y, a, pick(R, ['#e63946', '#f4a261', '#2a9d8f', '#ffd166', '#8338ec', '#06d6a0', '#ef476f', '#118ab2']), Math.floor(R() * 4), R);
      }
    });
    [[48, 74, '#e63946', '#ffd166'], [312, 70, '#2a9d8f', '#f4a261']].forEach(([x, y, a, b]) => { h += `${lantern(x, y, 1.5, a, b)}<circle cx="${x}" cy="${y + 20}" r="10" fill="url(#fg)"/>`; });
    h += '<path d="M0 190 V150 Q90 140 180 146 T360 142 V190Z" fill="#3a2414"/><path d="M0 166 Q100 158 190 164 T360 160 V190H0Z" fill="#4e3019"/>';
    // Chapéu de palha e espigas de milho do lado esquerdo.
    h += '<g transform="translate(64 162)" filter="url(#sh)"><ellipse cx="0" cy="0" rx="30" ry="7" fill="#e6b65a"/><path d="M-15 -1 Q-14 -20 0 -21 Q14 -20 15 -1Z" fill="#f2c96e"/><path d="M-15 -4 Q0 -1 15 -4 V-1 Q0 2 -15 -1Z" fill="#c8202c"/><path d="M-26 -1 Q0 6 26 -1 M-20 -3 l1 3 M-10 -2 l1 3 M0 -1 l1 3 M10 -2 l1 3 M20 -3 l1 3" stroke="#b68a38" stroke-width=".7" fill="none"/><path d="M-6 -21 l-1 -3 M4 -21 l1 -3" stroke="#b68a38" stroke-width=".7"/></g>';
    [[108, 176, -24], [120, 178, 18]].forEach(([x, y, a]) => {
      h += `<g transform="translate(${x} ${y}) rotate(${a})" filter="url(#sh)"><path d="M0 0 C-6 -10 -5 -26 0 -32 C5 -26 6 -10 0 0Z" fill="#ffd23f"/>`;
      for (let k = 0; k < 5; k++) h += `<path d="M-3.6 ${-6 - k * 5} H3.6" stroke="#e0a91a" stroke-width=".7"/>`;
      h += '<path d="M0 0 C-10 -6 -12 -18 -8 -26 C-6 -14 -3 -8 0 0Z M0 0 C10 -6 12 -18 8 -26 C6 -14 3 -8 0 0Z" fill="#4f9a3a"/></g>';
    });
    h += bonfire(220, 168, 2);
    for (let i = 0; i < 30; i++) h += `<circle cx="${f1(200 + R() * 40)}" cy="${f1(40 + R() * 70)}" r="${f1(0.6 + R() * 0.9)}" fill="#ffd27a" opacity="${f1(0.4 + R() * 0.6)}"/>`;
    h += '<g transform="translate(320 178)" filter="url(#sh)"><path d="M-12 0 H12 L9 -12 H-9Z" fill="#7a4a24"/><path d="M-9 -12 H9" stroke="#5a3418" stroke-width="1"/><ellipse cx="0" cy="-14" rx="10" ry="3.6" fill="#f2e2c0"/><circle cx="-4" cy="-15" r="2" fill="#fff8e6"/><circle cx="1" cy="-16" r="2.2" fill="#fff8e6"/><circle cx="5" cy="-14.6" r="1.8" fill="#fff8e6"/><path d="M-3 -20 q1 -3 0 -5 M2 -21 q1 -3 0 -5" stroke="#fff" stroke-width=".8" fill="none" opacity=".5"/></g>';
  }

  if (season === 'aniversario') {
    h += `${bg('#160b3a', '#3e1e70', '#6a2378')}</defs><rect width="360" height="190" fill="url(#hs)"/>`;
    [[60, '#ff5fa8'], [300, '#4fd1ff']].forEach(([x, c]) => { h += `<circle cx="${x}" cy="60" r="60" fill="${c}" opacity=".12" filter="url(#bk)"/>`; });
    // Bandeirolas no alto.
    let li = 0;
    h += '<path d="M-10 6 Q180 46 370 6" stroke="#f4eefe" stroke-width=".8" fill="none"/>';
    for (let x = 8; x < 360; x += 22) {
      const t = (x + 10) / 380; const y = (1 - t) * (1 - t) * 6 + 2 * t * (1 - t) * 46 + t * t * 6;
      const a = (Math.atan((2 * (1 - t) * 40 + 2 * t * -40) / 380) * 180) / Math.PI;
      h += `<g transform="translate(${f1(x)} ${f1(y)}) rotate(${f1(a)})"><path d="M-9 0 H9 L0 20Z" fill="${['#ff5fa8', '#ffd23f', '#4fd1ff', '#3ff08c', '#a46bff', '#ff8a1f'][li++ % 6]}"/><path d="M-9 0 H9 L0 20Z" fill="url(#gloss)" opacity=".3"/></g>`;
    }
    [[44, 92, '#ff5fa8'], [70, 74, '#ffd23f'], [28, 66, '#4fd1ff'], [94, 100, '#a46bff'], [312, 92, '#3ff08c'], [290, 72, '#ff8a1f'], [334, 64, '#ff5fa8'], [268, 100, '#4fd1ff']].forEach(([x, y, c]) => { h += balloon(x, y, 2, c, 44); });
    h += '<path d="M0 190 V164 Q180 150 360 164 V190Z" fill="#2a1450"/>';
    // Presentes.
    [[96, 164, 30, 22, '#ff5fa8', '#ffd23f'], [252, 166, 26, 20, '#4fd1ff', '#fff'], [276, 170, 16, 14, '#3ff08c', '#ff5fa8']].forEach(([x, y, w, hh, c, r]) => {
      h += `<g filter="url(#sh)"><rect x="${x}" y="${y - hh}" width="${w}" height="${hh}" rx="2" fill="${c}"/><rect x="${x}" y="${y - hh}" width="${w}" height="${hh}" rx="2" fill="url(#gloss)" opacity=".3"/><rect x="${x - 1}" y="${y - hh - 3}" width="${w + 2}" height="6" rx="1.5" fill="${c}"/><rect x="${x + w / 2 - 1.8}" y="${y - hh - 3}" width="3.6" height="${hh + 3}" fill="${r}"/><path d="M${x + w / 2} ${y - hh - 3} c-9 -9 -14 1 0 0 c9 -9 14 1 0 0" fill="none" stroke="${r}" stroke-width="2.4"/></g>`;
    });
    h += cake(180, 168, 2);
    for (let i = 0; i < 90; i++) {
      const x = R() * 360; const y = R() * 190; const c = pick(R, ['#ffd23f', '#ff5fa8', '#4fd1ff', '#3ff08c', '#fff', '#a46bff']);
      h += R() < 0.5 ? `<circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(0.6 + R())}" fill="${c}" opacity=".9"/>` : `<rect x="${f1(x)}" y="${f1(y)}" width="3.4" height="1.5" fill="${c}" transform="rotate(${Math.round(R() * 180)} ${f1(x)} ${f1(y)})"/>`;
    }
  }
  return `${h}</svg>`;
}

// ---------- Selo da barra de cima (ícone colorido, 26×26) ----------
export function badgeArt(season) {
  const R = seeded(season.length * 11);
  let h = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 36 36" width="26" height="26"><defs>${DEF_GOLD}${DEF_GLOSS}${DEF_PGLOW}${DEF_FIRE}${DEF_SHADOW}${DEF_BLUR}</defs>`;
  if (season === 'anonovo') h += burst(R, 18, 18, 15, ['#ffd23f', '#ff5fa8', '#4fd1ff'], 12) + star5(18, 18, 6, 'fill="url(#gold)" stroke="#fff4c9" stroke-width=".8"');
  if (season === 'carnaval') h += mask(20, 23, 1.05, '#c21f8f', '#ffd23f');
  if (season === 'halloween') h += pumpkin(18, 20, 1.45, false);
  if (season === 'festajunina') h += bonfire(18, 33, 0.62, false);
  if (season === 'aniversario') h += cake(18, 32, 0.44);
  return `${h}</svg>`;
}

// ---------- Detalhes pequenos (variáveis de CSS em eventos.css) ----------
// Chapéu no seu avatar e o enfeite do canto do campo de mensagem.
export function hatArt(season) {
  const o = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 30">';
  if (season === 'anonovo') return `${o}<defs>${DEF_GOLD}</defs><path d="M8 27 L20 2 L32 27Z" fill="#1b1f4a"/><path d="M11 21 L29 21 L30.6 24.4 L9.4 24.4Z M14.4 14 L25.6 14 L26.8 16.6 L13.2 16.6Z" fill="url(#gold)"/><rect x="6" y="25" width="28" height="4" rx="2" fill="url(#gold)"/><circle cx="20" cy="3" r="3.2" fill="#ffd23f"/><path d="M16 9 l1 -1 1 1 -1 1z M22 18 l1 -1 1 1 -1 1z" fill="#fff"/></svg>`;
  if (season === 'carnaval') return `${o}<defs>${DEF_GOLD}${DEF_GLOSS}</defs>${mask(22, 22, 1.08, '#c21f8f', '#ffd23f')}</svg>`;
  if (season === 'halloween') return `${o}<path d="M2 26 Q20 20 38 26 Q20 31 2 26Z" fill="#4a2c7a" stroke="#9b7be0" stroke-width=".8"/><path d="M11 25 L17 3 Q20 0 23 5 L26 13 L30 11 L29 15 L29 25Z" fill="#5a3596" stroke="#9b7be0" stroke-width=".8"/><path d="M17 4 L13.4 22" stroke="#7d56c4" stroke-width="1.2" opacity=".7"/><path d="M11.6 21.6 Q20 19.6 28.6 21.6 L28.8 24.4 Q20 22.4 11.2 24.4Z" fill="#ff8a1f"/><rect x="18" y="20.4" width="4" height="4" fill="#ffd23f"/><rect x="19.2" y="21.6" width="1.6" height="1.6" fill="#5a3596"/></svg>`;
  if (season === 'festajunina') return `${o}<ellipse cx="20" cy="24" rx="19" ry="5" fill="#e6b65a"/><path d="M10 23 Q10 8 20 7 Q30 8 30 23Z" fill="#f2c96e"/><path d="M10 20 Q20 22.4 30 20 V23 Q20 25.4 10 23Z" fill="#c8202c"/><path d="M3 24 Q20 28.6 37 24 M7 22.6 l.8 2.4 M13 23.4 l.8 2.4 M20 24 l.8 2.4 M27 23.4 l.8 2.4 M33 22.6 l.8 2.4" stroke="#b68a38" stroke-width=".7" fill="none"/></svg>`;
  if (season === 'aniversario') return `${o}<path d="M9 28 L19 1 L31 26Z" fill="#ff5fa8"/><path d="M12.6 20 L28.4 18.6 L29.8 22.4 L11.2 24Z M15.4 12.6 L25.4 11.6 L26.6 14.6 L14.2 15.6Z" fill="#ffd23f"/><path d="M17.4 6 L22.6 5.6 L23.4 7.6 L16.6 8.2Z" fill="#4fd1ff"/><circle cx="19" cy="2.4" r="2.6" fill="#ffd23f"/><circle cx="14" cy="19" r="1" fill="#fff"/><circle cx="24" cy="14" r="1" fill="#fff"/></svg>`;
  return '';
}
export function cornerArt(season) {
  const o = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 44 34"><defs>${DEF_GOLD}${DEF_GLOSS}${DEF_PGLOW}${DEF_FIRE}${DEF_SHADOW}${DEF_BLUR}</defs>`;
  if (season === 'anonovo') return `${o}<g transform="translate(16 34) rotate(-16)"><path d="M-6 -30 H6 L4.6 -15 Q0 -10 -4.6 -15Z" fill="#f2c35b"/><path d="M-6 -30 H6 L4.6 -15 Q0 -10 -4.6 -15Z" fill="url(#gloss)" opacity=".5"/><path d="M0 -12 V-2" stroke="#e8edf5" stroke-width="1.6"/><ellipse cx="0" cy="-1.4" rx="5" ry="1.4" fill="#e8edf5"/></g><g transform="translate(28 34) rotate(16)"><path d="M-6 -30 H6 L4.6 -15 Q0 -10 -4.6 -15Z" fill="#f2c35b"/><path d="M-6 -30 H6 L4.6 -15 Q0 -10 -4.6 -15Z" fill="url(#gloss)" opacity=".5"/><path d="M0 -12 V-2" stroke="#e8edf5" stroke-width="1.6"/><ellipse cx="0" cy="-1.4" rx="5" ry="1.4" fill="#e8edf5"/></g>${spark(22, 5, 4, '#fff1b0')}${spark(14, 8, 2, '#fff')}${spark(31, 9, 2.4, '#fff')}</svg>`;
  if (season === 'carnaval') return `${o}${mask(22, 20, 1.2, '#2a7bff', '#ffd23f')}</svg>`;
  if (season === 'halloween') return `${o}${pumpkin(22, 21, 1.35)}</svg>`;
  if (season === 'festajunina') return `${o}${lantern(22, 2, 1.25, '#e63946', '#ffd166')}</svg>`;
  if (season === 'aniversario') return `${o}<g filter="url(#sh)"><rect x="10" y="14" width="24" height="18" rx="2" fill="#ff5fa8"/><rect x="9" y="11" width="26" height="6" rx="1.5" fill="#ff5fa8"/><rect x="20" y="11" width="4" height="21" fill="#ffd23f"/><rect x="9" y="19" width="26" height="3" fill="#ffd23f"/><path d="M22 11 c-9 -9 -14 1 0 0 c9 -9 14 1 0 0" fill="none" stroke="#ffd23f" stroke-width="2.4"/><rect x="10" y="14" width="24" height="18" rx="2" fill="url(#gloss)" opacity=".3"/></g></svg>`;
  return '';
}
/** Tira que repete em cima do campo de mensagem. */
export function edgeArt(season) {
  const o = '<svg xmlns="http://www.w3.org/2000/svg" width="40" height="9" viewBox="0 0 40 9">';
  if (season === 'anonovo') return `${o}<path d="M0 3 Q10 6 20 3 T40 3" stroke="#f2c35b" stroke-width="1.6" fill="none"/>${spark(10, 4.6, 3, '#fff1b0')}${spark(30, 3, 2, '#fff')}</svg>`;
  if (season === 'carnaval') return `${o}<circle cx="3" cy="3" r="1.6" fill="#ff4fa3"/><rect x="9" y="2" width="4" height="1.8" fill="#ffd23f" transform="rotate(25 11 3)"/><circle cx="18" cy="5" r="1.4" fill="#4fd1ff"/><rect x="24" y="2.4" width="4" height="1.8" fill="#3ff08c" transform="rotate(-30 26 3)"/><circle cx="34" cy="3.4" r="1.5" fill="#a46bff"/></svg>`;
  if (season === 'halloween') return `${o}<path d="M0 0 H40 V2.4 Q36 2.4 35 5 Q34 7.6 33 5 Q32 2.4 26 2.6 Q23 2.8 22 6.4 Q21 9 20 6.4 Q19 2.8 12 2.6 Q8 2.6 7 4.6 Q6 6.6 5 4.6 Q4 2.6 0 2.6Z" fill="#7a2fbf"/><path d="M0 0 H40 V1.2 H0Z" fill="#ff8a1f"/></svg>`;
  if (season === 'festajunina') return `${o}<path d="M0 1 Q20 3 40 1" stroke="#e9dcc2" stroke-width=".6" fill="none"/><path d="M2 1.4 h6 v6 l-3 -2 l-3 2z" fill="#e63946"/><path d="M12 2 h6 v6 l-3 -2 l-3 2z" fill="#ffd166"/><path d="M22 2 h6 v6 l-3 -2 l-3 2z" fill="#2a9d8f"/><path d="M32 1.4 h6 v6 l-3 -2 l-3 2z" fill="#8338ec"/></svg>`;
  if (season === 'aniversario') return `${o}<path d="M0 1 Q20 3 40 1" stroke="#f4eefe" stroke-width=".6" fill="none"/><path d="M2 1.4 h7 l-3.5 6.4z" fill="#ff5fa8"/><path d="M12 2 h7 l-3.5 6.4z" fill="#ffd23f"/><path d="M22 2 h7 l-3.5 6.4z" fill="#4fd1ff"/><path d="M32 1.4 h7 l-3.5 6.4z" fill="#3ff08c"/></svg>`;
  return '';
}

/** Balão pendurado pelo barbante (enfeite que balança no varal do Aniversário). */
export function balloonIcon(c) {
  return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="-9 0 18 32" width="18" height="32"><defs><radialGradient id="g" cx=".34" cy=".32" r=".8"><stop offset="0" stop-color="#fff" stop-opacity=".9"/><stop offset=".25" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".35"/></radialGradient></defs>'
    + '<path d="M0 0 q2 4 0 8 t0 4" stroke="#f4eefe" stroke-width=".7" fill="none"/>'
    + `<path d="M-1.4 11 L0 12.8 L1.4 11Z" fill="${c}"/><path d="M0 12.4 C-6 12.4 -7.6 18 -6.6 22.4 C-5.6 26.6 -2.6 30.6 0 31 C2.6 30.6 5.6 26.6 6.6 22.4 C7.6 18 6 12.4 0 12.4Z" fill="${c}"/>`
    + '<path d="M0 12.4 C-6 12.4 -7.6 18 -6.6 22.4 C-5.6 26.6 -2.6 30.6 0 31 C2.6 30.6 5.6 26.6 6.6 22.4 C7.6 18 6 12.4 0 12.4Z" fill="url(#g)"/><ellipse cx="-2.6" cy="17.4" rx="1.2" ry="2.4" fill="#fff" opacity=".6" transform="rotate(20 -2.6 17.4)"/></svg>';
}
/** Aranha (desce e sobe pelo fio no varal do Halloween). */
export function spiderIcon() {
  return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="-9 -8 18 16" width="18" height="16"><g stroke="#140a1e" stroke-width="1.1" fill="none" stroke-linecap="round"><path d="M-3 -1 Q-6 -5 -8 -3 M-3 0.5 Q-7 -1 -8.5 1 M-3 2 Q-6 3 -7 6 M-2.5 3 Q-4 5.5 -4 7.5 M3 -1 Q6 -5 8 -3 M3 0.5 Q7 -1 8.5 1 M3 2 Q6 3 7 6 M2.5 3 Q4 5.5 4 7.5"/></g><ellipse cx="0" cy="2" rx="3.6" ry="4.2" fill="#1d1030"/><circle cx="0" cy="-2.6" r="2.4" fill="#1d1030"/><circle cx="-.9" cy="-3" r=".6" fill="#ff5a64"/><circle cx=".9" cy="-3" r=".6" fill="#ff5a64"/><path d="M-1.4 1 h2.8 M-1 3 h2" stroke="#7a2fbf" stroke-width=".7"/></svg>';
}
