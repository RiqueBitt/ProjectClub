// Desenhos do Natal "Detalhado" (Configurações → Aparência → Estilo de eventos).
// Tudo é vetor feito à mão em código (sem imagem baixada nem gerada por IA):
// cada função devolve um texto SVG. O que é parado vira uma imagem só
// (guirlanda, banner, chão de neve) pra não pesar a página; só as lâmpadas
// e a neve se mexem (ChristmasDecor.jsx).

// Números "aleatórios" fixos: o desenho sai igual em toda abertura.
function seeded(seed) {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
}

export const BULB_COLORS = ['#ff3d4a', '#ffd23f', '#3ff08c', '#5bc0ff', '#ffe8c2', '#ff7ad1'];

// Geometria do varal, compartilhada entre a imagem e as lâmpadas.
export const GARLAND = { hook: 160, sag: 10, top: 8, height: 60 };
export function garlandY(x) {
  const t = (x % GARLAND.hook) / GARLAND.hook;
  return GARLAND.top + GARLAND.sag * 4 * t * (1 - t);
}

const f1 = (n) => Math.round(n * 10) / 10;

/** Pingentes de gelo + neve na borda da barra + guirlanda, laços e enfeites. */
export function garlandSvg(width, { gelo = true, guirlanda = true } = {}) {
  const W = Math.max(200, Math.ceil(width));
  const H = GARLAND.height;
  const R = seeded(W + 7);
  const Y = garlandY;
  let h = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><defs>`
    + '<linearGradient id="ice" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".98"/><stop offset=".55" stop-color="#d9ecff" stop-opacity=".75"/><stop offset="1" stop-color="#a9d2ff" stop-opacity="0"/></linearGradient>'
    + '<radialGradient id="ball" cx=".34" cy=".3" r=".8"><stop offset="0" stop-color="#fff" stop-opacity=".95"/><stop offset=".18" stop-color="#fff" stop-opacity=".25"/><stop offset=".4" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".45"/></radialGradient>'
    + '<linearGradient id="vel" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#f04452"/><stop offset=".55" stop-color="#b8121e"/><stop offset="1" stop-color="#6e0a12"/></linearGradient>'
    + '<linearGradient id="gold" x1="0" x2="1" y1="0" y2="1"><stop offset="0" stop-color="#fff2c2"/><stop offset=".45" stop-color="#f2c35b"/><stop offset="1" stop-color="#9c6a1c"/></linearGradient>'
    + '<filter id="sh" x="-20%" y="-20%" width="140%" height="170%"><feDropShadow dx="0" dy="2" stdDeviation="1.6" flood-color="#000" flood-opacity=".55"/></filter>'
    + '</defs>';

  if (gelo) {
    let cap = 'M0 0 ';
    for (let x = 0; x <= W; x += 10) cap += `Q${x + 5} ${f1(3 + R() * 4)} ${x + 10} ${f1(1.5 + R() * 2.5)} `;
    cap += `L${W} 0Z`;
    h += `<path d="${cap}" fill="#f6f9ff" filter="url(#sh)"/>`;
    for (let x = 4; x < W; x += 7 + R() * 10) {
      const L = R() < 0.18 ? 10 + R() * 12 : 2.5 + R() * 6;
      const w = 1.8 + R() * 2.4;
      h += `<path d="M${f1(x - w)} 2 Q${f1(x - w * 0.2)} ${f1(2 + L * 0.55)} ${f1(x)} ${f1(2 + L)} Q${f1(x + w * 0.2)} ${f1(2 + L * 0.55)} ${f1(x + w)} 2Z" fill="url(#ice)"/>`;
      if (L > 10) h += `<circle cx="${f1(x)}" cy="${f1(4 + L)}" r=".9" fill="#dff0ff" opacity=".9"/>`;
    }
  }

  if (guirlanda) {
    const needles = (front) => {
      let o = '';
      const dark = ['#0a2a17', '#0f3a21', '#14482a'];
      const light = ['#1f6b3d', '#2a8a50', '#35a05d', '#4fb672'];
      for (let x = 0; x < W; x += front ? 2.2 : 1.8) {
        const y = Y(x) + (front ? 1 : -1);
        for (let k = 0; k < 2; k++) {
          const a = R() * Math.PI * 2;
          const l = (front ? 4.5 : 5) + R() * 5.5;
          const c = front ? light[Math.floor(R() * light.length)] : dark[Math.floor(R() * dark.length)];
          o += `<line x1="${f1(x)}" y1="${f1(y)}" x2="${f1(x + Math.cos(a) * l)}" y2="${f1(y + Math.sin(a) * l * 0.75)}" stroke="${c}"/>`;
        }
      }
      return o;
    };
    h += `<g stroke-width="1.5" stroke-linecap="round" filter="url(#sh)">${needles(false)}</g>`;
    // Fita de veludo enrolada, com filete dourado.
    let d = '';
    for (let x = 0; x <= W; x += 3) d += `${x ? 'L' : 'M'}${x} ${f1(Y(x) + Math.sin(x / 20) * 4.5 + 1)} `;
    h += `<path d="${d}" stroke="#6e0a12" stroke-width="4.6" fill="none" stroke-linecap="round" transform="translate(0,1)"/>`
      + `<path d="${d}" stroke="url(#vel)" stroke-width="3.8" fill="none" stroke-linecap="round"/>`
      + `<path d="${d}" stroke="#ff8a93" stroke-width=".7" fill="none" opacity=".55" transform="translate(0,-1)"/>`
      + `<path d="${d}" stroke="url(#gold)" stroke-width=".8" fill="none" opacity=".9" transform="translate(0,1.8)"/>`;
    h += `<g stroke-width="1.2" stroke-linecap="round">${needles(true)}</g>`;
    // Neve nas pontas.
    for (let x = 3; x < W; x += 9 + R() * 10) h += `<ellipse cx="${f1(x)}" cy="${f1(Y(x) - 3.5 + R() * 2)}" rx="${f1(2 + R() * 2.5)}" ry="1.4" fill="#f6f9ff" opacity=".9"/>`;
    // Festão dourado.
    let tin = '';
    for (let x = 0; x < W; x += 2) {
      if (R() < 0.55) {
        const y = Y(x) + Math.sin(x / 9) * 3.2 + 2.5;
        tin += `<line x1="${x}" y1="${f1(y)}" x2="${f1(x + (R() - 0.5) * 3)}" y2="${f1(y + (R() - 0.5) * 3.5)}" stroke="${R() < 0.3 ? '#fff4cc' : '#e6b34a'}"/>`;
      }
    }
    h += `<g stroke-width=".9" opacity=".85">${tin}</g>`;
    // Pinhas douradas e frutinhas.
    for (let x = 24; x < W; x += 50 + R() * 26) {
      const y = Y(x) + R() * 4 - 2;
      if (R() < 0.45) {
        h += `<g transform="translate(${f1(x)} ${f1(y)}) rotate(${Math.round(R() * 40 - 20)})"><ellipse cx="0" cy="3.5" rx="3" ry="4.8" fill="#5a3418"/>`
          + [0, 2, 4, 6].map((k) => `<path d="M-2.9 ${k} q2.9 1.9 5.8 0" stroke="#e6b34a" stroke-width=".9" fill="none" opacity=".85"/>`).join('') + '</g>';
      } else {
        h += `<path d="M${f1(x - 5)} ${f1(y - 2)} q2.5 -4 5 -1 q2.5 -4 5 1" fill="#1f7a43"/>`;
        for (let k = 0; k < 3; k++) {
          const bx = f1(x + (k - 1) * 3.2); const by = f1(y + (k % 2) * 2.3);
          h += `<circle cx="${bx}" cy="${by}" r="2.1" fill="#c4101c"/><circle cx="${bx}" cy="${by}" r="2.1" fill="url(#ball)"/>`;
        }
      }
    }
    // Enfeites pendurados no meio de cada curva: bola, estrela, sino.
    const { hook } = GARLAND;
    for (let x = hook / 2, n = 0; x < W; x += hook, n++) {
      const y = Y(x) + 4; const L = 3 + (n % 2) * 3; const cy = y + L + 6;
      h += `<line x1="${x}" y1="${f1(y)}" x2="${x}" y2="${f1(y + L)}" stroke="#d9b25a" stroke-width=".8"/>`;
      if (n % 3 === 0) {
        const c = ['#c8202c', '#1f6fb8', '#7b2fbf'][(n / 3) % 3];
        h += `<g filter="url(#sh)"><rect x="${x - 2.4}" y="${f1(y + L - 1)}" width="4.8" height="3.6" rx="1" fill="url(#gold)"/><circle cx="${x}" cy="${f1(cy)}" r="7" fill="${c}"/><circle cx="${x}" cy="${f1(cy)}" r="7" fill="url(#ball)"/></g>`
          + `<path d="M${x - 7} ${f1(cy)} Q${x} ${f1(cy + 3.6)} ${x + 7} ${f1(cy)}" stroke="url(#gold)" stroke-width="1.2" fill="none"/>`;
      } else if (n % 3 === 1) {
        h += `<g filter="url(#sh)" transform="translate(${x} ${f1(cy - 1)}) scale(.75)"><path d="M0 -11 L3.2 -3.6 11 -3.4 4.9 1.6 7 9.3 0 4.9 -7 9.3 -4.9 1.6 -11 -3.4 -3.2 -3.6Z" fill="url(#gold)" stroke="#fff3c4" stroke-width=".7"/></g>`;
      } else {
        h += `<g filter="url(#sh)" transform="translate(${x} ${f1(cy - 5)}) scale(.75)"><path d="M-8 12 Q-8 0 0 -2 Q8 0 8 12 L10 14 H-10Z" fill="url(#gold)"/><circle cx="0" cy="15" r="2.4" fill="#9c6a1c"/></g><path d="M${x - 3} ${f1(cy - 6.5)} q3 -4 6 0" stroke="#c8202c" stroke-width="1.6" fill="none"/>`;
      }
    }
    // Laços de veludo nos ganchos.
    for (let x = 0; x <= W; x += hook) {
      h += `<g transform="translate(${x} ${GARLAND.top}) scale(.8)" filter="url(#sh)"><path d="M0 1 C-6 -14 -24 -10 -20 2 C-18 8 -8 6 0 3Z" fill="url(#vel)"/><path d="M0 1 C6 -14 24 -10 20 2 C18 8 8 6 0 3Z" fill="url(#vel)"/>`
        + '<path d="M-14 -4 C-10 -6 -6 -3 -3 0" stroke="#ff8a93" stroke-width="1" fill="none" opacity=".7"/><path d="M14 -4 C10 -6 6 -3 3 0" stroke="#ff8a93" stroke-width="1" fill="none" opacity=".7"/>'
        + '<path d="M-2 3 C-6 12 -10 20 -12 30 L-6 27 L-4 33 C-2 22 -1 12 0 4Z" fill="url(#vel)"/><path d="M2 3 C6 12 10 20 12 30 L6 27 L4 33 C2 22 1 12 0 4Z" fill="#8f0e19"/>'
        + '<ellipse cx="0" cy="2" rx="4.6" ry="4" fill="url(#vel)" stroke="url(#gold)" stroke-width="1.4"/></g>';
    }
  }
  return `${h}</svg>`;
}

/** Vilarejo nevado à noite, com aurora, lua, montanhas e o trenó dourado. */
export function villageSvg() {
  const R = seeded(2412);
  let h = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 220 112" preserveAspectRatio="xMidYMax slice"><defs>'
    + '<linearGradient id="sky" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#050c1f" stop-opacity="0"/><stop offset=".35" stop-color="#0b1838" stop-opacity=".75"/><stop offset=".7" stop-color="#16294f"/><stop offset="1" stop-color="#2b3560"/></linearGradient>'
    + '<linearGradient id="aur" x1="0" x2="1"><stop offset="0" stop-color="#3cf0a0" stop-opacity="0"/><stop offset=".45" stop-color="#3cf0a0" stop-opacity=".55"/><stop offset=".8" stop-color="#7a6bff" stop-opacity=".3"/><stop offset="1" stop-color="#7a6bff" stop-opacity="0"/></linearGradient>'
    + '<radialGradient id="win" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#ffd56b" stop-opacity=".7"/><stop offset="1" stop-color="#ffd56b" stop-opacity="0"/></radialGradient>'
    + '<linearGradient id="mt" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#e9f0ff"/><stop offset=".3" stop-color="#7f8fb8"/><stop offset="1" stop-color="#2b3760"/></linearGradient>'
    + '<filter id="bl"><feGaussianBlur stdDeviation="2.5"/></filter></defs>'
    + '<rect width="220" height="112" fill="url(#sky)"/>'
    + '<path d="M-10 48 C40 18 90 56 140 30 S220 36 240 22" stroke="url(#aur)" stroke-width="16" fill="none" filter="url(#bl)"/>';
  for (let i = 0; i < 40; i++) h += `<circle cx="${f1(R() * 220)}" cy="${f1(30 + R() * 34)}" r="${f1(R() * 0.8 + 0.2)}" fill="#fff" opacity="${f1(0.35 + R() * 0.6)}"/>`;
  h += '<circle cx="182" cy="40" r="20" fill="#fff8e1" opacity=".08"/><circle cx="182" cy="40" r="9" fill="#fff6d8"/><circle cx="179" cy="38" r="1.8" fill="#efe2b6" opacity=".7"/>';
  h += '<path d="M40 46 Q75 34 112 36" stroke="#ffe9b0" stroke-width=".7" stroke-dasharray="1 3" fill="none" opacity=".8"/>';
  h += '<g fill="#f6d98c" transform="translate(114 28) scale(.42)"><path d="M0 9 q7 5 16 0 l2 -6 h-11 l-2 -3 h-5z"/>'
    + [24, 38, 52].map((x) => `<g transform="translate(${x} 3)"><ellipse cx="4" cy="4" rx="5.2" ry="2.3"/><path d="M8 2 l3 -4 M1 6 l-1 4.5 M7 6 l1.2 4.5" stroke="#f6d98c" stroke-width="1"/><circle cx="9" cy="1.6" r="1.5"/></g>`).join('')
    + '<path d="M16 5 L60 5" stroke="#f6d98c" stroke-width=".6"/></g>';
  h += '<path d="M-10 84 L30 54 L58 74 L92 48 L130 76 L170 58 L230 86Z" fill="url(#mt)" opacity=".85"/>';
  h += '<path d="M0 86 Q60 72 120 80 T220 76 V112 H0Z" fill="#d3def2"/>';
  for (let i = 0; i < 10; i++) {
    const x = 4 + i * 23 + R() * 8; const hh = 13 + R() * 11;
    h += `<path d="M${f1(x)} ${f1(86 - hh)} l7 ${f1(hh * 0.45)} h-3 l6 ${f1(hh * 0.55)} h-20 l6 -${f1(hh * 0.55)} h-3z" fill="${R() < 0.5 ? '#14432b' : '#1b5636'}"/><path d="M${f1(x)} ${f1(86 - hh)} l4 4 h-8z" fill="#f4f8ff" opacity=".9"/>`;
  }
  [[22, 84, 24, 16, '#7a3b2a'], [56, 83, 30, 19, '#8c2f2f'], [146, 85, 24, 15, '#5b4a3a'], [176, 82, 30, 18, '#7a3b2a']].forEach(([x, y, w, hh, c]) => {
    h += `<ellipse cx="${x + w / 2}" cy="${y + 4}" rx="${w * 0.9}" ry="5" fill="url(#win)"/><rect x="${x}" y="${y - hh}" width="${w}" height="${hh}" fill="${c}"/><path d="M${x - 3} ${y - hh + 1} L${x + w / 2} ${y - hh - 11} L${x + w + 3} ${y - hh + 1}Z" fill="#f6f9ff"/>`;
    [[x + 4, y - hh + 5], [x + w - 10, y - hh + 5]].forEach(([wx, wy]) => { h += `<rect x="${wx}" y="${wy}" width="6" height="6" fill="#ffd56b"/><path d="M${wx + 3} ${wy} v6 M${wx} ${wy + 3} h6" stroke="${c}" stroke-width=".8"/>`; });
    h += `<rect x="${x + w / 2 - 3}" y="${y - 7}" width="6" height="7" fill="#3a2418"/>`;
    for (let k = 0; k < 6; k++) h += `<circle cx="${f1(x - 2 + k * (w + 4) / 5)}" cy="${y - hh + 1}" r=".9" fill="${['#ff5a64', '#ffd56b', '#5bc0ff'][k % 3]}"/>`;
  });
  h += '<g transform="translate(108 58)"><path d="M0 0 L8 11 H4.5 L11 20 H5.5 L13 29 H-13 L-5.5 20 H-11 L-4.5 11 H-8Z" fill="#17603a"/><path d="M0 -4 l1.2 2.6 2.8.2-2.1 1.8.7 2.8-2.6-1.5-2.6 1.5.7-2.8-2.1-1.8 2.8-.2z" fill="#ffd56b"/></g>';
  h += '<path d="M0 96 Q80 88 140 94 T220 90 V112 H0Z" fill="#f6f9ff"/>';
  return `${h}</svg>`;
}

/** Monte de neve do chão (repete na horizontal). */
export function driftSvg() {
  const R = seeded(99);
  let d = 'M0 24 L0 14 ';
  for (let x = 0; x < 240; x += 24) d += `Q${x + 12} ${f1(4 + R() * 8)} ${x + 24} ${f1(10 + R() * 6)} `;
  d += 'L240 14 L240 24Z';
  return '<svg xmlns="http://www.w3.org/2000/svg" width="240" height="24" viewBox="0 0 240 24" preserveAspectRatio="none"><defs><linearGradient id="g" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#c9d8ef"/></linearGradient></defs>'
    + `<path d="${d}" fill="url(#g)"/></svg>`;
}

/** Cena do cartão do selo: árvore, presentes, boneco de neve e pinguim. */
export function cardSceneSvg() {
  const R = seeded(1225);
  const cx = 180;
  let h = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 190" preserveAspectRatio="xMidYMid slice"><defs>'
    + '<linearGradient id="hs" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#060f26"/><stop offset=".7" stop-color="#1c1a3e"/><stop offset="1" stop-color="#3a2346"/></linearGradient>'
    + '<radialGradient id="tg" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#ffcf66" stop-opacity=".55"/><stop offset="1" stop-color="#ffcf66" stop-opacity="0"/></radialGradient>'
    + '<linearGradient id="aur" x1="0" x2="1"><stop offset="0" stop-color="#3cf0a0" stop-opacity="0"/><stop offset=".5" stop-color="#3cf0a0" stop-opacity=".5"/><stop offset="1" stop-color="#a16bff" stop-opacity="0"/></linearGradient>'
    + '<linearGradient id="tier" x1="0" x2="1"><stop offset="0" stop-color="#0d4426"/><stop offset=".45" stop-color="#1f8a4c"/><stop offset=".7" stop-color="#29a35a"/><stop offset="1" stop-color="#0f4f2c"/></linearGradient>'
    + '<radialGradient id="sb" cx=".38" cy=".32" r=".75"><stop offset="0" stop-color="#fff"/><stop offset=".7" stop-color="#eaf1fb"/><stop offset="1" stop-color="#b9c9e2"/></radialGradient>'
    + '<radialGradient id="orn" cx=".34" cy=".3" r=".8"><stop offset="0" stop-color="#fff" stop-opacity=".95"/><stop offset=".25" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".45"/></radialGradient>'
    + '<linearGradient id="gold" x1="0" x2="1" y1="0" y2="1"><stop offset="0" stop-color="#fff2c2"/><stop offset=".45" stop-color="#f2c35b"/><stop offset="1" stop-color="#9c6a1c"/></linearGradient>'
    + '<filter id="bk"><feGaussianBlur stdDeviation="3"/></filter><filter id="gl" x="-100%" y="-100%" width="300%" height="300%"><feGaussianBlur stdDeviation="2"/></filter><filter id="sh"><feDropShadow dx="0" dy="2" stdDeviation="1.5" flood-opacity=".5"/></filter></defs>'
    + '<rect width="360" height="190" fill="url(#hs)"/><path d="M-20 54 C60 12 140 74 220 32 S330 42 380 20" stroke="url(#aur)" stroke-width="26" fill="none" filter="url(#bk)"/>';
  for (let i = 0; i < 80; i++) h += `<circle cx="${f1(R() * 360)}" cy="${f1(R() * 120)}" r="${f1(R() * 1.2 + 0.2)}" fill="#fff" opacity="${f1(0.3 + R() * 0.7)}"/>`;
  h += '<circle cx="302" cy="38" r="34" fill="#fff8e1" opacity=".07"/><circle cx="302" cy="38" r="16" fill="#fff6d8"/><circle cx="297" cy="34" r="3" fill="#efe2b6" opacity=".6"/><circle cx="307" cy="43" r="2" fill="#efe2b6" opacity=".6"/>';
  for (let i = 0; i < 14; i++) h += `<circle cx="${f1(R() * 360)}" cy="${f1(60 + R() * 70)}" r="${f1(5 + R() * 9)}" fill="${['#ffd56b', '#ff5a64', '#5bc0ff', '#ff7ad1'][i % 4]}" opacity="${f1(0.12 + R() * 0.12)}" filter="url(#bk)"/>`;
  h += '<path d="M0 148 Q90 128 180 144 T360 136 V190 H0Z" fill="#d6e2f3"/><path d="M0 160 Q100 146 190 158 T360 150 V190 H0Z" fill="#f6f9ff"/>';
  for (let i = 0; i < 30; i++) h += `<circle cx="${f1(R() * 360)}" cy="${f1(152 + R() * 36)}" r="${f1(R() * 0.9 + 0.3)}" fill="#fff" opacity=".95"/>`;
  h += `<circle cx="${cx}" cy="100" r="92" fill="url(#tg)"/><ellipse cx="${cx}" cy="168" rx="80" ry="8" fill="#ffd56b" opacity=".22" filter="url(#bk)"/>`;
  h += `<rect x="${cx - 7}" y="118" width="14" height="34" fill="#4a2b14"/><rect x="${cx - 7}" y="118" width="5" height="34" fill="#5e3a1c"/>`;
  [[24, 66], [44, 90], [66, 112], [88, 136]].forEach(([y, w]) => {
    h += `<path d="M${cx} ${y} L${cx + w / 2} ${y + 34} Q${cx + w / 4} ${y + 39} ${cx} ${y + 37} Q${cx - w / 4} ${y + 39} ${cx - w / 2} ${y + 34}Z" fill="url(#tier)" filter="url(#sh)"/>`
      + `<path d="M${cx - w / 2 + 3} ${y + 33} Q${cx - w / 4} ${y + 37} ${cx} ${y + 35} Q${cx + w / 4} ${y + 37} ${cx + w / 2 - 3} ${y + 33}" stroke="#f6f9ff" stroke-width="2.8" fill="none" opacity=".9"/>`;
  });
  [[50, 24, 30], [80, 40, 44], [110, 54, 58], [140, 62, 64]].forEach(([y, l, r]) => { h += `<path d="M${cx - l} ${y} Q${cx} ${y + 13} ${cx + r} ${y + 2}" stroke="url(#gold)" stroke-width="2.4" fill="none"/>`; });
  [[60, 28], [94, 44], [124, 58]].forEach(([y, w]) => {
    for (let k = 0; k < 8; k++) {
      const t = k / 7; const x = f1(cx - w + t * w * 2); const yy = f1(y + Math.sin(t * Math.PI) * 7);
      const c = ['#ffd56b', '#ff5a64', '#5bc0ff', '#ff7ad1'][k % 4];
      h += `<circle cx="${x}" cy="${yy}" r="4" fill="${c}" opacity=".45" filter="url(#gl)"/><circle cx="${x}" cy="${yy}" r="1.5" fill="#fff"/>`;
    }
  });
  [[166, 48, '#e2323f'], [194, 58, '#5bc0ff'], [158, 78, '#f2c35b'], [205, 86, '#e2323f'], [172, 100, '#7b2fbf'], [150, 120, '#e2323f'], [214, 120, '#f2c35b'], [186, 128, '#5bc0ff'], [136, 146, '#f2c35b'], [226, 148, '#e2323f']]
    .forEach(([x, y, c]) => { h += `<circle cx="${x}" cy="${y}" r="4.6" fill="${c}"/><circle cx="${x}" cy="${y}" r="4.6" fill="url(#orn)"/>`; });
  h += `<g transform="translate(${cx} 20)"><circle r="22" fill="#ffd56b" opacity=".28" filter="url(#bk)"/><path d="M0 -12 l3.6 7.8 8.4 .8-6.4 5.6 1.9 8.3-7.5-4.4-7.5 4.4 1.9-8.3-6.4-5.6 8.4-.8z" fill="url(#gold)" stroke="#fff3c4" stroke-width=".9"/></g>`;
  [[112, 152, 28, 24, '#c8202c', '#f2c35b'], [142, 162, 20, 15, '#1f6fb8', '#fff'], [212, 154, 26, 22, '#1f8a4c', '#f2c35b'], [240, 163, 16, 13, '#7b2fbf', '#f2c35b']].forEach(([x, y, w, hh, c, r]) => {
    h += `<g filter="url(#sh)"><rect x="${x}" y="${y}" width="${w}" height="${hh}" rx="2" fill="${c}"/><rect x="${x}" y="${y}" width="${w}" height="${hh}" rx="2" fill="url(#orn)" opacity=".35"/><rect x="${x - 1}" y="${y - 3}" width="${w + 2}" height="6" rx="1.5" fill="${c}"/><rect x="${x + w / 2 - 1.8}" y="${y - 3}" width="3.6" height="${hh + 3}" fill="${r}"/><rect x="${x - 1}" y="${f1(y + hh * 0.42)}" width="${w + 2}" height="3" fill="${r}"/><path d="M${x + w / 2} ${y - 3} c-9 -9 -14 1 0 0 c9 -9 14 1 0 0" fill="none" stroke="${r}" stroke-width="2.4"/></g>`;
  });
  h += '<g transform="translate(58 112)" filter="url(#sh)"><ellipse cx="0" cy="44" rx="22" ry="20" fill="url(#sb)"/><circle cx="0" cy="18" r="15" fill="url(#sb)"/><circle cx="0" cy="-4" r="11" fill="url(#sb)"/><rect x="-12" y="-20" width="24" height="4" rx="1.5" fill="#1d1f26"/><rect x="-8" y="-35" width="16" height="16" rx="1.5" fill="#1d1f26"/><rect x="-8" y="-23" width="16" height="3" fill="#c8202c"/><path d="M4 -24 q4 -4 7 -1" stroke="#1f7a43" stroke-width="2" fill="none"/><circle cx="9" cy="-24" r="1.6" fill="#d4121f"/><circle cx="-4" cy="-6" r="1.5" fill="#222"/><circle cx="4" cy="-6" r="1.5" fill="#222"/><path d="M-4 1 q4 3 8 0" stroke="#222" stroke-width="1" fill="none" stroke-dasharray="1 1.4"/><path d="M0 -3 l11 1.6 -11 1.6z" fill="#f08a24"/><circle cx="-7" cy="-1" r="2" fill="#ff9aa6" opacity=".55"/><circle cx="7" cy="-1" r="2" fill="#ff9aa6" opacity=".55"/><path d="M-11 5 q11 6 22 0 l-2 4 q-9 4 -18 0z" fill="#c8202c"/><path d="M6 8 l3 12 4 -1 -3 -11z" fill="#a3141f"/><circle cx="0" cy="14" r="1.6" fill="#222"/><circle cx="0" cy="21" r="1.6" fill="#222"/><path d="M-14 14 l-16 -12 M-24 6 l-4 -6 M14 14 l16 -10 M24 8 l5 -4" stroke="#5a3418" stroke-width="2" stroke-linecap="round"/></g>';
  h += '<g transform="translate(298 130)" filter="url(#sh)"><ellipse cx="0" cy="22" rx="17" ry="22" fill="#151b2a"/><ellipse cx="0" cy="26" rx="11" ry="16" fill="url(#sb)"/><circle cx="0" cy="-2" r="13" fill="#151b2a"/><ellipse cx="0" cy="1" rx="9" ry="8" fill="url(#sb)"/><circle cx="-4" cy="-1" r="1.9" fill="#111"/><circle cx="4" cy="-1" r="1.9" fill="#111"/><circle cx="-3.4" cy="-1.7" r=".7" fill="#fff"/><circle cx="4.6" cy="-1.7" r=".7" fill="#fff"/><circle cx="-6.5" cy="3" r="1.8" fill="#ff9aa6" opacity=".6"/><circle cx="6.5" cy="3" r="1.8" fill="#ff9aa6" opacity=".6"/><path d="M-3 3 L0 7 L3 3Z" fill="#f5a524"/><path d="M-13 -6 Q0 -32 17 -15 L23 -5 Q10 -12 -13 -6Z" fill="#c8202c"/><rect x="-14" y="-9" width="28" height="6" rx="3" fill="#fff"/><circle cx="23" cy="-5" r="4.2" fill="#fff"/><path d="M-16 18 q-9 6 -6 15" stroke="#151b2a" stroke-width="6" stroke-linecap="round" fill="none"/><path d="M16 18 q9 6 6 15" stroke="#151b2a" stroke-width="6" stroke-linecap="round" fill="none"/><ellipse cx="-6" cy="44" rx="6" ry="2.5" fill="#f5a524"/><ellipse cx="6" cy="44" rx="6" ry="2.5" fill="#f5a524"/><path d="M-12 10 q12 5 24 0 l-1 5 q-11 4 -22 0z" fill="#1f8a4c"/><path d="M6 13 l2 12 4 -1 -2 -11z" fill="#17703c"/></g>';
  return `${h}</svg>`;
}

/** Guirlanda redonda do selo da barra de cima (36×36). */
export function wreathSvg() {
  const R = seeded(36);
  let h = '<svg viewBox="0 0 36 36" width="26" height="26" aria-hidden="true">';
  for (let a = 0; a < 360; a += 8) {
    const r = (a * Math.PI) / 180; const l = 12 + R() * 3;
    h += `<line x1="${f1(18 + Math.cos(r) * 10.5)}" y1="${f1(18 + Math.sin(r) * 10.5)}" x2="${f1(18 + Math.cos(r) * l)}" y2="${f1(18 + Math.sin(r) * l)}" stroke="${R() > 0.5 ? '#1f6b3d' : '#2c8a4d'}" stroke-width="2.2" stroke-linecap="round"/>`;
  }
  [[0, '#e2323f'], [72, '#f2c35b'], [144, '#e2323f'], [216, '#f2c35b'], [288, '#e2323f']].forEach(([a, c]) => {
    const r = (a * Math.PI) / 180; h += `<circle cx="${f1(18 + Math.cos(r) * 13)}" cy="${f1(18 + Math.sin(r) * 13)}" r="2.2" fill="${c}"/>`;
  });
  return `${h}<path d="M18 28 C10 24 9 34 18 30 C27 34 26 24 18 28Z" fill="#c8202c"/><circle cx="18" cy="29" r="2" fill="#f2c35b"/></svg>`;
}

export const svgUrl = (svg) => `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
