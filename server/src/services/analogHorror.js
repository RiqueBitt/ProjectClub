// Analog horror (página secreta): os capítulos moram no SERVIDOR, fora do
// repositório (que é público) — assim ninguém lê a história no GitHub.
//
// Pasta: AH_CONTENT_DIR (padrão server/data/analog-horror, ignorada pelo git).
//   capitulos/<id>/capitulo.json
//   capitulos/<id>/<arquivos de mídia e texto>
//
// capitulo.json:
// {
//   "id": "teste", "nome": "Capítulo de teste", "publicado": true, "ordem": 0,
//   "arquivos": [
//     { "caminho": "C:/Documents and Settings/Administrator/My Documents/LEIA-ME.txt",
//       "texto": "conteúdo direto" },                      // ou "arquivo": "leia-me.txt"
//     { "caminho": "C:/.../foto.jpg", "arquivo": "foto.jpg",
//       "criado": "1999-11-29T03:17:00", "modificado": "1999-11-30T22:04:00",
//       "oculto": false, "autor": "..." , "nota": "..." }
//   ]
// }
// Pastas que não existem são criadas sozinhas. Texto vai junto no manifesto;
// mídia (imagem, som, vídeo) vira um endereço /api/ah/arquivo/<capítulo>/<arquivo>.
// Só capítulo com "publicado": true aparece. A forma de liberar capítulos
// (progresso, pistas) e o jeito de entrar na página ainda serão definidos.
const fs = require('fs');
const path = require('path');

const DEFAULT_DIR = path.resolve(__dirname, '../../data/analog-horror');
const contentDir = () => process.env.AH_CONTENT_DIR || DEFAULT_DIR;
const ID_RE = /^[a-z0-9][a-z0-9-]{0,40}$/;
const FILE_RE = /^[A-Za-z0-9][A-Za-z0-9 ._()-]{0,120}$/;
const TEXT_MAX = 200 * 1024;

const MIME = {
  '.txt': 'text/plain', '.log': 'text/plain', '.ini': 'text/plain', '.csv': 'text/plain', '.htm': 'text/html', '.html': 'text/html',
  '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png', '.gif': 'image/gif', '.bmp': 'image/bmp', '.webp': 'image/webp',
  '.mp3': 'audio/mpeg', '.wav': 'audio/wav', '.ogg': 'audio/ogg', '.m4a': 'audio/mp4', '.mp4': 'video/mp4', '.webm': 'video/webm',
};
const mimeOf = (name) => MIME[path.extname(String(name)).toLowerCase()] || 'application/octet-stream';
const isText = (mime) => mime.startsWith('text/');

// Caminho do computador fictício: C:/... ou D:/..., sem "..", sem caracteres proibidos no Windows.
function cleanVirtualPath(p) {
  const s = String(p || '').replace(/\\/g, '/').replace(/\/+/g, '/').replace(/\/$/, '');
  if (!/^[CD]:\//i.test(s)) return null;
  const parts = s.slice(3).split('/');
  if (parts.some((x) => !x || x === '.' || x === '..' || /[:*?"<>|]/.test(x) || /[. ]$/.test(x))) return null;
  return `${s.slice(0, 2).toUpperCase()}/${parts.join('/')}`;
}
// Data fictícia como foi escrita ("1999-11-29T03:17:00", sem fuso): quem lê é
// o navegador, que mostra exatamente essa hora no relógio do computador fictício.
const DATE_RE = /^\d{4}-\d{2}-\d{2}(T\d{2}:\d{2}(:\d{2})?)?$/;
const toMs = (v) => (typeof v === 'string' && DATE_RE.test(v) ? v : null);

function readChapter(id, dir = contentDir()) {
  if (!ID_RE.test(id)) return null;
  const base = path.join(dir, 'capitulos', id);
  try {
    const data = JSON.parse(fs.readFileSync(path.join(base, 'capitulo.json'), 'utf8'));
    return { ...data, id, base };
  } catch { return null; }
}

function listChapters(dir = contentDir()) {
  let ids = [];
  try { ids = fs.readdirSync(path.join(dir, 'capitulos')).filter((x) => ID_RE.test(x)); } catch { return []; }
  return ids.map((id) => readChapter(id, dir)).filter((c) => c && c.publicado === true)
    .sort((a, b) => (a.ordem ?? 0) - (b.ordem ?? 0) || a.id.localeCompare(b.id));
}

// Lista de pastas e arquivos que o computador fictício monta ao ligar.
function manifest(dir = contentDir()) {
  const nodes = new Map();
  const folder = (p) => {
    const parts = p.split('/');
    for (let i = 2; i < parts.length; i++) {
      const fp = parts.slice(0, i).join('/');
      if (fp.length > 3 && !nodes.has(fp.toLowerCase())) nodes.set(fp.toLowerCase(), { path: fp, type: 'folder' });
    }
  };
  const chapters = listChapters(dir);
  for (const c of chapters) {
    for (const f of Array.isArray(c.arquivos) ? c.arquivos : []) {
      const vp = cleanVirtualPath(f.caminho);
      if (!vp) continue;
      folder(vp);
      if (f.tipo === 'pasta') { nodes.set(vp.toLowerCase(), { path: vp, type: 'folder', hidden: !!f.oculto }); continue; }
      const node = {
        path: vp, type: 'file', chapter: c.id,
        created: toMs(f.criado), modified: toMs(f.modificado), hidden: !!f.oculto,
        meta: { autor: f.autor || null, nota: f.nota || null },
      };
      if (typeof f.texto === 'string') {
        node.mime = 'text/plain'; node.content = f.texto.slice(0, TEXT_MAX);
      } else if (f.arquivo && FILE_RE.test(f.arquivo)) {
        node.mime = f.mime || mimeOf(f.arquivo);
        if (isText(node.mime)) {
          try { node.content = fs.readFileSync(path.join(c.base, f.arquivo), 'utf8').slice(0, TEXT_MAX); } catch { continue; }
        } else {
          node.url = `/api/ah/arquivo/${c.id}/${encodeURIComponent(f.arquivo)}`;
          try { node.size = fs.statSync(path.join(c.base, f.arquivo)).size; } catch { continue; }
        }
      } else continue;
      nodes.set(vp.toLowerCase(), node);
    }
  }
  return { chapters: chapters.map((c) => ({ id: c.id, nome: c.nome || c.id })), nodes: [...nodes.values()] };
}

// Arquivo de mídia de um capítulo publicado (só os listados no capitulo.json).
function mediaFile(id, name, dir = contentDir()) {
  if (!FILE_RE.test(String(name || ''))) return null;
  const c = readChapter(id, dir);
  if (!c || c.publicado !== true) return null;
  if (!(c.arquivos || []).some((f) => f.arquivo === name)) return null;
  const full = path.join(c.base, name);
  if (path.dirname(full) !== c.base || !fs.existsSync(full)) return null;
  return { full, mime: mimeOf(name) };
}

module.exports = { manifest, mediaFile, listChapters, cleanVirtualPath, contentDir };
