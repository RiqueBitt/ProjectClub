import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { easterSunday } from '../utils/appearance';
import {
  STRIP, stripArt, bannerArt, cardArt, badgeArt, hatArt, cornerArt, edgeArt, balloonIcon, spiderIcon, svgUrl,
} from '../utils/eventArt';
import { reducedMotion, useShellElement, useWidth } from './ChristmasDecor.jsx';
import '../styles/natal.css';
import '../styles/eventos.css';

// Enfeites das outras datas (o Natal tem os dele em ChristmasDecor.jsx).
// Conforme Configurações → Aparência → Estilo de eventos:
// - "detalhado": efeito na tela (fogos, confete, morcegos, fagulhas, balões),
//   varal desenhado embaixo da barra de cima com peças que se mexem, cena no
//   banner da comunidade, chapéu no seu avatar e enfeite no campo de mensagem;
// - "classico": só uma versão leve do efeito na tela.
// Cada pessoa liga/desliga as partes no cartão do selo; fica salvo no aparelho.
// Com "menos movimento" nada anima (o efeito na tela some, o resto fica parado).
export const EVENT_SEASONS = ['anonovo', 'carnaval', 'halloween', 'festajunina', 'aniversario'];

const KEY = 'pc-eventos-enfeites';
const DEFAULTS = { efeito: true, faixa: true, banner: true, detalhes: true };

export function readEventPrefs(season) {
  try { return { ...DEFAULTS, ...(JSON.parse(localStorage.getItem(KEY) || '{}')[season] || {}) }; } catch { return { ...DEFAULTS }; }
}
export function saveEventPrefs(season, p) {
  try {
    const all = JSON.parse(localStorage.getItem(KEY) || '{}');
    localStorage.setItem(KEY, JSON.stringify({ ...all, [season]: p }));
  } catch { /* ignora */ }
  window.dispatchEvent(new Event('pc-eventos-enfeites'));
}
export function useEventPrefs(season) {
  const [p, setP] = useState(() => readEventPrefs(season));
  useEffect(() => {
    const upd = () => setP(readEventPrefs(season));
    upd();
    window.addEventListener('pc-eventos-enfeites', upd);
    window.addEventListener('storage', upd);
    return () => { window.removeEventListener('pc-eventos-enfeites', upd); window.removeEventListener('storage', upd); };
  }, [season]);
  return p;
}

// ---------- Efeito na tela (canvas) ----------
const rnd = Math.random;
function glowSprite(color, size = 32) {
  const c = document.createElement('canvas');
  c.width = size; c.height = size;
  const g = c.getContext('2d');
  const gr = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.22, color); gr.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = gr; g.fillRect(0, 0, size, size);
  return c;
}
const sprites = new Map();
const sprite = (c) => { if (!sprites.has(c)) sprites.set(c, glowSprite(c)); return sprites.get(c); };

// Fogos de artifício: foguetes sobem, estouram em estrelas que caem devagar,
// e um pouco de purpurina dourada cai o tempo todo.
function fireworksSim(lite) {
  const PAL = [['#ffd23f', '#fff1b0'], ['#ff5fa8', '#ffd1ea'], ['#4fd1ff', '#c4f1ff'], ['#3ff08c', '#d4ffe8'], ['#a46bff', '#e6d6ff'], ['#ff8a1f', '#ffe0b8']];
  let w = 0; let h = 0; let next = 0.4; let rockets = []; let sparks = []; let glitter = [];
  return {
    resize(W, H) {
      w = W; h = H;
      glitter = lite ? [] : Array.from({ length: Math.min(34, Math.round((w * h) / 40000)) }, () => ({ x: rnd() * w, y: rnd() * h, vy: 14 + rnd() * 18, p: rnd() * 6, r: 1 + rnd() * 1.4 }));
    },
    step(dt, ctx) {
      const k = Math.min(1.4, Math.max(0.6, Math.min(w, h) / 800));
      next -= dt;
      if (next <= 0) {
        next = lite ? 3.2 + rnd() * 3 : 1.1 + rnd() * 1.7;
        const ty = h * (0.08 + rnd() * 0.32);
        rockets.push({ x: w * (0.08 + rnd() * 0.84), y: h + 8, ty, vy: -(h - ty) / (0.9 + rnd() * 0.4), pal: PAL[Math.floor(rnd() * PAL.length)], t: 0 });
      }
      ctx.globalCompositeOperation = 'lighter';
      rockets = rockets.filter((r) => {
        r.y += r.vy * dt; r.t += dt; r.x += Math.sin(r.t * 9) * 0.3;
        if (rnd() < 0.7) sparks.push({ x: r.x, y: r.y + 4, vx: (rnd() - 0.5) * 12, vy: 20 + rnd() * 20, life: 0.35, max: 0.35, c: '#ffd9a0', s: 2.2 });
        ctx.globalAlpha = 0.9; ctx.drawImage(sprite('#ffe9b8'), r.x - 4, r.y - 4, 8, 8);
        if (r.y > r.ty) return true;
        const n = lite ? 34 : 76; const kind = rnd();
        for (let i = 0; i < n; i++) {
          const a = (i / n) * Math.PI * 2 + rnd() * 0.12;
          // anel perfeito, esfera cheia ou "chorão" (cai devagar, vida longa)
          const sp = (kind < 0.3 ? 150 : kind < 0.75 ? 60 + rnd() * 110 : 90 + rnd() * 40) * k;
          sparks.push({ x: r.x, y: r.y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: (kind >= 0.75 ? 2.2 : 1.4) + rnd() * 0.8, max: kind >= 0.75 ? 3 : 2.2, c: r.pal[i % 2], s: 6 + rnd() * 4, tw: rnd() < 0.4, trail: true, g: kind >= 0.75 ? 70 : 42 });
        }
        if (!lite && kind < 0.5) {
          for (let i = 0; i < 24; i++) { const a = (i / 24) * Math.PI * 2; sparks.push({ x: r.x, y: r.y, vx: Math.cos(a) * 55 * k, vy: Math.sin(a) * 55 * k, life: 1.1, max: 1.6, c: '#ffffff', s: 5, tw: true }); }
        }
        sparks.push({ x: r.x, y: r.y, vx: 0, vy: 0, life: 0.3, max: 0.3, c: r.pal[0], s: 110 * k });
        return false;
      });
      sparks = sparks.filter((p) => {
        p.life -= dt;
        if (p.life <= 0) return false;
        const drag = 1 - 1.5 * dt;
        p.vx *= drag; p.vy = p.vy * drag + (p.g || 42) * dt;
        p.x += p.vx * dt; p.y += p.vy * dt;
        let a = Math.min(1, p.life / p.max * 1.6);
        if (p.tw && p.life < 0.8) a *= 0.4 + 0.6 * Math.abs(Math.sin(p.life * 30));
        if (p.trail) {
          ctx.globalAlpha = a * 0.45; ctx.strokeStyle = p.c; ctx.lineWidth = 1.4;
          ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x - p.vx * 0.09, p.y - p.vy * 0.09); ctx.stroke();
        }
        ctx.globalAlpha = a * 0.95;
        ctx.drawImage(sprite(p.c), p.x - p.s / 2, p.y - p.s / 2, p.s, p.s);
        return true;
      });
      for (const g of glitter) {
        g.y += g.vy * dt; g.p += dt * 4;
        if (g.y > h + 4) { g.y = -4; g.x = rnd() * w; }
        ctx.globalAlpha = 0.25 + 0.55 * Math.abs(Math.sin(g.p));
        ctx.drawImage(sprite('#ffd23f'), g.x + Math.sin(g.p * 0.4) * 6 - g.r * 2, g.y - g.r * 2, g.r * 4, g.r * 4);
      }
      ctx.globalCompositeOperation = 'source-over';
    },
  };
}

// Confete caindo (girando e virando de lado); no Carnaval, serpentinas; no
// Aniversário, balões subindo.
function confettiSim(colors, { lite, serpentinas = false, baloes = false }) {
  let w = 0; let h = 0; let bits = []; let ribbons = []; let balloons = [];
  const bit = (y) => ({
    x: rnd() * w, y: y ?? rnd() * h, vy: 38 + rnd() * 52, vx: (rnd() - 0.5) * 18, rot: rnd() * 6.3, vr: (rnd() - 0.5) * 5,
    flip: rnd() * 6.3, vf: 3 + rnd() * 5, bw: 6 + rnd() * 5, bh: 3 + rnd() * 2.6, c: colors[Math.floor(rnd() * colors.length)], round: rnd() < 0.22, sw: rnd() * 6.3,
  });
  const ribbon = (y) => ({ x: rnd() * w, y: y ?? rnd() * h, len: 46 + rnd() * 44, vy: 26 + rnd() * 18, ph: rnd() * 6.3, amp: 5 + rnd() * 4, wl: 7 + rnd() * 4, c: colors[Math.floor(rnd() * colors.length)] });
  const ball = (y) => ({ x: 30 + rnd() * (w - 60), y: y ?? h + 40 + rnd() * h, vy: -(26 + rnd() * 22), r: 15 + rnd() * 9, ph: rnd() * 6.3, c: colors[Math.floor(rnd() * colors.length)] });
  return {
    resize(W, H) {
      w = W; h = H;
      const n = lite ? Math.min(34, Math.round((w * h) / 34000)) : Math.min(100, Math.round((w * h) / 15000));
      bits = Array.from({ length: n }, () => bit());
      ribbons = serpentinas && !lite ? Array.from({ length: 6 }, () => ribbon()) : [];
      balloons = baloes ? Array.from({ length: lite ? 3 : 7 }, () => ball(rnd() * h * 1.5)) : [];
    },
    step(dt, ctx) {
      for (const b of balloons) {
        b.y += b.vy * dt; b.ph += dt * 1.3;
        if (b.y < -b.r * 4) Object.assign(b, ball(h + b.r * 2 + rnd() * 200));
        const x = b.x + Math.sin(b.ph) * 14;
        ctx.save(); ctx.translate(x, b.y); ctx.rotate(Math.sin(b.ph) * 0.08); ctx.globalAlpha = 0.85;
        ctx.beginPath(); ctx.moveTo(0, b.r * 1.15); ctx.quadraticCurveTo(Math.sin(b.ph * 1.7) * 7, b.r * 2.1, 0, b.r * 3.2);
        ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.lineWidth = 1; ctx.stroke();
        const g = ctx.createRadialGradient(-b.r * 0.35, -b.r * 0.4, 1, 0, 0, b.r * 1.1);
        g.addColorStop(0, '#ffffff'); g.addColorStop(0.18, b.c); g.addColorStop(1, b.c);
        ctx.beginPath(); ctx.ellipse(0, 0, b.r * 0.86, b.r, 0, 0, Math.PI * 2); ctx.fillStyle = g; ctx.fill();
        ctx.beginPath(); ctx.moveTo(-2.5, b.r * 1.17); ctx.lineTo(0, b.r * 0.95); ctx.lineTo(2.5, b.r * 1.17); ctx.fillStyle = b.c; ctx.fill();
        ctx.restore();
      }
      for (const r of ribbons) {
        r.y += r.vy * dt; r.ph += dt * 2.2;
        if (r.y > h + 10) Object.assign(r, ribbon(-r.len - 10));
        ctx.globalAlpha = 0.75; ctx.strokeStyle = r.c; ctx.lineWidth = 2.6; ctx.lineCap = 'round';
        ctx.beginPath();
        for (let k = 0; k <= r.len; k += 3) { const px = r.x + Math.sin(r.ph + k / r.wl) * r.amp; if (k) ctx.lineTo(px, r.y + k); else ctx.moveTo(px, r.y); }
        ctx.stroke();
      }
      for (const b of bits) {
        b.y += b.vy * dt; b.sw += dt * 1.6; b.x += (b.vx + Math.sin(b.sw) * 16) * dt; b.rot += b.vr * dt; b.flip += b.vf * dt;
        if (b.y > h + 12) Object.assign(b, bit(-12));
        const cf = Math.cos(b.flip);
        ctx.globalAlpha = 0.5 + 0.45 * Math.abs(cf); ctx.fillStyle = b.c;
        ctx.save(); ctx.translate(b.x, b.y); ctx.rotate(b.rot); ctx.scale(1, cf);
        if (b.round) { ctx.beginPath(); ctx.arc(0, 0, b.bh * 0.9, 0, Math.PI * 2); ctx.fill(); } else ctx.fillRect(-b.bw / 2, -b.bh / 2, b.bw, b.bh);
        ctx.restore();
      }
    },
  };
}

// Morcegos batendo as asas pela tela e umas luzinhas roxas flutuando.
function batsSim(lite) {
  let w = 0; let h = 0; let bats = []; let motes = []; let ghosts = [];
  const bat = (first) => {
    const dir = rnd() < 0.5 ? 1 : -1;
    return { dir, x: first ? rnd() * w : (dir > 0 ? -40 : w + 40), y: h * (0.06 + rnd() * 0.5), vx: dir * (55 + rnd() * 70), amp: 14 + rnd() * 26, ph: rnd() * 6.3, fl: 11 + rnd() * 6, s: 0.8 + rnd() * 0.9, wait: first ? 0 : rnd() * 6, t: rnd() * 10 };
  };
  return {
    resize(W, H) {
      w = W; h = H;
      bats = Array.from({ length: lite ? 3 : 7 }, () => bat(true));
      ghosts = lite ? [] : Array.from({ length: 2 }, (_, i) => ({ x: rnd() * w, y: h * (0.3 + rnd() * 0.5), vx: (i ? -1 : 1) * (14 + rnd() * 10), ph: rnd() * 6.3, s: 1.4 + rnd() * 0.8 }));
      motes = lite ? [] : Array.from({ length: 16 }, () => ({ x: rnd() * w, y: rnd() * h, vy: -(6 + rnd() * 10), ph: rnd() * 6.3, c: rnd() < 0.5 ? '#a46bff' : '#ff8a1f' }));
    },
    step(dt, ctx) {
      ctx.globalCompositeOperation = 'lighter';
      for (const m of motes) {
        m.y += m.vy * dt; m.ph += dt * 1.4;
        if (m.y < -10) { m.y = h + 10; m.x = rnd() * w; }
        ctx.globalAlpha = 0.25 + 0.3 * Math.abs(Math.sin(m.ph));
        ctx.drawImage(sprite(m.c), m.x + Math.sin(m.ph) * 10 - 5, m.y - 5, 10, 10);
      }
      ctx.globalCompositeOperation = 'source-over';
      for (const g of ghosts) {
        g.x += g.vx * dt; g.ph += dt * 1.2;
        if (g.x > w + 60) g.x = -60; if (g.x < -60) g.x = w + 60;
        const y = g.y + Math.sin(g.ph) * 18;
        ctx.save(); ctx.translate(g.x, y); ctx.scale(g.s * (g.vx < 0 ? -1 : 1), g.s); ctx.rotate(Math.sin(g.ph) * 0.12);
        ctx.globalAlpha = 0.22 + 0.12 * Math.sin(g.ph * 1.7);
        ctx.fillStyle = '#efeaff';
        ctx.beginPath(); ctx.moveTo(-9, 10); ctx.lineTo(-9, -1); ctx.arc(0, -1, 9, Math.PI, 0); ctx.lineTo(9, 10);
        for (let k = 0; k < 4; k++) { const x0 = 9 - k * 4.5; ctx.quadraticCurveTo(x0 - 1.1, 7 + Math.sin(g.ph * 3 + k) * 2, x0 - 2.25, 10); ctx.quadraticCurveTo(x0 - 3.4, 13, x0 - 4.5, 10); }
        ctx.fill();
        ctx.fillStyle = '#1b1230'; ctx.globalAlpha *= 1.6;
        ctx.beginPath(); ctx.ellipse(-3, -2, 1.6, 2.3, 0, 0, Math.PI * 2); ctx.ellipse(3, -2, 1.6, 2.3, 0, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.ellipse(0, 3.2, 1.4, 1.8, 0, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }
      ctx.fillStyle = '#140a20';
      for (const b of bats) {
        if (b.wait > 0) { b.wait -= dt; continue; }
        b.x += b.vx * dt; b.t += dt; b.ph += dt * b.fl;
        if ((b.dir > 0 && b.x > w + 50) || (b.dir < 0 && b.x < -50)) { Object.assign(b, bat(false)); continue; }
        const y = b.y + Math.sin(b.t * 1.6) * b.amp;
        const f = Math.sin(b.ph); const wy = -7 * f;
        ctx.save(); ctx.translate(b.x, y); ctx.scale(b.s * b.dir, b.s); ctx.globalAlpha = 0.88;
        ctx.beginPath();
        for (const sx of [-1, 1]) {
          ctx.moveTo(0, 0);
          ctx.quadraticCurveTo(sx * 5, wy - 3, sx * 13, wy);
          ctx.quadraticCurveTo(sx * 10.5, wy + 2.5, sx * 9.5, wy + 4.2);
          ctx.quadraticCurveTo(sx * 7, 0.6 + wy * 0.3, sx * 5, 3);
          ctx.quadraticCurveTo(sx * 3, 1.6, 0, 3.2);
        }
        ctx.fill();
        ctx.beginPath(); ctx.arc(0, -0.6, 2.6, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.moveTo(-1.8, -2); ctx.lineTo(-2.4, -5); ctx.lineTo(-0.4, -2.8); ctx.moveTo(1.8, -2); ctx.lineTo(2.4, -5); ctx.lineTo(0.4, -2.8); ctx.fill();
        ctx.fillStyle = '#ffd54d'; ctx.fillRect(-1.3, -1.3, 0.9, 0.9); ctx.fillRect(0.4, -1.3, 0.9, 0.9); ctx.fillStyle = '#140a20';
        ctx.restore();
      }
    },
  };
}

// Fagulhas da fogueira subindo do pé da tela.
function sparksSim(lite) {
  let w = 0; let h = 0; let sp = []; let lamps = [];
  const lamp = (first) => ({ x: 40 + rnd() * (w - 80), y: first ? h * (0.2 + rnd() * 0.8) : h + 40 + rnd() * 200, vy: -(10 + rnd() * 8), ph: rnd() * 6.3, s: 0.8 + rnd() * 0.7, c: ['#e63946', '#ffd166', '#ff8a1f', '#2a9d8f'][Math.floor(rnd() * 4)] });
  const spark = (first) => ({ x: rnd() * w, y: first ? h * (0.35 + rnd() * 0.7) : h + 6 + rnd() * 40, vy: -(34 + rnd() * 52), vx: (rnd() - 0.5) * 12, ph: rnd() * 6.3, s: 4 + rnd() * 5, c: rnd() < 0.5 ? '#ffb43d' : rnd() < 0.5 ? '#ff7a1a' : '#ffe08a' });
  return {
    resize(W, H) { w = W; h = H; sp = Array.from({ length: lite ? 22 : Math.min(64, Math.round(w / 22)) }, () => spark(true)); lamps = lite ? [] : Array.from({ length: 3 }, () => lamp(true)); },
    step(dt, ctx) {
      // Balões de papel subindo bem devagar, com a chama acesa embaixo.
      for (const l of lamps) {
        l.y += l.vy * dt; l.ph += dt;
        if (l.y < -60) Object.assign(l, lamp(false));
        const x = l.x + Math.sin(l.ph * 0.7) * 12; const fade = Math.min(1, l.y / (h * 0.35));
        ctx.save(); ctx.translate(x, l.y); ctx.scale(l.s, l.s); ctx.globalAlpha = 0.75 * fade;
        ctx.globalCompositeOperation = 'lighter';
        ctx.drawImage(sprite('#ff9a2e'), -22, -10, 44, 44);
        ctx.globalCompositeOperation = 'source-over';
        ctx.fillStyle = l.c;
        ctx.beginPath(); ctx.moveTo(0, -16); ctx.bezierCurveTo(12, -14, 13, 2, 7, 10); ctx.lineTo(-7, 10); ctx.bezierCurveTo(-13, 2, -12, -14, 0, -16); ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,.45)'; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(0, -16); ctx.bezierCurveTo(5, -10, 5, 2, 3, 10); ctx.moveTo(0, -16); ctx.bezierCurveTo(-5, -10, -5, 2, -3, 10); ctx.stroke();
        ctx.fillStyle = `rgba(255,${200 + Math.round(Math.sin(l.ph * 9) * 40)},90,1)`;
        ctx.beginPath(); ctx.ellipse(0, 12.5, 2.4, 3.2, 0, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }
      ctx.globalCompositeOperation = 'lighter';
      for (const p of sp) {
        p.y += p.vy * dt; p.ph += dt * 3.2; p.x += (p.vx + Math.sin(p.ph) * 9) * dt;
        const life = (p.y - h * 0.28) / (h * 0.72);
        if (life <= 0) { Object.assign(p, spark(false)); continue; }
        ctx.globalAlpha = Math.min(1, life * 1.3) * (0.55 + 0.45 * Math.abs(Math.sin(p.ph * 2.6)));
        const s = p.s * (0.5 + life * 0.5);
        ctx.drawImage(sprite(p.c), p.x - s / 2, p.y - s / 2, s, s);
      }
      ctx.globalCompositeOperation = 'source-over';
    },
  };
}

function makeSim(season, lite) {
  if (season === 'anonovo') return fireworksSim(lite);
  if (season === 'carnaval') return confettiSim(['#ff4fa3', '#ffd23f', '#4fd1ff', '#3ff08c', '#a46bff', '#ff8a1f', '#ffffff'], { lite, serpentinas: true });
  if (season === 'aniversario') return confettiSim(['#ff5fa8', '#ffd23f', '#4fd1ff', '#3ff08c', '#a46bff', '#ff8a1f'], { lite, baloes: true });
  if (season === 'halloween') return batsSim(lite);
  return sparksSim(lite);
}

function EventParticles({ season, lite }) {
  const ref = useRef(null);
  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return undefined;
    const ctx = canvas.getContext('2d');
    if (!ctx) return undefined;
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    const sim = makeSim(season, lite);
    let w = 0; let h = 0; let raf = 0; let last = 0; let acc = 0;
    const resize = () => {
      w = window.innerWidth; h = window.innerHeight;
      canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      sim.resize(w, h);
    };
    // ~30 quadros por segundo e nada com a aba escondida: pouca CPU/bateria.
    const tick = (t) => {
      raf = requestAnimationFrame(tick);
      const dt = Math.min(0.05, (t - last) / 1000 || 0.016);
      last = t; acc += dt;
      if (document.hidden || acc < 1 / 32) return;
      const step = Math.min(acc, 0.1); acc = 0;
      ctx.clearRect(0, 0, w, h);
      sim.step(step, ctx);
      ctx.globalAlpha = 1;
    };
    resize();
    window.addEventListener('resize', resize);
    raf = requestAnimationFrame(tick);
    return () => { cancelAnimationFrame(raf); window.removeEventListener('resize', resize); };
  }, [season, lite]);
  return <canvas ref={ref} className={`pc-xmas-snow pc-ev2-fx is-${season}`} aria-hidden="true" />;
}

// ---------- Varal embaixo da barra de cima ----------
const SPIDER = svgUrl(spiderIcon());
const BALLOONS = new Map();
const balloonUrl = (c) => { if (!BALLOONS.has(c)) BALLOONS.set(c, svgUrl(balloonIcon(c))); return BALLOONS.get(c); };

function Strip({ season, still }) {
  const bar = useShellElement('.app-shell .top-search-bar');
  const width = useWidth(bar);
  const w = width ? Math.ceil(width / 200) * 200 : 0;
  const art = useMemo(() => (w ? stripArt(season, w) : null), [season, w]);
  const src = useMemo(() => (art ? svgUrl(art.svg) : null), [art]);
  if (!bar || !art) return null;
  return createPortal(
    <span className={`pc-xm2-garland pc-ev2-strip is-${season} ${still ? 'is-still' : ''}`} aria-hidden="true">
      <img src={src} alt="" width={w} height={STRIP.height} draggable={false} />
      {art.spans.map((s) => {
        const style = { left: `${s.x}px`, top: `${s.y}px`, animationDelay: `${((s.i * 0.37) % 2.4).toFixed(2)}s` };
        if (s.k === 'bulb') return <i key={`b${s.x}`} className="pc-xm2-bulb" style={{ left: `${s.x}px`, top: `${s.y}px`, transform: `rotate(${s.a}deg)`, '--c': s.c, animationDelay: `${(s.i % 12) * 0.14}s` }} />;
        if (s.k === 'spider') return <i key={`${s.k}${s.x}`} className="pc-ev2-spider" style={style}><img src={SPIDER} alt="" /></i>;
        if (s.k === 'balloon') return <i key={`${s.k}${s.x}`} className="pc-ev2-balloon" style={style}><img src={balloonUrl(s.c)} alt="" /></i>;
        return <i key={`${s.k}${s.x}`} className={`pc-ev2-${s.k}`} style={style} />;
      })}
    </span>,
    bar,
  );
}

// ---------- Cena no banner da comunidade ----------
function BannerScene({ season }) {
  const banner = useShellElement('.app-shell .sidebar-banner');
  const src = useMemo(() => svgUrl(bannerArt(season, eventYear(season))), [season]);
  if (!banner) return null;
  return createPortal(<img className="pc-xm2-village pc-ev2-banner" src={src} alt="" aria-hidden="true" draggable={false} />, banner);
}

export default function EventDecor({ season, style = 'detalhado' }) {
  const prefs = useEventPrefs(season);
  const [still, setStill] = useState(reducedMotion);
  useEffect(() => {
    const mo = new MutationObserver(() => setStill(reducedMotion()));
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
    return () => mo.disconnect();
  }, []);
  const detailed = style === 'detalhado';
  // Classes e desenhos pequenos no <html> (chapéu, canto do campo de mensagem).
  useEffect(() => {
    const html = document.documentElement;
    html.classList.toggle('pc-ev2', detailed);
    html.classList.toggle('pc-ev2-faixa', detailed && prefs.faixa);
    html.classList.toggle('pc-ev2-detalhes', detailed && prefs.detalhes);
    if (detailed && prefs.detalhes) {
      html.style.setProperty('--pc-ev2-hat', `url("${svgUrl(hatArt(season))}")`);
      html.style.setProperty('--pc-ev2-corner', `url("${svgUrl(cornerArt(season))}")`);
      html.style.setProperty('--pc-ev2-edge', `url("${svgUrl(edgeArt(season))}")`);
    }
    return () => {
      html.classList.remove('pc-ev2', 'pc-ev2-faixa', 'pc-ev2-detalhes');
      ['--pc-ev2-hat', '--pc-ev2-corner', '--pc-ev2-edge'].forEach((k) => html.style.removeProperty(k));
    };
  }, [season, detailed, prefs.faixa, prefs.detalhes]);

  if (style === 'classico') return prefs.efeito && !still ? <EventParticles season={season} lite /> : null;
  if (!detailed) return null;
  return (
    <>
      {prefs.efeito && !still && <EventParticles season={season} lite={false} />}
      {prefs.efeito && (season === 'halloween' || season === 'festajunina') && <div className={`pc-ev2-floor is-${season}`} aria-hidden="true" />}
      {prefs.faixa && <Strip season={season} still={still} />}
      {prefs.banner && <BannerScene season={season} />}
    </>
  );
}

// ---------- Contagem do cartão ----------
// Cada data tem: "pre" (começo da contagem), "start" (o grande dia) e "end".
// Antes do grande dia conta até ele; durante, conta até o fim da festa.
function occurrence(season, Y) {
  const D = (m, d, hr = 0) => new Date(Y, m, d, hr);
  if (season === 'anonovo') return { pre: new Date(Y - 1, 11, 1), start: D(0, 1), end: D(0, 7), preL: '1º de dezembro', startL: 'Réveillon · 01/01', endL: 'Dia de Reis · 06/01' };
  if (season === 'carnaval') {
    const e = easterSunday(Y);
    const add = (n, hr = 0) => new Date(Y, e.getMonth(), e.getDate() + n, hr);
    return { pre: add(-65), start: add(-51), end: add(-46, 12), preL: 'Duas semanas antes', startL: 'Sábado de Carnaval', endL: 'Quarta de Cinzas' };
  }
  if (season === 'halloween') return { pre: D(9, 20), start: D(9, 31), end: D(10, 1), preL: '20 de outubro', startL: 'Noite das Bruxas · 31/10', endL: '1º de novembro' };
  if (season === 'festajunina') return { pre: D(5, 1), start: D(5, 24), end: D(6, 1), preL: '1º de junho', startL: 'São João · 24/06', endL: '1º de julho' };
  return { pre: D(8, 1), start: D(8, 20), end: D(8, 23), preL: '1º de setembro', startL: 'Aniversário · 20/09', endL: '23 de setembro' };
}
function currentOccurrence(season, now) {
  const o = occurrence(season, now.getFullYear());
  return now >= o.end ? occurrence(season, now.getFullYear() + 1) : o;
}
export function eventYear(season, now = new Date()) {
  return currentOccurrence(season, now).start.getFullYear();
}
export function eventClock(season, now = new Date()) {
  const o = currentOccurrence(season, now);
  const live = now >= o.start;
  const target = live ? o.end : o.start;
  const s = Math.floor(Math.max(0, target - now) / 1000);
  const from = live ? o.start : o.pre; const to = live ? o.end : o.start;
  const progress = Math.min(1, Math.max(0, (now - from) / (to - from)));
  return {
    d: Math.floor(s / 86400), h: Math.floor((s % 86400) / 3600), m: Math.floor((s % 3600) / 60), s: s % 60,
    live, progress, year: o.start.getFullYear(), fromL: live ? o.startL : o.preL, toL: live ? o.endL : o.startL,
  };
}

const dias = (n) => `${n} ${n === 1 ? 'dia' : 'dias'}`;
const TEXT = {
  anonovo: {
    chip: '1 a 6 de janeiro', title: (c) => (c.live ? `Feliz ${c.year}!` : `Rumo a ${c.year}!`),
    count: (c) => (c.live ? 'A festa vai até o Dia de Reis' : `Faltam pra ${c.year}`),
    msg: (c) => (c.live ? `${c.year} chegou! Que o ano seja cheio de conquistas — pra você e pra toda a galera do Project Club.` : `Faltam ${dias(c.d)} pra ${c.year}. Separa a roupa branca e prepara o brinde!`),
  },
  carnaval: {
    chip: 'sábado até quarta de cinzas', title: (c) => (c.live ? 'Bom Carnaval!' : 'Vem aí o Carnaval!'),
    count: (c) => (c.live ? 'A folia acaba em' : 'Faltam pra folia'),
    msg: (c) => (c.live ? 'A folia tomou conta do Project Club: confete, serpentina e muita música!' : `Faltam ${dias(c.d)} pro Carnaval. Já escolheu a fantasia?`),
  },
  halloween: {
    chip: '20 a 31 de outubro', title: (c) => (c.live ? 'Noite das Bruxas!' : 'Feliz Halloween!'),
    count: (c) => (c.live ? 'A noite acaba em' : 'Faltam pra Noite das Bruxas'),
    msg: (c) => (c.live ? 'Hoje é Halloween! Cuidado com os morcegos… e com os fantasmas da call.' : `Faltam ${dias(c.d)} pra Noite das Bruxas. Doces ou travessuras?`),
  },
  festajunina: {
    chip: '1 a 30 de junho', title: (c) => (c.live ? 'Viva São João!' : 'Arraiá do Project Club!'),
    count: (c) => (c.live ? 'O arraiá vai até' : 'Faltam pro São João'),
    msg: (c) => (c.live ? 'A fogueira tá acesa e a quadrilha tá formada — anarriê!' : `Faltam ${dias(c.d)} pro São João. Bota o chapéu de palha e vem pro arraiá!`),
  },
  aniversario: {
    chip: '20/09 e os 2 dias seguintes', title: (c) => (c.live ? 'Parabéns, Project Club!' : 'Vem aí o aniversário!'),
    count: (c) => (c.live ? 'A festa acaba em' : 'Faltam pro aniversário'),
    msg: (c) => (c.live ? 'O Project Club tá de aniversário! Obrigado por fazer parte dessa comunidade.' : `Faltam ${dias(c.d)} pro aniversário do Project Club. Já pode ir enchendo os balões!`),
  },
};
const PART_LABELS = {
  anonovo: { efeito: 'Fogos', faixa: 'Festão' },
  carnaval: { efeito: 'Confete', faixa: 'Serpentinas' },
  halloween: { efeito: 'Morcegos', faixa: 'Abóboras' },
  festajunina: { efeito: 'Fagulhas', faixa: 'Bandeirinhas' },
  aniversario: { efeito: 'Balões', faixa: 'Bandeirolas' },
};
const pad = (n) => String(n).padStart(2, '0');
const HERO_SPARKS = [[8, 18, 0], [22, 64, 0.8], [36, 12, 1.6], [52, 30, 0.4], [66, 16, 1.2], [80, 58, 2], [92, 24, 0.6], [44, 78, 1.8], [72, 84, 1]];

/** Ícone do selo da barra de cima no estilo Detalhado. */
const BADGES = new Map();
export function eventBadgeUrl(season) {
  if (!BADGES.has(season)) BADGES.set(season, svgUrl(badgeArt(season)));
  return BADGES.get(season);
}

/** Miolo do cartão do selo nas outras datas, estilo "Detalhado". */
export function EventCard({ season }) {
  const prefs = useEventPrefs(season);
  const [now, setNow] = useState(() => new Date());
  useEffect(() => { const t = setInterval(() => setNow(new Date()), 1000); return () => clearInterval(t); }, []);
  const c = eventClock(season, now);
  const hero = useMemo(() => svgUrl(cardArt(season, c.year)), [season, c.year]);
  const t = TEXT[season];
  const parts = [['efeito', PART_LABELS[season].efeito], ['faixa', PART_LABELS[season].faixa], ['banner', 'Cena no banner'], ['detalhes', 'Chapéu e enfeites']];
  return (
    <>
      <div className="pc-ev2-card-top">
        <img className="pc-ev2-card-hero" src={hero} alt="" draggable={false} />
        {HERO_SPARKS.map(([x, y, d], i) => <i key={i} className="pc-ev2-twinkle" style={{ left: `${x}%`, top: `${y}%`, animationDelay: `${d}s` }} />)}
      </div>
      {['tl', 'tr', 'bl', 'br'].map((k) => (
        <svg key={k} className={`pc-xm2-corner ${k}`} viewBox="0 0 34 34" aria-hidden="true">
          <path d="M3 31 V12 Q3 3 12 3 H31" stroke="var(--ev-accent)" strokeWidth="1.6" fill="none" />
          <path d="M8 31 V14 Q8 8 14 8 H31" stroke="var(--ev-accent)" strokeWidth=".8" fill="none" opacity=".6" />
          <circle cx="12" cy="12" r="2.6" fill="var(--ev-accent)" />
        </svg>
      ))}
      <div className="pc-xm2-card-body">
        <div className="pc-xm2-card-title"><b>{t.title(c)}</b><small>{t.chip}</small></div>
        <div className="pc-ev2-count-l">{t.count(c)}</div>
        <div className="pc-xm2-count" aria-label={`${t.count(c)}: ${c.d} dias, ${c.h} horas e ${c.m} minutos`}>
          <div><b>{c.d}</b><span>{c.d === 1 ? 'dia' : 'dias'}</span></div>
          <div><b>{pad(c.h)}</b><span>horas</span></div>
          <div><b>{pad(c.m)}</b><span>min</span></div>
          <div><b>{pad(c.s)}</b><span>seg</span></div>
        </div>
        <div className="pc-xm2-progress" role="progressbar" aria-valuenow={Math.round(c.progress * 100)} aria-valuemin={0} aria-valuemax={100} aria-label={t.count(c)}>
          <i style={{ width: `${Math.max(3, c.progress * 100)}%` }} />
        </div>
        <div className="pc-xm2-progress-l"><span>{c.fromL}</span><span>{c.toL}</span></div>
        <p className="pc-xm2-msg">{t.msg(c)}</p>
        <div className="pc-xm2-chips">
          {parts.map(([k, label]) => (
            <button type="button" key={k} className={`pc-xm2-chip ${prefs[k] ? 'on' : ''}`} role="switch" aria-checked={!!prefs[k]}
              onClick={() => saveEventPrefs(season, { ...prefs, [k]: !prefs[k] })}>
              <i />{label}
            </button>
          ))}
        </div>
        <p className="pc-xm2-foot">Mude o estilo em Configurações → Aparência → Estilo de eventos.</p>
      </div>
    </>
  );
}
