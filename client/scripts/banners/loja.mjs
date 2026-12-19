// Junta todas as cenas da Loja (um banner por coleção).
import { Scene } from './kit.mjs';

const parts = [];
for (const f of ['a', 'b', 'c', 'd']) { try { parts.push((await import(`./loja-${f}.mjs`)).default); } catch (e) { if (e.code !== 'ERR_MODULE_NOT_FOUND') throw e; } }
const scenes = Object.assign({}, ...parts);

const NAMES = { 'rede-neon': 'Rede Neon', fliperama: 'Fliperama', retrowave: 'Retrowave', assombrado: 'Assombrado', cosmos: 'Cosmos', 'jardim-japones': 'Jardim Japonês', 'fogo-e-gelo': 'Fogo e Gelo', 'reino-antigo': 'Reino Antigo', 'velho-oeste': 'Velho Oeste', 'tarde-tranquila': 'Tarde Tranquila', 'erro-fatal': 'Erro Fatal', 'album-de-fotos': 'Álbum de Fotos', 'oceano-profundo': 'Oceano Profundo', 'floresta-encantada': 'Floresta Encantada', 'volta-as-aulas': 'Volta às Aulas', engrenagens: 'Engrenagens', catedral: 'Catedral', doceria: 'Doceria', 'noite-feliz': 'Noite Feliz', cromado: 'Cromado', 'operacao-tatica': 'Operação Tática', 'arte-de-rua': 'Arte de Rua', galeria: 'Galeria', 'cidade-sombria': 'Cidade Sombria', nostalgia: 'Nostalgia', 'fonte-mania': 'Fonte Mania' };

export default Object.keys(scenes).map((slug, i) => ({
  slug, group: 'Loja — banner de cada coleção', label: NAMES[slug] || slug, out: `loja/${slug}/banner.webp`,
  svg: () => { const s = new Scene(1000 + i * 7); scenes[slug](s); return s.svg(); },
}));
