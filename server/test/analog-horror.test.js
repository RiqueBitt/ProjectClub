// Analog horror: capítulos no servidor (fora do GitHub) viram pastas e arquivos do computador fictício.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const ah = require('../src/services/analogHorror');

const EXEMPLO = path.join(__dirname, '../../analog-horror/exemplo');

test('manifesto do capítulo de exemplo: pastas criadas, texto junto, mídia por endereço, datas fictícias', () => {
  const m = ah.manifest(EXEMPLO);
  assert.deepEqual(m.chapters, [{ id: 'teste', nome: 'Capítulo de teste (sem história)' }]);
  const by = Object.fromEntries(m.nodes.map((n) => [n.path, n]));
  assert.equal(by['C:/Documents and Settings/Administrator/My Documents/Teste'].type, 'folder');
  const leia = by['C:/Documents and Settings/Administrator/My Documents/Teste/LEIA-ME.txt'];
  assert.match(leia.content, /chegando do servidor/);
  assert.equal(leia.created, '1999-11-29T03:17:00');
  const img = by['C:/Documents and Settings/Administrator/My Documents/Teste/barras-de-teste.jpg'];
  assert.equal(img.mime, 'image/jpeg');
  assert.equal(img.url, '/api/ah/arquivo/teste/barras-de-teste.jpg');
  assert.ok(img.size > 1000);
  assert.equal(img.content, undefined);
  assert.equal(by['C:/Temp/escondido.txt'].hidden, true);
});

test('só capítulo publicado; caminho e arquivo seguros', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ah-'));
  const cap = (id, data) => { fs.mkdirSync(path.join(dir, 'capitulos', id), { recursive: true }); fs.writeFileSync(path.join(dir, 'capitulos', id, 'capitulo.json'), JSON.stringify(data)); };
  cap('rascunho', { publicado: false, arquivos: [{ caminho: 'C:/x.txt', texto: 'segredo' }] });
  cap('ok', { publicado: true, arquivos: [
    { caminho: 'C:/../fora.txt', texto: 'x' },
    { caminho: 'E:/fora.txt', texto: 'x' },
    { caminho: 'C:/a/b.txt', arquivo: '../../senha.txt' },
    { caminho: 'C:/a/ok.txt', texto: 'ok' },
  ] });
  fs.writeFileSync(path.join(dir, 'capitulos', 'rascunho', 'foto.jpg'), 'x');
  const m = ah.manifest(dir);
  assert.deepEqual(m.chapters.map((c) => c.id), ['ok']);
  assert.deepEqual(m.nodes.map((n) => n.path).sort(), ['C:/a', 'C:/a/ok.txt']);
  assert.equal(ah.mediaFile('rascunho', 'foto.jpg', dir), null, 'capítulo não publicado não entrega arquivo');
  assert.equal(ah.mediaFile('ok', '../capitulo.json', dir), null);
  assert.equal(ah.mediaFile('ok', 'naolistado.jpg', dir), null);
  assert.equal(ah.mediaFile('../x', 'a.jpg', dir), null);
  const f = ah.mediaFile('teste', 'tom-de-teste.mp3', EXEMPLO);
  assert.equal(f.mime, 'audio/mpeg');
});

test('pasta sem capítulos: manifesto vazio, sem erro', () => {
  assert.deepEqual(ah.manifest(path.join(os.tmpdir(), 'nao-existe-ah')), { chapters: [], nodes: [] });
});
