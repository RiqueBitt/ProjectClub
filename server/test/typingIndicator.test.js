const test = require('node:test');
const assert = require('node:assert');
const ti = require('../src/services/typingIndicator');

test('aceita 3 emojis (unicode e da comunidade), animação e texto prontos', () => {
  const r = ti.sanitize({ emojis: ['🐧', '👍🏽', { url: '/media/emojis/pingu.webp', name: 'pingu' }], animation: 'wave', text: 'está latindo…' });
  assert.deepEqual(r.value, { e: [{ u: '🐧' }, { u: '👍🏽' }, { i: '/media/emojis/pingu.webp', n: 'pingu' }], a: 'wave', t: 'está latindo…' });
});

test('recusa letras, endereço de fora e menos de 3 emojis; animação/texto inventados viram o padrão', () => {
  assert.ok(ti.sanitize({ emojis: ['a', '🐧', '🐧'] }).error);
  assert.ok(ti.sanitize({ emojis: ['🐧', '🐧', { url: 'https://evil.example/x.png', name: 'x' }] }).error);
  assert.ok(ti.sanitize({ emojis: ['🐧', '🐧', { url: '/media/../segredo', name: 'x' }] }).error);
  assert.ok(ti.sanitize({ emojis: ['🐧'] }).error);
  const r = ti.sanitize({ emojis: ['🐧', '🐧', '🐧'], animation: 'explodir', text: 'está hackeando…' });
  assert.equal(r.value.a, 'none');
  assert.equal(r.value.t, ti.TEXTS[0]);
});

test('os outros só veem o indicador enquanto a assinatura vale', async () => {
  const saved = JSON.stringify({ e: [{ u: '🐧' }, { u: '🐧' }, { u: '🐧' }], a: 'bounce', t: 'está grasnando…' });
  const now = Date.now();
  const db = (u) => ({ user: { findUnique: async () => u } });
  ti.invalidate('a'); ti.invalidate('b'); ti.invalidate('c');
  const ativo = await ti.forUser('a', { db: db({ typingIndicator: saved, supporterTier: 'SUBSCRIBER', supporterUntil: new Date(now + 86400000) }), now });
  assert.equal(ativo.t, 'está grasnando…');
  const vencido = await ti.forUser('b', { db: db({ typingIndicator: saved, supporterTier: 'SUBSCRIBER', supporterUntil: new Date(now - 1000) }), now });
  assert.equal(vencido, null);
  const semAssinatura = await ti.forUser('c', { db: db({ typingIndicator: saved, supporterTier: 'NONE', supporterUntil: null }), now });
  assert.equal(semAssinatura, null);
});
