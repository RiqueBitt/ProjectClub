import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { BULB_COLORS, GARLAND, garlandSvg, garlandY, villageSvg, driftSvg, cardSceneSvg, svgUrl } from '../utils/natalArt';
import '../styles/natal.css';

// Enfeites de Natal (temporada 'natal', dezembro — utils/appearance.js).
// Dois jeitos, conforme Configurações → Aparência → Estilo de eventos:
// - "classico": neve simples e um varal de luzinhas embaixo da barra de cima;
// - "detalhado": guirlanda com laços e enfeites, pingentes de gelo, luzes
//   acendendo em sequência, neve em 3 camadas com flocos de cristal, cena
//   nevada no banner e neve acumulada no chão e no campo de mensagem.
// ("minimalista" não monta nada daqui: só as cores e o selo, no CSS.)
// Cada pessoa liga/desliga as partes no cartão do selo; fica salvo no aparelho.
// Com "menos movimento" nada anima.
const KEY = 'pc-natal-enfeites';
const DEFAULTS = { neve: true, luzes: true, gelo: true, guirlanda: true, banner: true };

export function readXmasPrefs() {
  try { return { ...DEFAULTS, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch { return { ...DEFAULTS }; }
}
export function saveXmasPrefs(p) {
  try { localStorage.setItem(KEY, JSON.stringify(p)); } catch { /* ignora */ }
  window.dispatchEvent(new Event('pc-natal-enfeites'));
}
export function useXmasPrefs() {
  const [p, setP] = useState(readXmasPrefs);
  useEffect(() => {
    const upd = () => setP(readXmasPrefs());
    window.addEventListener('pc-natal-enfeites', upd);
    window.addEventListener('storage', upd);
    return () => { window.removeEventListener('pc-natal-enfeites', upd); window.removeEventListener('storage', upd); };
  }, []);
  return p;
}

function reducedMotion() {
  const sys = typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  return sys || document.documentElement.classList.contains('reduced-motion-pref');
}

// Laço de animação que DORME de verdade com a janela escondida ou sem foco
// (html.pc-unfocused, ver main.jsx): antes o requestAnimationFrame seguia
// acordando a página a cada quadro só pra pular o desenho.
function sleepyLoop(tick) {
  const html = document.documentElement;
  let raf = 0; let on = false;
  const loop = (t) => { raf = requestAnimationFrame(loop); tick(t); };
  const sync = () => {
    const paused = document.hidden || html.classList.contains('pc-unfocused');
    if (paused && on) { cancelAnimationFrame(raf); on = false; } else if (!paused && !on) { on = true; raf = requestAnimationFrame(loop); }
  };
  const mo = new MutationObserver(sync);
  mo.observe(html, { attributes: true, attributeFilter: ['class'] });
  document.addEventListener('visibilitychange', sync);
  sync();
  return () => { mo.disconnect(); document.removeEventListener('visibilitychange', sync); cancelAnimationFrame(raf); on = false; };
}

// Acha um elemento da casca do app e acompanha se ele for trocado.
function useShellElement(selector) {
  const [el, setEl] = useState(() => document.querySelector(selector));
  useEffect(() => {
    const find = () => setEl((cur) => { const n = document.querySelector(selector); return cur === n ? cur : n; });
    find();
    // O chat muda o DOM o tempo todo: procura no máximo uma vez a cada 400 ms.
    let t = 0;
    const later = () => { if (!t) t = setTimeout(() => { t = 0; find(); }, 400); };
    const mo = new MutationObserver(later);
    mo.observe(document.body, { childList: true, subtree: true });
    return () => { mo.disconnect(); clearTimeout(t); };
  }, [selector]);
  return el;
}

function useWidth(el) {
  const [w, setW] = useState(0);
  useEffect(() => {
    if (!el) return undefined;
    setW(el.clientWidth);
    if (typeof ResizeObserver !== 'function') return undefined;
    const ro = new ResizeObserver(() => setW(el.clientWidth));
    ro.observe(el);
    return () => ro.disconnect();
  }, [el]);
  return w;
}

// ---------- Neve simples (Clássico) ----------
function Snow() {
  const ref = useRef(null);
  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return undefined;
    const ctx = canvas.getContext('2d');
    let w = 0; let h = 0; let flakes = []; let last = 0;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const make = (y) => ({
      x: Math.random() * w, y: y ?? Math.random() * h,
      r: 0.8 + Math.random() * 2.4, s: 18 + Math.random() * 38, a: 0.35 + Math.random() * 0.5,
      p: Math.random() * Math.PI * 2, d: 6 + Math.random() * 18,
    });
    const resize = () => {
      w = window.innerWidth; h = window.innerHeight;
      canvas.width = w * dpr; canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const n = Math.min(110, Math.round((w * h) / 16000));
      flakes = Array.from({ length: n }, () => make());
    };
    const tick = (t) => {
      // ~30 quadros por segundo bastam pra neve e gastam metade da CPU/bateria.
      if (t - last < 32) return;
      const dt = Math.min(0.08, (t - last) / 1000 || 0.033);
      last = t;
      ctx.clearRect(0, 0, w, h);
      for (const f of flakes) {
        f.y += f.s * dt; f.p += dt * 0.9;
        if (f.y - f.r > h) Object.assign(f, make(-6));
        ctx.globalAlpha = f.a;
        ctx.beginPath();
        ctx.arc(f.x + Math.sin(f.p) * f.d, f.y, f.r, 0, Math.PI * 2);
        ctx.fillStyle = '#fff';
        ctx.fill();
      }
    };
    resize();
    window.addEventListener('resize', resize);
    const stop = sleepyLoop(tick);
    return () => { stop(); window.removeEventListener('resize', resize); };
  }, []);
  return <canvas ref={ref} className="pc-xmas-snow" aria-hidden="true" />;
}

// ---------- Neve em 3 camadas (Detalhado) ----------
// Longe: pontinhos borrados e lentos. Meio: flocos com brilho. Perto: cristais
// de 6 pontas girando devagar. Os desenhos são feitos uma vez (sprites) e só
// copiados a cada quadro; ~30 quadros por segundo, para com a aba escondida.
function makeSprite(size, draw) {
  const c = document.createElement('canvas');
  c.width = size; c.height = size;
  draw(c.getContext('2d'), size);
  return c;
}
function DetailedSnow() {
  const ref = useRef(null);
  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return undefined;
    const ctx = canvas.getContext('2d');
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    const soft = makeSprite(32, (g, s) => {
      const gr = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
      gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.35, 'rgba(255,255,255,.75)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = gr; g.fillRect(0, 0, s, s);
    });
    const crystal = makeSprite(64, (g, s) => {
      g.translate(s / 2, s / 2);
      g.strokeStyle = '#fff'; g.lineCap = 'round'; g.lineWidth = 2.6;
      g.shadowColor = 'rgba(200,225,255,.95)'; g.shadowBlur = 6;
      const r = s * 0.4;
      for (let k = 0; k < 6; k++) {
        g.rotate(Math.PI / 3);
        g.beginPath();
        g.moveTo(0, 0); g.lineTo(0, r);
        g.moveTo(0, r * 0.45); g.lineTo(r * 0.3, r * 0.7); g.moveTo(0, r * 0.45); g.lineTo(-r * 0.3, r * 0.7);
        g.moveTo(0, r * 0.75); g.lineTo(r * 0.18, r * 0.92); g.moveTo(0, r * 0.75); g.lineTo(-r * 0.18, r * 0.92);
        g.stroke();
      }
      g.beginPath(); g.arc(0, 0, r * 0.16, 0, Math.PI * 2); g.fillStyle = '#fff'; g.fill();
    });
    let w = 0; let h = 0; let flakes = []; let last = 0; let acc = 0;
    const make = (layer, y) => {
      const base = { layer, x: Math.random() * w, y: y ?? Math.random() * h, p: Math.random() * Math.PI * 2 };
      if (layer === 0) return { ...base, r: 2 + Math.random() * 2.5, s: 10 + Math.random() * 14, a: 0.25 + Math.random() * 0.2, d: 4 + Math.random() * 8 };
      if (layer === 1) return { ...base, r: 3 + Math.random() * 4, s: 22 + Math.random() * 30, a: 0.55 + Math.random() * 0.4, d: 8 + Math.random() * 16 };
      return { ...base, r: 12 + Math.random() * 12, s: 30 + Math.random() * 26, a: 0.75 + Math.random() * 0.25, d: 12 + Math.random() * 18, rot: Math.random() * Math.PI, vr: (Math.random() - 0.5) * 0.8 };
    };
    const resize = () => {
      w = window.innerWidth; h = window.innerHeight;
      canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const n = Math.min(120, Math.round((w * h) / 14000));
      flakes = [
        ...Array.from({ length: Math.round(n * 0.5) }, () => make(0)),
        ...Array.from({ length: Math.round(n * 0.4) }, () => make(1)),
        ...Array.from({ length: Math.max(6, Math.round(n * 0.12)) }, () => make(2)),
      ];
    };
    const tick = (t) => {
      const dt = Math.min(0.05, (t - last) / 1000 || 0.016);
      last = t;
      acc += dt;
      if (acc < 1 / 32) return;
      const step = acc; acc = 0;
      ctx.clearRect(0, 0, w, h);
      for (const f of flakes) {
        f.y += f.s * step; f.p += step * 0.8;
        if (f.y - f.r > h) Object.assign(f, make(f.layer, -f.r * 2));
        const x = f.x + Math.sin(f.p) * f.d;
        ctx.globalAlpha = f.a;
        if (f.layer === 2) {
          f.rot += f.vr * step;
          ctx.save(); ctx.translate(x, f.y); ctx.rotate(f.rot);
          ctx.drawImage(crystal, -f.r, -f.r, f.r * 2, f.r * 2);
          ctx.restore();
        } else {
          ctx.drawImage(soft, x - f.r, f.y - f.r, f.r * 2, f.r * 2);
        }
      }
      ctx.globalAlpha = 1;
    };
    resize();
    window.addEventListener('resize', resize);
    const stop = sleepyLoop(tick);
    return () => { stop(); window.removeEventListener('resize', resize); };
  }, []);
  return <canvas ref={ref} className="pc-xmas-snow" aria-hidden="true" />;
}

// ---------- Varal de luzinhas (Clássico) ----------
const BULB_GAP = 42;
function Lights() {
  const bar = useShellElement('.app-shell .top-search-bar');
  const width = useWidth(bar);
  const n = Math.max(3, Math.floor(width / BULB_GAP));
  if (!bar || !width) return null;
  return createPortal(
    <span className="pc-xmas-lights" aria-hidden="true">
      {Array.from({ length: n }, (_, i) => <i key={i} className={`b${i % 4}`} style={{ left: `${(i + 0.5) * BULB_GAP}px`, animationDelay: `${(i % 3) * 0.45}s` }} />)}
    </span>,
    bar,
  );
}

// ---------- Guirlanda + gelo + luzes (Detalhado) ----------
const BULB_STEP = 30;
function Garland({ prefs, still }) {
  const bar = useShellElement('.app-shell .top-search-bar');
  const width = useWidth(bar);
  // Largura arredondada pra cima: a imagem só é refeita quando cresce de verdade.
  const w = width ? Math.ceil(width / 200) * 200 : 0;
  const src = useMemo(() => (w && (prefs.gelo || prefs.guirlanda) ? svgUrl(garlandSvg(w, prefs)) : null), [w, prefs.gelo, prefs.guirlanda]); // eslint-disable-line react-hooks/exhaustive-deps
  const bulbs = useMemo(() => {
    if (!w || !prefs.luzes) return [];
    const out = [];
    for (let x = 14, i = 0; x < w; x += BULB_STEP, i++) {
      const t = (x % GARLAND.hook) / GARLAND.hook;
      out.push({ x, y: garlandY(x) + 2, a: Math.round((t - 0.5) * -30), c: i % BULB_COLORS.length, i });
    }
    return out;
  }, [w, prefs.luzes]);
  if (!bar || !w) return null;
  return createPortal(
    <span className={`pc-xm2-garland ${still ? 'is-still' : ''}`} aria-hidden="true">
      {src && <img src={src} alt="" width={w} height={GARLAND.height} draggable={false} />}
      {bulbs.map((b) => (
        <i key={b.x} className={`pc-xm2-bulb c${b.c}`} style={{ left: `${b.x}px`, top: `${b.y}px`, transform: `rotate(${b.a}deg)`, animationDelay: `${(b.i % 12) * 0.14}s` }} />
      ))}
    </span>,
    bar,
  );
}

// ---------- Cena nevada no banner da comunidade (Detalhado) ----------
const VILLAGE = svgUrl(villageSvg());
function BannerScene() {
  const banner = useShellElement('.app-shell .sidebar-banner');
  if (!banner) return null;
  return createPortal(<img className="pc-xm2-village" src={VILLAGE} alt="" aria-hidden="true" draggable={false} />, banner);
}

// ---------- Neve acumulada no chão (Detalhado) ----------
const DRIFT = svgUrl(driftSvg());
function Drifts() {
  return <div className="pc-xm2-drift" style={{ backgroundImage: `url("${DRIFT}")` }} aria-hidden="true" />;
}

export default function ChristmasDecor({ style = 'detalhado' }) {
  const prefs = useXmasPrefs();
  const [still, setStill] = useState(reducedMotion);
  useEffect(() => {
    const html = document.documentElement;
    const mo = new MutationObserver(() => setStill(reducedMotion()));
    mo.observe(html, { attributes: true, attributeFilter: ['class'] });
    return () => mo.disconnect();
  }, []);
  // Liga as classes de CSS de cada parte (neve no campo de mensagem, gorro etc.).
  useEffect(() => {
    const html = document.documentElement;
    const on = style === 'detalhado';
    html.classList.toggle('pc-xm2', on);
    html.classList.toggle('pc-xm2-no-gelo', on && !prefs.gelo);
    html.classList.toggle('pc-xm2-no-neve', on && !prefs.neve);
    html.classList.toggle('pc-xm2-faixa', on && (prefs.luzes || prefs.gelo || prefs.guirlanda));
    return () => html.classList.remove('pc-xm2', 'pc-xm2-no-gelo', 'pc-xm2-no-neve', 'pc-xm2-faixa');
  }, [style, prefs.gelo, prefs.neve, prefs.luzes, prefs.guirlanda]);

  if (style === 'classico') {
    return (
      <>
        {prefs.neve && !still && <Snow />}
        {prefs.luzes && <Lights />}
      </>
    );
  }
  if (style !== 'detalhado') return null;
  return (
    <>
      {prefs.neve && !still && <DetailedSnow />}
      {(prefs.luzes || prefs.gelo || prefs.guirlanda) && <Garland prefs={prefs} still={still} />}
      {prefs.banner && <BannerScene />}
      {prefs.neve && <Drifts />}
    </>
  );
}

// ---------- Contagem regressiva ----------
export function natalCountdown(now = new Date()) {
  const y = now.getFullYear();
  const today = new Date(y, now.getMonth(), now.getDate());
  const dias = (d) => Math.round((d - today) / 86400000);
  const natal = new Date(y, 11, 25);
  const ano = new Date(y + 1, 0, 1);
  const dn = dias(natal);
  if (now.getMonth() === 11 && dn > 0) return { big: dn, label: dn === 1 ? 'dia pro Natal' : 'dias pro Natal', extra: dn === 1 ? 'É amanhã! Já arrumou os presentes?' : null };
  if (now.getMonth() === 11 && dn === 0) return { big: '🎄', label: 'Feliz Natal!', extra: 'Hoje é dia de festa. Boas festas pra você!' };
  const da = dias(ano);
  return { big: da, label: da === 1 ? 'dia pro Ano Novo' : 'dias pro Ano Novo', extra: 'Natal passou — agora é contagem pro Réveillon!' };
}

// Contagem com dias/horas/minutos/segundos até a meia-noite do Natal (depois,
// até o Ano Novo) e o quanto de dezembro já passou (barra de bengala doce).
export function natalClock(now = new Date()) {
  const y = now.getFullYear();
  const natal = new Date(y, 11, 25);
  const afterXmas = now >= natal;
  const target = afterXmas ? new Date(y + 1, 0, 1) : natal;
  const ms = Math.max(0, target - now);
  const s = Math.floor(ms / 1000);
  const start = new Date(y, 11, 1);
  const progress = afterXmas ? 1 : Math.min(1, Math.max(0, (now - start) / (natal - start)));
  return {
    d: Math.floor(s / 86400), h: Math.floor((s % 86400) / 3600), m: Math.floor((s % 3600) / 60), s: s % 60,
    afterXmas, isXmasDay: now.getMonth() === 11 && now.getDate() === 25, progress,
  };
}

const CARD_SCENE = cardSceneSvg();
const pad = (n) => String(n).padStart(2, '0');
const PARTS = [
  ['neve', 'Neve'], ['luzes', 'Luzinhas'], ['gelo', 'Gelo'], ['guirlanda', 'Guirlanda'], ['banner', 'Cena no banner'],
];

/** Miolo do cartão do selo no Natal "Detalhado". */
export function XmasCard() {
  const prefs = useXmasPrefs();
  const [now, setNow] = useState(() => new Date());
  useEffect(() => { const t = setInterval(() => setNow(new Date()), 1000); return () => clearInterval(t); }, []);
  const c = natalClock(now);
  const title = c.isXmasDay ? 'Feliz Natal!' : c.afterXmas ? 'Boas festas!' : 'Feliz Natal!';
  const msg = c.isXmasDay ? 'Hoje é Natal! Boas festas pra você e pra toda a galera do Project Club.'
    : c.afterXmas ? 'O Natal passou — agora é contagem pro Ano Novo!'
      : `Faltam ${c.d} ${c.d === 1 ? 'dia' : 'dias'} pro Natal. O Project Club tá todo enfeitado — boas festas pra você!`;
  return (
    <>
      <div className="pc-xm2-card-hero" dangerouslySetInnerHTML={{ __html: CARD_SCENE }} />
      {['tl', 'tr', 'bl', 'br'].map((k) => (
        <svg key={k} className={`pc-xm2-corner ${k}`} viewBox="0 0 34 34" aria-hidden="true">
          <path d="M3 31 V12 Q3 3 12 3 H31" stroke="#f2c35b" strokeWidth="1.6" fill="none" />
          <path d="M8 31 V14 Q8 8 14 8 H31" stroke="#f2c35b" strokeWidth=".8" fill="none" opacity=".6" />
          <circle cx="12" cy="12" r="2.6" fill="#f2c35b" />
        </svg>
      ))}
      <div className="pc-xm2-card-body">
        <div className="pc-xm2-card-title"><b>{title}</b><small>1 a 31 de dezembro</small></div>
        <div className="pc-xm2-count" aria-label={`${c.d} dias, ${c.h} horas e ${c.m} minutos ${c.afterXmas ? 'pro Ano Novo' : 'pro Natal'}`}>
          <div><b>{c.d}</b><span>{c.d === 1 ? 'dia' : 'dias'}</span></div>
          <div><b>{pad(c.h)}</b><span>horas</span></div>
          <div><b>{pad(c.m)}</b><span>min</span></div>
          <div><b>{pad(c.s)}</b><span>seg</span></div>
        </div>
        <div className="pc-xm2-progress" role="progressbar" aria-valuenow={Math.round(c.progress * 100)} aria-valuemin={0} aria-valuemax={100} aria-label="Quanto falta pro Natal">
          <i style={{ width: `${Math.max(3, c.progress * 100)}%` }} />
        </div>
        <div className="pc-xm2-progress-l"><span>1º de dezembro</span><span>Natal · 25/12</span></div>
        <p className="pc-xm2-msg">{msg}</p>
        <div className="pc-xm2-chips">
          {PARTS.map(([k, label]) => (
            <button type="button" key={k} className={`pc-xm2-chip ${prefs[k] ? 'on' : ''}`} role="switch" aria-checked={!!prefs[k]}
              onClick={() => saveXmasPrefs({ ...prefs, [k]: !prefs[k] })}>
              <i />{label}
            </button>
          ))}
        </div>
        <p className="pc-xm2-foot">Mude o estilo em Configurações → Aparência → Estilo de eventos.</p>
      </div>
    </>
  );
}
