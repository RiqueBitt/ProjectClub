import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

// Enfeites de Natal (temporada 'natal', dezembro — utils/appearance.js):
// neve caindo por cima do site e um varal de luzinhas pendurado embaixo da
// barra de cima. Cada pessoa liga/desliga no selo da estação (SeasonPopover)
// e fica salvo neste aparelho. Com "menos movimento" nada anima.
const KEY = 'pc-natal-enfeites';
const DEFAULTS = { neve: true, luzes: true };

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

// ---------- Neve ----------
function Snow() {
  const ref = useRef(null);
  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return undefined;
    const ctx = canvas.getContext('2d');
    let w = 0; let h = 0; let flakes = []; let raf = 0; let last = 0;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const make = (y) => ({
      x: Math.random() * w, y: y ?? Math.random() * h,
      r: 0.8 + Math.random() * 2.4, // raio
      s: 18 + Math.random() * 38,   // queda (px/s)
      a: 0.35 + Math.random() * 0.5, // opacidade
      p: Math.random() * Math.PI * 2, // fase do balanço
      d: 6 + Math.random() * 18,     // amplitude do balanço
    });
    const resize = () => {
      w = window.innerWidth; h = window.innerHeight;
      canvas.width = w * dpr; canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const n = Math.min(110, Math.round((w * h) / 16000));
      flakes = Array.from({ length: n }, () => make());
    };
    const tick = (t) => {
      raf = requestAnimationFrame(tick);
      const dt = Math.min(0.05, (t - last) / 1000 || 0.016);
      last = t;
      if (document.hidden) return;
      ctx.clearRect(0, 0, w, h);
      for (const f of flakes) {
        f.y += f.s * dt;
        f.p += dt * 0.9;
        if (f.y - f.r > h) Object.assign(f, make(-6));
        const x = f.x + Math.sin(f.p) * f.d;
        ctx.globalAlpha = f.a;
        ctx.beginPath();
        ctx.arc(x, f.y, f.r, 0, Math.PI * 2);
        ctx.fillStyle = '#fff';
        ctx.fill();
      }
    };
    resize();
    window.addEventListener('resize', resize);
    raf = requestAnimationFrame(tick);
    return () => { cancelAnimationFrame(raf); window.removeEventListener('resize', resize); };
  }, []);
  return <canvas ref={ref} className="pc-xmas-snow" aria-hidden="true" />;
}

// ---------- Varal de luzinhas (embaixo da barra de cima) ----------
const BULB_GAP = 42;
function Lights() {
  const [bar, setBar] = useState(null);
  const [n, setN] = useState(0);
  useEffect(() => {
    let ro = null;
    const find = () => {
      const el = document.querySelector('.app-shell .top-search-bar');
      setBar((cur) => (cur === el ? cur : el));
      return el;
    };
    const el = find();
    const shell = document.querySelector('.app-shell');
    const mo = shell ? new MutationObserver(find) : null;
    mo?.observe(shell, { childList: true });
    if (el && typeof ResizeObserver === 'function') {
      ro = new ResizeObserver(([e]) => setN(Math.max(3, Math.floor(e.contentRect.width / BULB_GAP))));
      ro.observe(el);
    } else if (el) setN(Math.floor(el.clientWidth / BULB_GAP));
    return () => { mo?.disconnect(); ro?.disconnect(); };
  }, [bar]);
  if (!bar || !n) return null;
  return createPortal(
    <span className="pc-xmas-lights" aria-hidden="true">
      {Array.from({ length: n }, (_, i) => <i key={i} className={`b${i % 4}`} style={{ left: `${(i + 0.5) * BULB_GAP}px`, animationDelay: `${(i % 3) * 0.45}s` }} />)}
    </span>,
    bar,
  );
}

export default function ChristmasDecor() {
  const prefs = useXmasPrefs();
  const [still, setStill] = useState(reducedMotion);
  useEffect(() => {
    const html = document.documentElement;
    const mo = new MutationObserver(() => setStill(reducedMotion()));
    mo.observe(html, { attributes: true, attributeFilter: ['class'] });
    return () => mo.disconnect();
  }, []);
  return (
    <>
      {prefs.neve && !still && <Snow />}
      {prefs.luzes && <Lights />}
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
