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

const ART = { EMERALD: Emerald, SAKURA: Sakura, CARBON: Carbon, GOLD: Gold, RAINBOW: Rainbow };

export default function WalletCardArt({ variant }) {
  const Art = ART[variant];
  return Art ? <Art /> : null;
}
