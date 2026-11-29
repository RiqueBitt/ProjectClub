// Arte de fundo de cada cartão da carteira (pedido do dono, nov/2026: "cada
// cartão com estilo e arte diferente"). Desenhos próprios em SVG, feitos em
// código — nada de imagem gerada. O Clássico não tem arte extra (usa o floco
// em marca d'água do WalletCard). A arrumação de cada um (onde fica a foto,
// o saldo, a bandeira) está em wallet-card.css, nas seções de cada estilo.
//
// Tudo no espaço 1586 x 1000 (proporção do cartão), esticado na face toda.

const VB = '0 0 1586 1000';

// Esmeralda (art déco): pedra lapidada em degraus, com garras de ouro; a foto
// fica no centro da mesa da pedra. Leques déco nos cantos.
function Emerald() {
  const cx = 1232; const cy = 520;
  // Octógono (pedra) dado por meia-largura, meia-altura e o corte do canto.
  const oct = (w, h, c) => [[cx - w + c, cy - h], [cx + w - c, cy - h], [cx + w, cy - h + c], [cx + w, cy + h - c], [cx + w - c, cy + h], [cx - w + c, cy + h], [cx - w, cy + h - c], [cx - w, cy - h + c]];
  const outer = oct(250, 330, 92);
  const mid = oct(196, 268, 72);
  const table = oct(140, 196, 52);
  const pts = (a) => a.map((p) => p.join(',')).join(' ');
  const shades = ['#3fe0a2', '#0b6b45', '#2bc488', '#06492f', '#5af0b6', '#0a5c3c', '#24b37b', '#053a26'];
  const band = (a, b) => a.map((p, i) => {
    const j = (i + 1) % a.length;
    return <polygon key={`${i}`} points={pts([p, a[j], b[j], b[i]])} fill={shades[i]} />;
  });
  return (
    <svg className="wcard-artsvg" viewBox={VB} preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs>
        <linearGradient id="wc-em-gold" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#fff4c9" /><stop offset=".45" stopColor="#d9ab48" /><stop offset="1" stopColor="#8a6220" />
        </linearGradient>
        <radialGradient id="wc-em-glow" cx=".5" cy=".5" r=".5">
          <stop offset="0" stopColor="#7dffc8" stopOpacity=".5" /><stop offset="1" stopColor="#7dffc8" stopOpacity="0" />
        </radialGradient>
      </defs>
      {/* leques déco nos cantos */}
      <g fill="none" stroke="url(#wc-em-gold)" strokeWidth="3" opacity=".5">
        {[0, 1, 2, 3, 4].map((i) => <path key={`a${i}`} d={`M0 ${1000 - 120 - i * 46} A ${120 + i * 46} ${120 + i * 46} 0 0 1 ${120 + i * 46} 1000`} />)}
        {[0, 1, 2, 3].map((i) => <path key={`b${i}`} d={`M${1586 - 110 - i * 40} 0 A ${110 + i * 40} ${110 + i * 40} 0 0 0 1586 ${110 + i * 40}`} />)}
      </g>
      <ellipse cx={cx} cy={cy} rx="380" ry="440" fill="url(#wc-em-glow)" />
      {/* a pedra */}
      <g opacity=".96">
        <polygon points={pts(outer)} fill="#0a5f3f" />
        {band(outer, mid)}
        {band(mid, table)}
        <polygon points={pts(table)} fill="#0f8a5b" />
        <polygon points={pts(outer)} fill="none" stroke="url(#wc-em-gold)" strokeWidth="9" strokeLinejoin="round" />
        <polygon points={pts(table)} fill="none" stroke="rgba(255,255,255,.35)" strokeWidth="3" />
        {/* brilho na faceta de cima */}
        <polygon points={pts([outer[0], outer[1], mid[1], mid[0]])} fill="rgba(255,255,255,.22)" />
      </g>
      {/* garras de ouro */}
      {[outer[0], outer[1], outer[4], outer[5]].map(([x, y], i) => <circle key={`p${i}`} cx={x} cy={y} r="17" fill="url(#wc-em-gold)" stroke="#5a3d0c" strokeWidth="3" />)}
    </svg>
  );
}

// Sakura (gravura japonesa): lua cheia, galho escuro atravessando e pétalas caindo.
function Sakura() {
  const flower = (x, y, r, rot, op = 1) => (
    <g key={`${x}-${y}`} opacity={op} transform={`rotate(${rot} ${x} ${y})`}>
      {[0, 72, 144, 216, 288].map((a) => <ellipse key={a} cx={x} cy={y - r * 0.55} rx={r * 0.42} ry={r * 0.6} transform={`rotate(${a} ${x} ${y})`} fill="#fff3f6" />)}
      <circle cx={x} cy={y} r={r * 0.2} fill="#ffc96b" />
    </g>
  );
  const petal = (x, y, s, rot) => <ellipse key={`p${x}-${y}`} cx={x} cy={y} rx={9 * s} ry={14 * s} transform={`rotate(${rot} ${x} ${y})`} fill="#ffe3ec" opacity=".8" />;
  return (
    <svg className="wcard-artsvg" viewBox={VB} preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs>
        <radialGradient id="wc-sk-moon" cx=".42" cy=".38" r=".62">
          <stop offset="0" stopColor="#fff8ef" stopOpacity=".95" /><stop offset=".7" stopColor="#ffe1e6" stopOpacity=".75" /><stop offset="1" stopColor="#ffc2d2" stopOpacity=".5" />
        </radialGradient>
      </defs>
      {/* ondas (seigaiha) bem leves embaixo */}
      <g fill="none" stroke="#fff" strokeOpacity=".09" strokeWidth="4">
        {Array.from({ length: 9 }, (_, i) => [0, 1, 2].map((k) => <circle key={`w${i}-${k}`} cx={i * 190} cy="1040" r={150 - k * 42} />))}
      </g>
      <g transform="translate(330 -70) scale(.84)">
      <circle cx="1170" cy="360" r="290" fill="url(#wc-sk-moon)" />
      {/* galho */}
      <path d="M1640 150 C1520 210 1440 260 1360 330 C1290 390 1230 420 1130 450 M1360 330 C1350 260 1320 220 1270 190 M1230 425 C1240 500 1220 560 1180 610" fill="none" stroke="#4a1029" strokeWidth="22" strokeLinecap="round" />
      <path d="M1130 450 C1060 470 1010 500 960 540" fill="none" stroke="#4a1029" strokeWidth="12" strokeLinecap="round" />
      {flower(1270, 190, 46, 10)}{flower(1330, 300, 54, 30)}{flower(1190, 440, 50, -12)}{flower(1460, 245, 42, 18)}
      {flower(1180, 610, 40, 40)}{flower(960, 540, 34, 5)}{flower(1060, 470, 30, 50, 0.9)}{flower(1545, 190, 30, 22, 0.9)}
      {petal(900, 300, 1.2, 30)}{petal(820, 420, 1, -20)}{petal(1010, 700, 1.3, 60)}{petal(760, 610, 0.9, 10)}{petal(1420, 520, 1.1, -40)}{petal(1300, 760, 0.9, 25)}
      </g>
    </svg>
  );
}

// Carbono (corrida): faixas diagonais de pista e bandeira quadriculada na lateral.
function Carbon() {
  const checks = [];
  for (let r = 0; r < 34; r++) for (let c = 0; c < 2; c++) if ((r + c) % 2 === 0) checks.push(<rect key={`${r}-${c}`} x={c * 30} y={r * 30} width="30" height="30" />);
  return (
    <svg className="wcard-artsvg" viewBox={VB} preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs>
        <linearGradient id="wc-cb-red" x1="0" y1="1" x2="1" y2="0"><stop offset="0" stopColor="#b3121b" /><stop offset=".6" stopColor="#ff2d2d" /><stop offset="1" stopColor="#ff6a4a" /></linearGradient>
      </defs>
      <polygon points="980,1000 1586,90 1586,300 1180,1000" fill="url(#wc-cb-red)" opacity=".92" />
      <polygon points="1215,1000 1586,445 1586,505 1255,1000" fill="#f2f2f4" opacity=".85" />
      <polygon points="1290,1000 1586,555 1586,590 1313,1000" fill="#f2f2f4" opacity=".55" />
      <g fill="#fff" opacity=".16">{checks}</g>
      <rect x="60" y="0" width="5" height="1000" fill="#fff" opacity=".12" />
    </svg>
  );
}

// Preto e dourado (luxo): raios de sol saindo de baixo e arcos déco.
function Gold() {
  const rays = Array.from({ length: 23 }, (_, i) => {
    const a = Math.PI * (i / 22);
    return <line key={i} x1="793" y1="1080" x2={793 - Math.cos(a) * 1300} y2={1080 - Math.sin(a) * 1300} />;
  });
  return (
    <svg className="wcard-artsvg" viewBox={VB} preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs>
        <linearGradient id="wc-gd" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#fff1bf" /><stop offset=".5" stopColor="#d4a640" /><stop offset="1" stopColor="#8a6220" /></linearGradient>
      </defs>
      <g stroke="url(#wc-gd)" strokeWidth="2.4" opacity=".16">{rays}</g>
      <g fill="none" stroke="url(#wc-gd)" opacity=".38">
        {[0, 1, 2, 3].map((i) => <path key={i} d={`M${793 - 250 - i * 70} 1000 A ${250 + i * 70} ${250 + i * 70} 0 0 1 ${793 + 250 + i * 70} 1000`} strokeWidth={i === 0 ? 5 : 2.5} />)}
      </g>
      <path d="M793 760 L813 800 L793 840 L773 800 Z" fill="url(#wc-gd)" opacity=".7" />
    </svg>
  );
}

// Preto e arco-íris: cristais holográficos (cacos de vidro) do lado direito.
function Rainbow() {
  const shards = [
    '1586,0 1586,380 1240,170', '1240,170 1586,380 1380,560', '1380,560 1586,380 1586,760',
    '1100,0 1586,0 1240,170', '1240,170 1380,560 1080,420', '1380,560 1586,760 1586,1000 1300,1000',
    '1080,420 1380,560 1300,1000 1060,1000', '1100,0 1240,170 1080,420 960,180',
  ];
  return (
    <svg className="wcard-artsvg wcard-artsvg-holo" viewBox={VB} preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs>
        {['#ff5d7a', '#ffb65c', '#f6f27a', '#5cf7a6', '#5cc8ff', '#9a7bff', '#ff5ddc', '#5cc8ff'].map((c, i, a) => (
          <linearGradient key={c + i} id={`wc-rb${i}`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor={c} stopOpacity=".5" /><stop offset="1" stopColor={a[(i + 3) % a.length]} stopOpacity=".12" />
          </linearGradient>
        ))}
      </defs>
      {shards.map((p, i) => <polygon key={p} points={p} fill={`url(#wc-rb${i})`} stroke="rgba(255,255,255,.28)" strokeWidth="2.5" />)}
    </svg>
  );
}

// Oceano: raios de luz descendo, ondas em camadas no fundo e bolhas subindo.
function Ocean() {
  const bubbles = [[180, 820, 14], [240, 700, 9], [300, 900, 18], [880, 760, 11], [940, 640, 7], [1010, 860, 15], [1480, 620, 10], [1520, 760, 16], [700, 880, 8], [560, 940, 12]];
  return (
    <svg className="wcard-artsvg" viewBox={VB} preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs>
        <linearGradient id="wc-oc-ray" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#bff6ff" stopOpacity=".32" /><stop offset="1" stopColor="#bff6ff" stopOpacity="0" /></linearGradient>
      </defs>
      <g fill="url(#wc-oc-ray)">
        <polygon points="520,0 640,0 860,1000 620,1000" /><polygon points="760,0 830,0 1120,1000 980,1000" /><polygon points="300,0 380,0 470,1000 330,1000" opacity=".7" />
      </g>
      <path d="M0 760 C140 700 260 820 400 770 S660 690 800 760 S1060 840 1200 770 S1460 700 1586 750 L1586 1000 L0 1000Z" fill="#0d7c8f" opacity=".55" />
      <path d="M0 840 C170 790 300 890 470 845 S760 780 930 840 S1240 910 1400 850 S1540 820 1586 830 L1586 1000 L0 1000Z" fill="#0a5f75" opacity=".7" />
      <path d="M0 920 C200 880 360 960 560 925 S900 870 1100 920 S1420 960 1586 915 L1586 1000 L0 1000Z" fill="#073f57" />
      {/* algas */}
      <g fill="none" stroke="#1fb39a" strokeWidth="14" strokeLinecap="round" opacity=".55">
        <path d="M1380 1000 C1350 930 1420 880 1385 810 S1410 700 1380 650" /><path d="M1430 1000 C1460 940 1400 890 1440 830" />
        <path d="M120 1000 C90 940 150 900 115 840" />
      </g>
      <g fill="none" stroke="#dffbff" strokeWidth="3.5" opacity=".55">
        {bubbles.map(([x, y, r]) => <circle key={`${x}-${y}`} cx={x} cy={y} r={r} />)}
      </g>
    </svg>
  );
}

// Neon 80: sol listrado no horizonte, montanhas e a grade de chão em perspectiva.
function Synthwave() {
  const hz = 640;
  const vlines = Array.from({ length: 19 }, (_, i) => { const x = -900 + i * 188; return <line key={`v${i}`} x1={793 + (x - 793) * 0.18} y1={hz} x2={x} y2="1000" />; });
  const hlines = [0.04, 0.11, 0.21, 0.35, 0.55, 0.82].map((t, i) => <line key={`h${i}`} x1="0" x2="1586" y1={hz + t * 360} y2={hz + t * 360} />);
  return (
    <svg className="wcard-artsvg" viewBox={VB} preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs>
        <linearGradient id="wc-sw-sun" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#ffe45c" /><stop offset=".55" stopColor="#ff7a3d" /><stop offset="1" stopColor="#ff2d95" /></linearGradient>
        <linearGradient id="wc-sw-floor" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#2a0a45" /><stop offset="1" stopColor="#12031f" /></linearGradient>
        <mask id="wc-sw-cut">
          <rect width="1586" height="1000" fill="#fff" />
          {[0, 1, 2, 3, 4, 5].map((i) => <rect key={i} x="0" y={455 + i * 32} width="1586" height={6 + i * 3.4} fill="#000" />)}
        </mask>
      </defs>
      <circle cx="1330" cy={hz - 10} r="260" fill="url(#wc-sw-sun)" mask="url(#wc-sw-cut)" opacity=".95" />
      <path d={`M980 ${hz} L1080 540 L1150 590 L1230 520 L1330 ${hz - 40} L1420 560 L1500 ${hz - 70} L1586 560 L1586 ${hz} Z`} fill="#3a0f5e" />
      <path d={`M980 ${hz} L1080 540 L1150 590`} fill="none" stroke="#ff4fd8" strokeWidth="3" opacity=".7" />
      <rect x="0" y={hz} width="1586" height={1000 - hz} fill="url(#wc-sw-floor)" />
      <g stroke="#ff3fd0" strokeWidth="3.5" opacity=".75">{vlines}{hlines}</g>
      <line x1="0" x2="1586" y1={hz} y2={hz} stroke="#7df9ff" strokeWidth="5" opacity=".9" />
    </svg>
  );
}

// Magma: rocha escura rachada, lava acesa nas rachaduras e brasas subindo.
function Magma() {
  const cracks = [
    'M1586 120 L1420 210 L1380 330 L1240 380 L1190 520 L1030 590 L980 760 L840 830 L800 1000',
    'M1380 330 L1500 420 L1586 400', 'M1190 520 L1300 640 L1290 800 L1400 900 L1430 1000', 'M1030 590 L900 520 L760 560',
    'M980 760 L1100 830 L1120 1000',
    'M1240 380 L1160 250 L1200 120 L1140 0',
  ];
  const embers = [[1100, 300, 6], [1250, 180, 4], [1450, 520, 5], [900, 420, 3.5], [1350, 760, 4.5], [700, 700, 3], [1520, 260, 3.5], [1000, 880, 5]];
  return (
    <svg className="wcard-artsvg" viewBox={VB} preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs>
        <filter id="wc-mg-glow" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="12" /></filter>
        <radialGradient id="wc-mg-heat" cx=".8" cy=".6" r=".6"><stop offset="0" stopColor="#ff5a1f" stopOpacity=".38" /><stop offset="1" stopColor="#ff5a1f" stopOpacity="0" /></radialGradient>
      </defs>
      <rect width="1586" height="1000" fill="url(#wc-mg-heat)" />
      <g fill="none" strokeLinecap="round" strokeLinejoin="round">
        <g stroke="#ff4d00" strokeWidth="26" opacity=".75" filter="url(#wc-mg-glow)">{cracks.map((d) => <path key={d} d={d} />)}</g>
        <g stroke="#ff8a1e" strokeWidth="9">{cracks.map((d) => <path key={d} d={d} />)}</g>
        <g stroke="#ffe08a" strokeWidth="3">{cracks.map((d) => <path key={d} d={d} />)}</g>
      </g>
      <g fill="#ffb347">{embers.map(([x, y, r]) => <circle key={`${x}-${y}`} cx={x} cy={y} r={r} />)}</g>
    </svg>
  );
}

const ART = { EMERALD: Emerald, SAKURA: Sakura, CARBON: Carbon, OCEAN: Ocean, SYNTHWAVE: Synthwave, MAGMA: Magma, GOLD: Gold, RAINBOW: Rainbow };

export default function WalletCardArt({ variant }) {
  const Art = ART[variant];
  return Art ? <Art /> : null;
}
