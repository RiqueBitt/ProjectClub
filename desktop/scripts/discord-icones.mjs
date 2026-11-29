// Gera as imagens da presença no Discord:
//   client/public/discord/<nome>.png       — ícone pequeno (o círculo no canto)
//   client/public/discord/arte-<nome>.png  — arte grande (o quadrado da esquerda)
// O app do PC passa o endereço público deles pro Discord (discordPresence.js).
// Desenhos: Tabler Icons (MIT), os mesmos traços dos ícones de cargo do site.
// Rodar: node desktop/scripts/discord-icones.mjs  (precisa de internet pro npm e do sharp)
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const sharp = require('sharp');
const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const out = join(root, 'client', 'public', 'discord');
mkdirSync(out, { recursive: true });

// nome do arquivo → [ícone do Tabler, cor de fundo (início, fim do degradê)]
export const ICONS = {
  chat: ['message-circle', '#5865f2', '#7c4dff'],
  dm: ['messages', '#3b82f6', '#06b6d4'],
  call: ['headphones', '#16a34a', '#22c55e'],
  'call-mudo': ['microphone-off', '#b45309', '#f59e0b'],
  'call-surdo': ['headphones-off', '#b91c1c', '#ef4444'],
  loja: ['shopping-bag', '#db2777', '#f472b6'],
  carteira: ['coins', '#ca8a04', '#facc15'],
  jogos: ['device-gamepad-2', '#7c3aed', '#a78bfa'],
  perfil: ['user', '#0f766e', '#2dd4bf'],
  eventos: ['calendar-event', '#ea580c', '#fb923c'],
  forum: ['notes', '#475569', '#94a3b8'],
  cla: ['shield', '#1d4ed8', '#60a5fa'],
  figurinhas: ['cards', '#c026d3', '#e879f9'],
  inicio: ['home', '#2563eb', '#8b5cf6'],
};

const work = mkdtempSync(join(tmpdir(), 'tabler-'));
const tgz = execFileSync('npm', ['pack', '@tabler/icons@3.53.0', '--silent'], { cwd: work, encoding: 'utf8' }).trim().split('\n').pop();
execFileSync('tar', ['xzf', tgz], { cwd: work });

const S = 256;
for (const [name, [icon, c1, c2]] of Object.entries(ICONS)) {
  const src = readFileSync(join(work, 'package', 'icons', 'outline', `${icon}.svg`), 'utf8');
  const inner = src.replace(/^[\s\S]*?<svg[^>]*>/, '').replace(/<\/svg>\s*$/, '').replace(/<path stroke="none"[^>]*\/>/, '');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${S}" height="${S}" viewBox="0 0 ${S} ${S}">
  <defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${c1}"/><stop offset="1" stop-color="${c2}"/></linearGradient></defs>
  <circle cx="128" cy="128" r="128" fill="url(#g)"/>
  <circle cx="128" cy="128" r="120" fill="none" stroke="#ffffff" stroke-opacity=".18" stroke-width="4"/>
  <g transform="translate(56 56) scale(6)" fill="none" stroke="#ffffff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${inner}</g>
</svg>`;
  writeFileSync(join(out, `${name}.png`), await sharp(Buffer.from(svg)).png({ compressionLevel: 9 }).toBuffer());
  console.log(name);
}

// Arte grande: quadrado com degradê, brilho, pontinhos e o desenho grande no
// meio (o Discord arredonda os cantos sozinho).
const A = 512;
for (const [name, [icon, c1, c2]] of Object.entries(ICONS)) {
  const src = readFileSync(join(work, 'package', 'icons', 'outline', `${icon}.svg`), 'utf8');
  const inner = src.replace(/^[\s\S]*?<svg[^>]*>/, '').replace(/<\/svg>\s*$/, '').replace(/<path stroke="none"[^>]*\/>/, '');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${A}" height="${A}" viewBox="0 0 ${A} ${A}">
  <defs>
    <linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${c1}"/><stop offset="1" stop-color="${c2}"/></linearGradient>
    <radialGradient id="luz" cx=".22" cy=".18" r=".75"><stop offset="0" stop-color="#fff" stop-opacity=".38"/><stop offset=".55" stop-color="#fff" stop-opacity="0"/></radialGradient>
    <radialGradient id="sombra" cx=".85" cy=".95" r=".7"><stop offset="0" stop-color="#000" stop-opacity=".35"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient>
    <pattern id="pontos" width="24" height="24" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r="2" fill="#fff" fill-opacity=".10"/></pattern>
    <filter id="f" x="-30%" y="-30%" width="160%" height="160%"><feDropShadow dx="0" dy="10" stdDeviation="12" flood-color="#000" flood-opacity=".35"/></filter>
  </defs>
  <rect width="${A}" height="${A}" fill="url(#g)"/>
  <rect width="${A}" height="${A}" fill="url(#pontos)"/>
  <rect width="${A}" height="${A}" fill="url(#luz)"/>
  <rect width="${A}" height="${A}" fill="url(#sombra)"/>
  <circle cx="256" cy="256" r="170" fill="#fff" fill-opacity=".10"/>
  <circle cx="256" cy="256" r="170" fill="none" stroke="#fff" stroke-opacity=".22" stroke-width="3"/>
  <g filter="url(#f)" transform="translate(136 136) scale(10)" fill="none" stroke="#ffffff" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">${inner}</g>
</svg>`;
  writeFileSync(join(out, `arte-${name}.png`), await sharp(Buffer.from(svg)).png({ compressionLevel: 9 }).toBuffer());
}
console.log('artes ok');
