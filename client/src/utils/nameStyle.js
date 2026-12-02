import { shopFontFamily } from './shopFont';
// Cosmetic display-name styling — font/color/effect the person picked in
// Configurações > Meu Perfil (see schema.prisma's User.profileNameFont).
// Applied wherever a display name shows (profile page, chat messages,
// member list) — see hasCustomNameStyle() below for how each caller
// decides whether to bother applying it at all.

export const NAME_FONTS = [
  { value: 'NORMAL', label: 'Normal' },
  { value: 'PIXEL', label: 'Pixel' },
  { value: 'CARTOON', label: 'Cartoon' },
  { value: 'MEDIEVAL', label: 'Medieval' },
  { value: 'HANDWRITING', label: 'Manuscrita' },
  // Item pedido: "adicione mais fontes... mais 10" — todas conferidas
  // no catálogo real do Google Fonts antes de usar (ver o <link> em
  // index.html, onde elas são de fato carregadas — sem isso, o nome
  // cairia silenciosamente na fonte padrão do sistema).
  { value: 'CREEPY', label: 'Assombrada' },
  { value: 'FUTURISTIC', label: 'Futurista' },
  { value: 'SIGNATURE', label: 'Assinatura' },
  { value: 'BOLD_CONDENSED', label: 'Impacto' },
  { value: 'ROUNDED', label: 'Arredondada' },
  { value: 'CASUAL_SCRIPT', label: 'Casual' },
  { value: 'RETRO_NEON', label: 'Retrô' },
  { value: 'URBAN', label: 'Urbana' },
  { value: 'ELEGANT_SERIF', label: 'Elegante' },
  { value: 'PLAYFUL', label: 'Divertida' },
  // Item pedido: "adicione mais 1 fonte" — conferida no catálogo real
  // do Google Fonts antes de usar, igual as outras 15.
  { value: 'BOLD_SCRIPT', label: 'Retrô Script' },
];

export const NAME_EFFECTS = [
  { value: 'SOLID', label: 'Normal (Sólido)' },
  { value: 'NEON', label: 'Néon' },
  { value: 'GRADIENT', label: 'Gradiente' },
  { value: 'POP', label: 'Pop' },
  { value: 'SKETCH', label: 'Desenho' },
  // Item pedido: "adicione mais... 10 estilos de nome"
  { value: 'SHADOW_3D', label: 'Sombra 3D' },
  { value: 'OUTLINE', label: 'Só contorno' },
  { value: 'RAINBOW', label: 'Arco-íris' },
  { value: 'GLITCH', label: 'Falha (Glitch)' },
  { value: 'ICE', label: 'Gelo' },
  { value: 'FIRE', label: 'Fogo' },
  { value: 'METALLIC', label: 'Metálico' },
  { value: 'SHINE', label: 'Brilho' },
  { value: 'EMBOSS', label: 'Relevo' },
  { value: 'DOUBLE_STROKE', label: 'Contorno duplo' },
  // Item pedido: "adicione mais 1 efeito"
  { value: 'GOLD', label: 'Dourado' },
];

// Exportada pra quem precisa saber a fonte de verdade de cada opção
// sem passar por nameStyleProps inteiro (ver o seletor visual de fonte
// em UserSettingsModal.jsx, que mostra uma amostra "Abc" de cada uma).
export const FONT_FAMILY = {
  NORMAL: undefined, // inherits the app's own default font
  PIXEL: "'Press Start 2P', monospace",
  CARTOON: "'Bangers', cursive",
  MEDIEVAL: "'MedievalSharp', cursive",
  HANDWRITING: "'Permanent Marker', cursive",
  CREEPY: "'Creepster', cursive",
  FUTURISTIC: "'Orbitron', sans-serif",
  SIGNATURE: "'Pacifico', cursive",
  BOLD_CONDENSED: "'Bebas Neue', sans-serif",
  ROUNDED: "'Righteous', cursive",
  CASUAL_SCRIPT: "'Caveat', cursive",
  RETRO_NEON: "'Monoton', cursive",
  URBAN: "'Bungee', cursive",
  ELEGANT_SERIF: "'Playfair Display', serif",
  PLAYFUL: "'Fredoka One', cursive",
  BOLD_SCRIPT: "'Lobster', cursive",
};

// Item pedido: "diminua o tamanho de algumas fontes que acabam
// ficando muito grandes" — fontes decorativas/display (bold, letras
// em caixa alta, traços largos) desenham visualmente MAIORES que uma
// fonte de texto comum no mesmo font-size nominal — é uma diferença
// normal de design entre fontes, não um bug de medida. As mais
// "pesadas" visualmente entre as 15 ganham uma escala reduzida,
// aplicada como font-size relativo (ver nameStyleProps abaixo);
// ausente do mapa = 1 (tamanho normal, sem ajuste).
const FONT_SIZE_SCALE = {
  PIXEL: 0.75,          // Press Start 2P — bitmap bem quadrado/largo
  CARTOON: 0.8,          // Bangers — caixa alta, traços grossos
  CREEPY: 0.8,           // Creepster — bem larga
  BOLD_CONDENSED: 0.85,  // Bebas Neue — caixa alta condensada, mas alta
  ROUNDED: 0.85,         // Righteous — bold arredondada
  RETRO_NEON: 0.85,      // Monoton — linhas finas mas MUITO alta
  URBAN: 0.85,           // Bungee — bold estilo urbano
};

// Returns the actual inline `style` object for a <h2>/<span> rendering
// someone's styled display name — combines their chosen font-family with
// whatever their chosen effect needs (a solid color, a glowing text-shadow,
// a gradient via background-clip, etc). `color` is the one field every
// effect needs one way or another, so it's always read from
// user.profileNameColor.
// Item pedido: "atualize as cores e as fontes do nome... vão aparecer
// nos chats, barra lateral que mostra os online, etc, em vez de
// aparecer só no perfil" — reverte a decisão anterior (documentada
// acima) de restringir isso só à página de perfil.
//
// Cuidado importante: TODO usuário sempre tem um valor nesses 4
// campos (profileNameFont/Effect/Color/Color2 têm @default() no
// schema.prisma, nunca ficam null) — não dá pra diferenciar "nunca
// mexeu nisso" de "escolheu ativamente os mesmos valores padrão" só
// olhando o banco. Sem essa checagem, TODO mundo que nunca abriu essa
// configuração passaria a ter o nome pintado de azul (#1877F2, a cor
// padrão) em chats/lista de membros — uma mudança visual em massa e
// não intencional. Só aplica o estilo se pelo menos UM dos 4 campos
// for diferente do valor padrão — ou seja, se a pessoa mexeu em algo
// de propósito.
// Item pedido: "poder editar cada cor... tipo todas as cores que
// aparecem no arco-íris... deixa mais bonito do seu jeito" — RAINBOW e
// GLITCH usavam cores FIXAS no código, sem nenhum jeito de
// personalizar. Esses são os valores PADRÃO de cada um (usados quando
// a pessoa nunca customizou nada — profileNameColors vazio/null) e a
// função que resolve as cores de verdade a usar.
export const DEFAULT_MULTI_COLORS = {
  RAINBOW: ['#ff5757', '#ffb443', '#ffe75e', '#61e786', '#4c9fff', '#b26cff'],
  GLITCH: ['#ff3b3b', '#3bd6ff'],
};

export function resolveMultiColors(user, effect) {
  const defaults = DEFAULT_MULTI_COLORS[effect];
  if (!defaults) return null; // esse efeito não tem cores múltiplas
  if (!user?.profileNameColors) return defaults;
  try {
    const parsed = JSON.parse(user.profileNameColors);
    if (Array.isArray(parsed) && parsed.length === defaults.length) return parsed;
  } catch { /* JSON inválido/antigo — cai pro padrão */ }
  return defaults;
}

// Efeitos de texto da Loja (itens TEXTFX — server/src/services/textEffects.js).
// User.profileNameEffect = "FX_<CHAVE>". Cada um tem o estilo parado (cores,
// brilho) e a classe da animação (styles/name-fx.css).
const clipText = { backgroundClip: 'text', WebkitBackgroundClip: 'text', color: 'transparent', WebkitTextFillColor: 'transparent' };
export const FX_STYLES = {
  FX_AURORA: { style: { ...clipText, backgroundImage: 'linear-gradient(90deg, #4dffb0, #3fc9ff, #9d6bff, #4dffb0, #3fc9ff, #9d6bff, #4dffb0)', filter: 'drop-shadow(0 0 4px rgba(80, 230, 200, .45))' }, anim: 'name-fx-flow' },
  FX_LAVA: { style: { ...clipText, backgroundImage: 'linear-gradient(0deg, #b3120a, #ff4a14, #ffb020, #ff4a14, #b3120a)', filter: 'drop-shadow(0 0 5px rgba(255, 90, 20, .6))' }, anim: 'name-fx-rise' },
  FX_GALAXIA: { style: { ...clipText, backgroundImage: 'linear-gradient(90deg, #5b2bff, #c24dff, #4fb3ff, #ffffff 52%, #5b2bff, #c24dff, #4fb3ff)' }, anim: 'name-fx-stars' },
  FX_HOLOGRAFICO: { style: { ...clipText, backgroundImage: 'linear-gradient(110deg, #ff9ad5, #9ff4ff, #fff59a, #c9a6ff, #ff9ad5, #9ff4ff, #fff59a)', filter: 'drop-shadow(0 1px 1px rgba(0,0,0,.35))' }, anim: 'name-fx-flow-fast' },
  FX_OURO: { style: { ...clipText, backgroundImage: 'linear-gradient(100deg, #b8860b 0%, #f5d576 30%, #fff8dc 45%, #ffffff 50%, #fff8dc 55%, #f5d576 70%, #b8860b 100%)', filter: 'drop-shadow(0 1px 1px rgba(0,0,0,.4))' }, anim: 'name-fx-shine' },
  FX_ELETRICO: { style: { color: '#bff4ff', textShadow: '0 0 4px #4fd8ff, 0 0 10px #1a8cff' }, anim: 'name-fx-zap' },
  FX_DOCE: { style: { ...clipText, backgroundImage: 'repeating-linear-gradient(45deg, #ff5fa8 0 7px, #ffffff 7px 14px)', filter: 'drop-shadow(0 1px 0 rgba(150, 20, 80, .6))' }, anim: 'name-fx-stripes' },
  FX_RUBI: { style: { ...clipText, backgroundImage: 'linear-gradient(115deg, #5c0013 0%, #b3002d 25%, #ff3355 42%, #ffd1da 50%, #ff3355 58%, #b3002d 75%, #5c0013 100%)', filter: 'drop-shadow(0 0 4px rgba(255, 30, 70, .7))' }, anim: 'name-fx-rubi' },
  FX_SAKURA: { style: { ...clipText, backgroundImage: 'linear-gradient(90deg, #ff8fb8, #ffd6e6, #ff6fa3, #ffd6e6, #ff8fb8)', filter: 'drop-shadow(0 1px 1px rgba(120, 20, 60, .45))' }, anim: 'name-fx-sakura' },
  FX_TACO: { style: { ...clipText, backgroundImage: 'radial-gradient(circle at 20% 70%, #4caf2a 0 2px, transparent 2.5px), radial-gradient(circle at 65% 30%, #e53b2c 0 2px, transparent 2.5px), radial-gradient(circle at 85% 75%, #4caf2a 0 1.6px, transparent 2px), linear-gradient(180deg, #ffd766, #f2a81f 60%, #c97a0c)', backgroundSize: '14px 14px, 18px 18px, 11px 11px, 100% 100%', filter: 'drop-shadow(0 1px 0 rgba(110, 60, 0, .7))' }, anim: 'name-fx-taco' },
  FX_SYNTHWAVE: { style: { color: '#ff4fd8', textShadow: '2px 2px 0 #21e6ff, 0 0 10px rgba(255, 60, 200, .55)' }, anim: 'name-fx-vibe' },
  // Coleção de Natal "Noite Feliz": cada pedaço do nome acende numa cor de pisca-pisca.
  FX_NATAL: { style: { ...clipText, backgroundImage: 'linear-gradient(90deg, #ff4b4b 0 25%, #ffd34d 25% 50%, #3ee07a 50% 75%, #5ab8ff 75% 100%)', backgroundSize: '2.4em 100%', filter: 'drop-shadow(0 0 3px rgba(255, 220, 120, .55))' }, anim: 'name-fx-natal' },
};
export const isTextFx = (effect) => typeof effect === 'string' && Object.prototype.hasOwnProperty.call(FX_STYLES, effect);

const DEFAULT_NAME_STYLE = { profileNameFont: 'NORMAL', profileNameEffect: 'SOLID', profileNameColor: '#1877F2', profileNameColor2: '#FFFFFF' };
export function hasCustomNameStyle(user) {
  if (!user) return false;
  return Object.entries(DEFAULT_NAME_STYLE).some(([key, def]) => user[key] && user[key] !== def);
}

// Item pedido: "adicione animações tipo em arco-íris... uma animação
// de cores trocando... afina várias" — style INLINE (o que
// nameStyleProps devolve) não pode conter @keyframes, então essa
// segunda função separada devolve só o NOME DA CLASSE CSS que carrega
// a animação (ver as @keyframes correspondentes em global.css) — cada
// lugar que já usa nameStyleProps(user) como style precisa TAMBÉM
// aplicar essa classe (className={nameStyleClassName(user)}) pra
// animação funcionar; sem ela, o efeito ainda funciona, só fica
// parado (a cor "final" do gradiente, sem ciclar).
// Item pedido: "nomes personalizados em chats só aparecem com cores
// base e fonte ajustada, efeitos mais complexos como neon e afins
// somente no Mini-Perfil ou Perfil Completo" — por padrão (sem passar
// nada) devolve só fonte+cor sólida, mesmo que a pessoa tenha
// escolhido um efeito chamativo (néon, arco-íris, glitch...). Só quem
// passar explicitamente { fullEffect: true } (mini perfil, perfil
// completo, o painel de perfil da DM, e o preview de configurações,
// onde faz sentido a pessoa VER o efeito que está escolhendo) recebe
// o efeito de verdade. Chat e lista de membros usam o padrão.
export function nameStyleClassName(user, { fullEffect = false } = {}) {
  if (!fullEffect) return '';
  const effect = user?.profileNameEffect;
  if (isTextFx(effect)) return FX_STYLES[effect].anim;
  if (effect === 'RAINBOW') return 'name-style-anim-rainbow';
  if (effect === 'NEON') return 'name-style-anim-neon';
  if (effect === 'GLITCH') return 'name-style-anim-glitch';
  if (effect === 'SHINE') return 'name-style-anim-shine';
  if (effect === 'FIRE') return 'name-style-anim-fire';
  return '';
}

export function nameStyleProps(user, { fullEffect = false } = {}) {
  // Fonte comprada na Loja vale no lugar da fonte grátis escolhida.
  const shopFont = shopFontFamily(user?.profileFont);
  const font = shopFont || FONT_FAMILY[user?.profileNameFont] || undefined;
  const color = user?.profileNameColor || '#F2894D';
  const color2 = user?.profileNameColor2 || '#FFFFFF';
  const effect = user?.profileNameEffect || 'SOLID';
  // BUG CORRIGIDO ("a fonte Cartoon está ficando meio cortada no
  // final"): problema clássico e conhecido de fontes customizadas —
  // overflow:hidden combinado com um line-height apertado corta as
  // "pernas" de letras como g/y/p/q/j (Bangers, a fonte Cartoon, tem
  // essas partes bem pronunciadas). Line-height só um pouco maior dá
  // espaço de sobra sem afetar o alinhamento vertical em nenhum lugar
  // que já funcionava bem antes.
  const scale = shopFont ? undefined : FONT_SIZE_SCALE[user?.profileNameFont];
  const base = { fontFamily: font, ...(font ? { lineHeight: 1.3 } : {}), ...(scale ? { fontSize: `${scale}em` } : {}) };

  // Item pedido (revisado): "volta com as cores no nomes no chat" — a
  // ideia original era limitar o chat só à cor sólida, mas isso também
  // cortava os estilos ESTÁTICOS (gradiente, contorno, sombra 3D,
  // metálico, dourado...) que não têm nada de "efeito chamativo" tipo
  // animação — só cor/desenho diferente, parado. Agora só a ANIMAÇÃO
  // em si (o brilho pulsando do néon, o gradiente correndo do
  // arco-íris, o tremor do glitch — ver nameStyleClassName logo
  // abaixo, que continua só liberando essas classes .name-style-anim-*
  // no mini/perfil completo) fica de fora do chat; a cor/gradiente/
  // sombra de cada efeito aparece igual em todo lugar, parada.
  if (isTextFx(effect)) return { ...base, ...FX_STYLES[effect].style };
  switch (effect) {
    case 'NEON':
      return { ...base, color, textShadow: `0 0 4px ${color}, 0 0 11px ${color}, 0 0 19px ${color}` };
    case 'GRADIENT':
      return {
        ...base, backgroundImage: `linear-gradient(90deg, ${color}, ${color2})`,
        backgroundClip: 'text', WebkitBackgroundClip: 'text', color: 'transparent', WebkitTextFillColor: 'transparent',
      };
    case 'POP':
      // color2 is the front fill, color is the outline/back layer sitting
      // behind it — both pickable, instead of a fixed white-on-color combo.
      return { ...base, color: color2, WebkitTextStroke: `2px ${color}`, textShadow: `3px 3px 0 ${color}` };
    case 'SKETCH':
      return { ...base, color, textShadow: `1px 1px 0 ${color}88, -1px -1px 0 ${color}44`, letterSpacing: '0.5px' };
    // Item pedido: "adicione mais... 10 estilos de nome"
    case 'SHADOW_3D':
      return { ...base, color, textShadow: `1px 1px 0 ${color2}, 2px 2px 0 ${color2}, 3px 3px 0 ${color2}, 4px 4px 6px rgba(0,0,0,.4)` };
    case 'OUTLINE':
      return { ...base, color: 'transparent', WebkitTextStroke: `1.5px ${color}` };
    case 'RAINBOW': {
      const cs = resolveMultiColors(user, 'RAINBOW');
      // BUG CORRIGIDO ("a primeira cor vem sem degradê na animação,
      // ficando uma linha sólida repetindo"): a animação move o
      // gradiente em loop (background-position 0% -> 100%) — sem
      // REPETIR a sequência de cores duas vezes seguidas, o "fim" do
      // gradiente (última cor) precisa saltar abruptamente de volta
      // pro "início" (primeira cor) toda vez que o loop reinicia, sem
      // nenhuma transição suave entre elas. Repetindo as mesmas cores
      // duas vezes no gradiente, a segunda metade fica idêntica à
      // primeira — no momento em que a animação reinicia, a posição
      // visual já é exatamente a mesma de onde começou, sem salto.
      return {
        ...base, backgroundImage: `linear-gradient(90deg, ${[...cs, ...cs].join(', ')})`,
        backgroundClip: 'text', WebkitBackgroundClip: 'text', color: 'transparent', WebkitTextFillColor: 'transparent',
      };
    }
    case 'GLITCH': {
      // O text-shadow animado vive na classe .name-style-anim-glitch
      // (ver global.css) — as cores agora vêm daqui via CSS custom
      // properties (--glitch-c1/--glitch-c2), que a animação lê com
      // var() dentro do @keyframes. style inline sempre venceria um
      // text-shadow fixo na classe, então a cor PRECISA chegar como
      // variável, não como propriedade direta.
      const [c1, c2] = resolveMultiColors(user, 'GLITCH');
      return { ...base, color, '--glitch-c1': c1, '--glitch-c2': c2 };
    }
    case 'ICE':
      return {
        ...base, backgroundImage: `linear-gradient(180deg, #ffffff, ${color})`,
        backgroundClip: 'text', WebkitBackgroundClip: 'text', color: 'transparent', WebkitTextFillColor: 'transparent',
        textShadow: `0 0 8px ${color}66`,
      };
    case 'FIRE':
      return {
        ...base, backgroundImage: `linear-gradient(0deg, ${color}, #ffd23f)`,
        backgroundClip: 'text', WebkitBackgroundClip: 'text', color: 'transparent', WebkitTextFillColor: 'transparent',
        textShadow: `0 0 10px ${color}88`,
      };
    case 'METALLIC':
      return {
        ...base, backgroundImage: `linear-gradient(180deg, #f5f5f5, ${color} 45%, #ffffff 55%, ${color2 || '#8a8a8a'})`,
        backgroundClip: 'text', WebkitBackgroundClip: 'text', color: 'transparent', WebkitTextFillColor: 'transparent',
      };
    // Item pedido: "adicione mais 1 efeito" — dourado, mesma técnica
    // do metálico acima (faixas claras/escuras simulando reflexo em
    // metal), só com tons quentes de ouro em vez de cinza/prata.
    case 'GOLD':
      return {
        ...base, backgroundImage: 'linear-gradient(180deg, #fff6d5, #d4af37 40%, #fff6d5 50%, #b8860b 60%, #f5d576)',
        backgroundClip: 'text', WebkitBackgroundClip: 'text', color: 'transparent', WebkitTextFillColor: 'transparent',
        textShadow: '0 1px 2px rgba(0,0,0,.3)',
      };
    case 'SHINE':
      // Mais discreto que NEON — um brilho bem sutil, sem o halo grande.
      return { ...base, color, textShadow: `0 0 6px ${color}55` };
    case 'EMBOSS':
      return { ...base, color, textShadow: `1px 1px 1px rgba(255,255,255,.5), -1px -1px 1px rgba(0,0,0,.6)` };
    case 'DOUBLE_STROKE':
      return { ...base, color, WebkitTextStroke: `3px ${color2}`, paintOrder: 'stroke fill' };
    case 'SOLID':
    default:
      return { ...base, color };
  }
}
