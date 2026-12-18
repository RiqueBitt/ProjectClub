// Baixa pacotes de emoji embutidos pra client/public/emoji-sets/<pasta>/ +
// manifest.json (o servidor cria as coleções no boot: services/cpEmotes.js).
//  - clubpenguin: emoticons ORIGINAIS do jogo, das wikis (MediaWiki API).
//    Só ACRESCENTA: o que já existe na pasta fica como está.
//  - blobs: o conjunto principal do blobs.gg (Blob Emoji, Apache 2.0),
//    lista em api.mousey.app e imagens no CDN do Discord.
// Rodado pelo workflow emoji-packs.yml. Sem dependências (Node 20).
import { mkdir, writeFile, readFile, readdir } from 'node:fs/promises';
import path from 'node:path';
import { createRequire } from 'node:module';

// sharp instalado à parte pelo workflow (SHARP_DIR), só pra reduzir as
// imagens gigantes da wiki pra tamanho de emoji.
const sharp = process.env.SHARP_DIR ? createRequire(path.join(process.env.SHARP_DIR, 'x.js'))('sharp') : null;

const UA = 'ProjectClubEmojis/1.0 (github.com/RiqueBitt/ProjectClub)';
const MAX_BYTES = 600 * 1024;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function get(url, as = 'json') {
  for (let i = 0; i < 4; i += 1) {
    try {
      const res = await fetch(url, { headers: { 'User-Agent': UA } });
      if (res.ok) return as === 'json' ? res.json() : as === 'text' ? res.text() : res;
      if (res.status === 404) return null;
      console.warn(`HTTP ${res.status} ${url}`);
    } catch (e) { console.warn(`${e.message} ${url}`); }
    await sleep(1500 * (i + 1));
  }
  return null;
}

async function save(dir, name, url, { resize = false } = {}) {
  const res = await get(url, 'raw');
  if (!res) return null;
  const type = res.headers.get('content-type') || '';
  const ext = type.includes('gif') ? 'gif' : type.includes('png') ? 'png' : type.includes('webp') ? 'webp' : null;
  if (!ext) { console.warn(`Pulando ${name}: tipo ${type}`); return null; }
  const buf = Buffer.from(await res.arrayBuffer());
  if (resize && sharp) {
    const out = await sharp(buf, { animated: ext === 'gif' })
      .resize(96, 96, { fit: 'inside', withoutEnlargement: true })
      .webp({ quality: 90, effort: 5 }).toBuffer();
    const file = `${name}.webp`;
    await writeFile(path.join(dir, file), out);
    return file;
  }
  if (buf.length > MAX_BYTES) { console.warn(`Pulando ${name}: ${buf.length} bytes`); return null; }
  const file = `${name}.${ext}`;
  await writeFile(path.join(dir, file), buf);
  return file;
}

// ---------------- Club Penguin ----------------
const CP_WIKIS = [
  // Aqui cada emoticon é uma PÁGINA ("Cake Emote") e o arquivo tem nome
  // genérico (InterfaceShape52.png): o nome sai do título da página.
  { api: 'https://clubpenguinemoticons.fandom.com/api.php', pages: [], cats: ['Category:Emotes', 'Category:Emoticons'], byPage: true },
  { api: 'https://clubpenguin.fandom.com/api.php', pages: ['Emoticons', 'Emotes', 'List of emoticons'], cats: ['Category:Emoticons', 'Category:Emotes'] },
  { api: 'https://archives.clubpenguinwiki.info/api.php', pages: ['Emoticons', 'Emotes'], cats: ['Category:Emoticons', 'Category:Emotes'] },
];
// Mesmo desenho de um que já existe com outro nome.
const CP_DUP = new Set(['cp_coffee_cup', 'cp_blue_puffle', 'cp_happy', 'cp_laugh', 'cp_wink', 'cp_joystick', 'cp_raspberry_face']);
const CP_FILE_RE = /emot|emoji|smil/i;
// Folhas com vários emoticons, telas e versões pequenas repetidas.
const CP_SKIP_RE = /^File:(Emoticons|PenguinChatEmotes)\.|login screen|InterfaceShape|MwEmoticons|\d+ ?px|^File:MadEmote\./i;

function cpSlug(title) {
  const base = title.replace(/^(File|Arquivo):/i, '').replace(/\.(png|gif|jpe?g|svg|webp)$/i, '')
    .normalize('NFD').replace(/[̀-ͯ]/g, '')
    .replace(/\b(emoticons?|emotes?|emoji|icon|interface ?shape|new)\b/gi, ' ')
    .toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 29).replace(/_+$/, '');
  return base ? `cp_${base}` : null;
}

async function mw(api, params) {
  return get(`${api}?${new URLSearchParams({ format: 'json', formatversion: '2', ...params })}`);
}

async function cpFiles(wiki) {
  const files = new Set();
  for (const cat of wiki.cats) {
    let cont = {};
    do {
      const d = await mw(wiki.api, { action: 'query', list: 'categorymembers', cmtitle: cat, cmlimit: '500', cmtype: 'file|page', ...cont });
      if (!d) break;
      for (const m of d.query?.categorymembers || []) {
        if (m.ns === 6) files.add(m.title);
        else if (m.ns === 0) wiki.pages.push(m.title);
      }
      cont = d.continue || null;
    } while (cont);
  }
  for (let i = 0; i < wiki.pages.length; i += 20) {
    let cont = {};
    do {
      const d = await mw(wiki.api, { action: 'query', titles: wiki.pages.slice(i, i + 20).join('|'), prop: 'images', imlimit: '500', ...cont });
      if (!d) break;
      for (const p of d.query?.pages || []) for (const im of p.images || []) {
        if (wiki.all || CP_FILE_RE.test(im.title)) files.add(im.title);
      }
      cont = d.continue || null;
    } while (cont);
  }
  return [...files];
}

async function cpByPage(wiki) {
  const pages = new Set();
  const seen = new Set();
  const queue = [...wiki.cats];
  while (queue.length) {
    const cat = queue.shift();
    if (seen.has(cat)) continue;
    seen.add(cat);
    let cont = {};
    do {
      const d = await mw(wiki.api, { action: 'query', list: 'categorymembers', cmtitle: cat, cmlimit: '500', cmtype: 'page|subcat', ...cont });
      if (!d) break;
      for (const m of d.query?.categorymembers || []) {
        if (m.ns === 14 && seen.size < 30) queue.push(m.title);
        else if (m.ns === 0) pages.add(m.title);
      }
      cont = d.continue || null;
    } while (cont);
  }
  const out = []; // { title, url, sha1? }
  const list = [...pages];
  for (let i = 0; i < list.length; i += 40) {
    const d = await mw(wiki.api, { action: 'query', titles: list.slice(i, i + 40).join('|'), prop: 'pageimages', piprop: 'original' });
    for (const p of d?.query?.pages || []) if (p.original?.source) out.push({ title: p.title, url: p.original.source, w: p.original.width, h: p.original.height });
  }
  return out;
}

async function clubPenguin() {
  const dir = path.resolve('client/public/emoji-sets/clubpenguin');
  await mkdir(dir, { recursive: true });
  const manifest = JSON.parse(await readFile(path.join(dir, 'manifest.json'), 'utf8').catch(() => '[]'));
  const names = new Set(manifest.map((e) => e.name));
  const seenHashes = new Set();
  let added = 0;
  for (const wiki of CP_WIKIS) {
    if (wiki.byPage) {
      const items = await cpByPage(wiki);
      console.log(`${wiki.api}: ${items.length} página(s)`);
      for (const it of items) {
        const name = cpSlug(it.title);
        if (!name || names.has(name) || seenHashes.has(it.url)) continue;
        seenHashes.add(it.url);
        const file = await save(dir, name, it.url, { resize: true });
        if (!file) continue;
        manifest.push({ name, file, title: it.title, source: it.url });
        names.add(name); added += 1;
        console.log(`✓ ${name} ← ${it.title}`);
      }
      continue;
    }
    const files = await cpFiles(wiki);
    console.log(`${wiki.api}: ${files.length} arquivo(s)`);
    for (let i = 0; i < files.length; i += 40) {
      const d = await mw(wiki.api, { action: 'query', titles: files.slice(i, i + 40).join('|'), prop: 'imageinfo', iiprop: 'url|size|sha1|mime' });
      for (const p of d?.query?.pages || []) {
        const info = p.imageinfo?.[0];
        if (!info || !/png|gif|webp/.test(info.mime || '')) continue;
        if (CP_SKIP_RE.test(p.title) || info.width < 12) continue;
        if (seenHashes.has(info.sha1)) continue;
        seenHashes.add(info.sha1);
        const name = cpSlug(p.title);
        if (!name || names.has(name) || CP_DUP.has(name)) continue;
        const file = await save(dir, name, info.url, { resize: true });
        if (!file) continue;
        manifest.push({ name, file, title: p.title.replace(/^File:/i, ''), source: info.url });
        names.add(name); added += 1;
        console.log(`✓ ${name} ← ${p.title}`);
      }
    }
  }
  manifest.sort((a, b) => a.name.localeCompare(b.name));
  await writeFile(path.join(dir, 'manifest.json'), `${JSON.stringify(manifest, null, 2)}\n`);
  console.log(`Club Penguin: +${added} (total ${manifest.length})`);
}

// ---------------- Blobs (blobs.gg) ----------------
async function blobs() {
  const dir = path.resolve('client/public/emoji-sets/blobs');
  await mkdir(dir, { recursive: true });
  const raw = await get('https://api.mousey.app/v3/emoji/blobs', 'text');
  if (!raw) throw new Error('api.mousey.app não respondeu');
  // ids do Discord passam do limite do Number: vira texto antes do parse.
  const data = JSON.parse(raw.replace(/"id"\s*:\s*(\d+)/g, '"id":"$1"'));
  const guilds = Object.values(data.blobs || data);
  const have = new Set(await readdir(dir).catch(() => []));
  const manifest = [];
  const names = new Set();
  for (const g of guilds) {
    for (const e of g.emoji || []) {
      let name = String(e.name || '').toLowerCase().replace(/[^a-z0-9_]/g, '_');
      if (!name.startsWith('blob')) name = `blob_${name}`;
      name = name.slice(0, 32).replace(/_+$/, '');
      if (!/^blob[a-z0-9_]{1,28}$/.test(name) || names.has(name)) continue;
      names.add(name);
      const ext = e.animated ? 'gif' : 'png';
      let file = `${name}.${ext}`;
      if (!have.has(file)) {
        file = await save(dir, name, `https://cdn.discordapp.com/emojis/${e.id}.${ext}?size=64&quality=lossless`);
        if (!file) continue;
      }
      manifest.push({ name, file, title: g.name, source: `https://cdn.discordapp.com/emojis/${e.id}.${ext}` });
    }
  }
  if (manifest.length < 50) throw new Error(`Só ${manifest.length} blobs — nada gravado.`);
  await writeFile(path.join(dir, 'manifest.json'), `${JSON.stringify(manifest, null, 2)}\n`);
  await writeFile(path.join(dir, 'LICENSE.txt'), 'Blob Emoji (https://blobs.gg) — Apache License 2.0. Baseados nos blobs do Google Noto Emoji.\n');
  console.log(`Blobs: ${manifest.length}`);
}

await clubPenguin();
await blobs();
