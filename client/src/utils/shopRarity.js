// Raridades da Loja (molduras, efeitos, fontes, estilos, cartões...).
// Nomes e cores no jeito pedido pelo dono (nov/2026): letreiro grosso em
// degradê (fonte Lilita One) — ver components/shop/RarityTag.jsx.
// A ordem é da mais comum pra mais rara; ULTRA = Ultra Lendário.
// O servidor aceita as mesmas chaves (SHOP_RARITIES no shopController.js).
export const RARITY_ORDER = ['COMUM', 'INCOMUM', 'RARA', 'EPICA', 'MITICA', 'LENDARIA', 'ULTRA'];
export const RARITY_LABEL = {
  COMUM: 'Comum',
  INCOMUM: 'Incomum',
  RARA: 'Raro',
  EPICA: 'Épico',
  MITICA: 'Mítico',
  LENDARIA: 'Lendário',
  ULTRA: 'Ultra Lendário',
};
export const isRarity = (r) => Object.prototype.hasOwnProperty.call(RARITY_LABEL, r);
