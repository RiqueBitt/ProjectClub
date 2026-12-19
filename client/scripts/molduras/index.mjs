// Todas as molduras de perfil (uma lista por arquivo de cenas). Cada item diz a
// coleção, o arquivo e o nome que aparece na Loja, e desenha a moldura. Com
// `anim` a moldura é animada: draw(s, t) é chamado uma vez por quadro (t de 0 a 1).
import { Frame, S, SCALE } from './kit.mjs';

const parts = [];
for (const f of ['a', 'b', 'c', 'd']) { try { parts.push(...(await import(`./${f}.mjs`)).default); } catch (e) { if (e.code !== 'ERR_MODULE_NOT_FOUND') throw e; } }

export const MOLDURAS = parts;
export default parts.map((m, i) => ({
  slug: `${m.col}-${m.file}`, group: 'Molduras de perfil', label: m.anim ? `${m.name} (animada)` : m.name, out: `loja/${m.col}/${m.file}.webp`,
  w: S, h: S, transparent: true, scale: SCALE, frames: m.anim ? (m.frames || 16) : 0, fps: m.fps || 10,
  svg: (t = 0) => { const s = new Frame(9000 + i * 17); m.draw(s, t); return s.svg(); },
}));
