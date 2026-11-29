// Conteúdo da página inicial pública, num lugar só: a página de hoje
// (LandingPage.jsx) e a versão escondida "anos 2000" (/2000,
// Retro2000Page.jsx) mostram os mesmos apps, a mesma conversa e as mesmas
// perguntas — mudou aqui, muda nas duas.

// Apps da vitrine (o próprio Project Club, o Mod Manager e o RPG Blackout).
// Os programas de criação saíram da vitrine por enquanto (continuam no app).
export const APPS = [
  { id: 'projectclub', name: 'Project Club', what: 'Comunidade com chat, voz e jogos', line: 'Canais de texto e de voz, amigos, Game Hub, loja e economia, no computador, no celular e no navegador.', note: 'Windows, Linux, Android e navegador' },
  { id: 'modmanager', name: 'Mod Manager', what: 'Gerenciador de mods', line: 'Os mods dos seus jogos da Steam, Epic Games e GOG, do Minecraft e do Hytale, com modpacks que entram quando o jogo abre.', note: 'Vem no app para computador' },
  { id: 'blackout', name: 'RPG Blackout', what: 'RPG de mesa', line: 'O compêndio do BLACKOUT abre direto no Project Club, no computador e no celular, pra quem está na mesa.', note: 'Pra quem joga na instância BLACKOUT' },
];

// "Um dia no clube": cada parte do app mostrada como uma mensagem.
// Cada mensagem traz reações (dá pra clicar, igual no app — só na tela).
export const DAY = [
  { t: '19:02', who: 'Nina', c: '#C27C3E', text: 'tem jogo de graça essa semana, já deixei salvo no Game Hub', tag: 'Promoções', icon: 'game', reacts: [['🎮', 4], ['🔥', 2]] },
  { t: '20:15', who: 'Kaio', c: '#23A55A', text: 'baixei o modpack pelo Mod Manager, já tá rodando aqui', tag: 'Mod Manager', icon: 'puzzle', reacts: [['⛏️', 3]] },
  { t: '21:40', who: 'Lia', c: '#4C9FFF', text: 'troquei minhas moedas por uma moldura nova na Loja', tag: 'Loja', icon: 'bag', reacts: [['😍', 5], ['💸', 1]] },
  { t: '22:58', who: 'RiqueBitt', c: '#F23F43', text: 'abri a call 1, vou compartilhar a tela', tag: 'Voz e tela', icon: 'voice', card: true, reacts: [['🙋', 6]] },
  { t: '23:24', who: 'Loritta', c: '#EB459F', text: 'Lembrete: o evento de figurinhas começa amanhã 🎉', tag: 'Eventos', icon: 'trophy', reacts: [['🎉', 8], ['👀', 3]] },
];

// "Antes de entrar": as perguntas de quem ainda não baixou.
export const FAQ = [
  ['Custa alguma coisa?', 'Não. A conta, a comunidade e os apps são gratuitos, sem anúncio. A Assinatura é opcional e só dá vantagens extras.'],
  ['Preciso instalar?', 'Só para o Mod Manager. A comunidade funciona no navegador e no Android.'],
  ['Roda em PC fraco?', 'Sim. O Project Club Lite roda no Windows 7, 8 e 10 (32 ou 64 bits) com 2 GB de RAM, e o app de Android vai do Android 6 em diante, com 1 GB de RAM.'],
];

// Sistema de quem está visitando, pelo navegador: 'windows' | 'lite' | 'linux' | 'android' | null.
export function detectPlatform() {
  const ua = typeof navigator !== 'undefined' ? navigator.userAgent : '';
  if (/android/i.test(ua)) return 'android';
  // Windows 7/8/8.1 (NT 6.x) ou de 32 bits: o app completo não roda, vai o Lite.
  if (/windows nt 6\./i.test(ua) || (/windows/i.test(ua) && !/win64|wow64|x64|amd64/i.test(ua))) return 'lite';
  if (/windows/i.test(ua)) return 'windows';
  if (/linux/i.test(ua)) return 'linux';
  return null;
}
export const PLATFORM_LABEL = { windows: 'Windows', lite: 'Windows', linux: 'Linux', android: 'Android' };
