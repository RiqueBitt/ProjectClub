// Cartão da carteira (Economia): estilo e cartões mostrados no chat.
//
// Estilos: DEFAULT (Clássico, azul, todo mundo tem) e os cartões da Loja
// (itens ShopItem kind "CARD", key "card:<ESTILO>"). Pedido do dono (nov/2026):
// os cartões custam moedas/gemas, têm raridade e a staff pode dar pra alguém
// — tudo pelo painel da staff, como os outros itens da Loja.
//   EMERALD, SAKURA, CARBON, OCEAN, SYNTHWAVE, MAGMA: vendidos na Loja (preço e raridade pelo painel).
//   GOLD: exclusivo de Assinante; RAINBOW: exclusivo de Super Assinante
//   (exclusiveTier no item — não são vendidos, mas a staff pode dar).
// Pode usar um estilo quem: tem o item (comprou, ganhou da staff ou de presente)
// ou é da categoria do exclusivo. Quem já usava Esmeralda/Sakura/Carbono
// quando eles eram de graça ganhou o item (ensureCardItems).
//
// "Mostrar cartão" no chat grava uma FOTO do cartão naquele instante
// (WalletCardShare): o link na mensagem aponta pra essa foto, então
// ninguém consegue inventar saldo nem ver o cartão de quem não mostrou.
//
// O GET /api/economy, o PUT /card-style e o POST /card/share também estão
// em Rust (rust/pc-server/src/routes/economy.rs): mudou a regra aqui, muda lá.
const { normalizeTier } = require('./supporters');

const KIND = 'CARD';
const STYLES = ['DEFAULT', 'EMERALD', 'SAKURA', 'CARBON', 'OCEAN', 'SYNTHWAVE', 'MAGMA', 'GOLD', 'RAINBOW'];
// O que a categoria libera sem ter o item.
const TIER_STYLES = { NONE: ['DEFAULT'], SUBSCRIBER: ['DEFAULT', 'GOLD'], SUPER: ['DEFAULT', 'GOLD', 'RAINBOW'] };
const TIER_DEFAULT = { NONE: 'DEFAULT', SUBSCRIBER: 'GOLD', SUPER: 'RAINBOW' };
const SHARE_COOLDOWN_MS = 10 * 1000;

// Itens criados no boot (só se ainda não existem; depois quem manda é a staff).
const CARD_ITEMS = [
  { style: 'EMERALD', name: 'Cartão Esmeralda', description: 'Verde profundo lapidado, com veios de pedra preciosa e detalhes em ouro.', rarity: 'RARA', priceCoins: 1500, priceGems: 15, sortOrder: 1 },
  { style: 'SAKURA', name: 'Cartão Sakura', description: 'Rosa de cerejeira com flores em relevo e brilho perolado.', rarity: 'RARA', priceCoins: 1500, priceGems: 15, sortOrder: 2 },
  { style: 'CARBON', name: 'Cartão Carbono', description: 'Fibra de carbono trançada com filete vermelho de pista.', rarity: 'EPICA', priceCoins: 3000, priceGems: 30, sortOrder: 3 },
  // Mais 3 (pedido do dono, nov/2026: "mais 3 cartões de outras cores e estilo").
  { style: 'OCEAN', name: 'Cartão Oceano', description: 'Fundo do mar turquesa, com ondas, bolhas e a foto numa escotilha.', rarity: 'RARA', priceCoins: 2000, priceGems: 20, sortOrder: 4 },
  { style: 'SYNTHWAVE', name: 'Cartão Neon 80', description: 'Pôr do sol de fliperama: sol listrado, grade neon e letreiro brilhando.', rarity: 'EPICA', priceCoins: 3500, priceGems: 35, sortOrder: 5 },
  { style: 'MAGMA', name: 'Cartão Magma', description: 'Rocha vulcânica rachada com lava acesa por baixo.', rarity: 'MITICA', priceCoins: 5000, priceGems: 50, sortOrder: 6 },
  { style: 'GOLD', name: 'Cartão Preto e Dourado', description: 'Metal escovado e folha de ouro. Exclusivo de Assinante.', rarity: 'LENDARIA', exclusiveTier: 'SUBSCRIBER', sortOrder: 7 },
  { style: 'RAINBOW', name: 'Cartão Preto e Arco-íris', description: 'Vidro escuro com película holográfica. Exclusivo de Super Assinante.', rarity: 'ULTRA', exclusiveTier: 'SUPER', sortOrder: 8 },
];
const keyOf = (style) => `card:${style}`;
// Estilo do item (data.style ou a key).
function styleOfItem(item) {
  let d = item?.data;
  if (typeof d === 'string') { try { d = JSON.parse(d); } catch { d = null; } }
  const s = String(d?.style || String(item?.key || '').replace(/^card:/, '')).toUpperCase();
  return STYLES.includes(s) ? s : null;
}

function effectiveTier(user, now = new Date()) {
  if (user?.supporterUntil && new Date(user.supporterUntil) <= now) return 'NONE';
  return normalizeTier(user?.supporterTier);
}

// Estilos dos cartões que a pessoa tem (item que não venceu).
async function ownedCardStyles(db, userId, now = new Date()) {
  if (!userId) return [];
  const rows = await db.userShopItem.findMany({
    where: { userId, item: { kind: KIND }, OR: [{ expiresAt: null }, { expiresAt: { gt: now } }] },
    select: { item: { select: { key: true, data: true } } },
  });
  return rows.map((r) => styleOfItem(r.item)).filter(Boolean);
}

// Na ordem de STYLES, sem repetir.
function allowedStyles(tier, owned = []) {
  const set = new Set([...(TIER_STYLES[normalizeTier(tier)] || TIER_STYLES.NONE), ...owned]);
  return STYLES.filter((s) => set.has(s));
}
function styleFor(user, now = new Date(), owned = []) {
  const tier = effectiveTier(user, now);
  const pref = user?.walletCardStyle;
  return pref && allowedStyles(tier, owned).includes(pref) ? pref : TIER_DEFAULT[tier];
}
async function cardState(db, user, userId, now = new Date()) {
  const owned = await ownedCardStyles(db, userId, now);
  return { style: styleFor(user, now, owned), styles: allowedStyles(effectiveTier(user, now), owned) };
}

function httpError(status, message) { const e = new Error(message); e.status = status; return e; }

async function setStyle(db, userId, style) {
  const want = String(style || '').toUpperCase();
  if (!STYLES.includes(want)) throw httpError(400, 'Estilo de cartão inválido.');
  const user = await db.user.findUnique({ where: { id: userId }, select: { supporterTier: true, supporterUntil: true } });
  const tier = effectiveTier(user);
  const styles = allowedStyles(tier, await ownedCardStyles(db, userId));
  if (!styles.includes(want)) {
    const msg = want === 'RAINBOW' ? 'O cartão arco-íris é do Super Assinante.'
      : want === 'GOLD' ? 'O cartão dourado é de Assinante.'
        : 'Você ainda não tem esse cartão. Ele está na Loja.';
    throw httpError(403, msg);
  }
  await db.user.update({ where: { id: userId }, data: { walletCardStyle: want } });
  return { style: want, styles };
}

async function share(db, userId, now = new Date()) {
  const last = await db.walletCardShare.findFirst({ where: { userId }, orderBy: { createdAt: 'desc' }, select: { createdAt: true } });
  if (last && now - new Date(last.createdAt) < SHARE_COOLDOWN_MS) throw httpError(429, 'Espere uns segundos pra mostrar o cartão de novo.');
  const user = await db.user.findUnique({
    where: { id: userId },
    select: { coins: true, gems: true, accountLevel: true, supporterTier: true, supporterUntil: true, walletCardStyle: true },
  });
  if (!user) throw httpError(404, 'Conta não encontrada.');
  const owned = await ownedCardStyles(db, userId, now);
  const row = await db.walletCardShare.create({
    data: { userId, coins: user.coins, gems: user.gems, level: user.accountLevel || 1, style: styleFor(user, now, owned) },
  });
  return { id: row.id };
}

async function getShared(db, id) {
  const row = await db.walletCardShare.findUnique({ where: { id: String(id || '') } });
  if (!row) throw httpError(404, 'Cartão não encontrado.');
  const user = await db.user.findUnique({
    where: { id: row.userId },
    select: { id: true, displayName: true, username: true, avatarUrl: true, avatarDecoration: true, profileColor: true, createdAt: true },
  });
  return { card: { id: row.id, coins: row.coins, gems: row.gems, level: row.level, style: row.style, createdAt: row.createdAt }, user };
}

// Boot: cria os cartões da Loja que faltam. Quem já usava um cartão que era
// de graça (Esmeralda, Sakura, Carbono) ganha o item, pra não perder o que tinha.
async function ensureCardItems(db = require('../config/prisma')) {
  let created = 0;
  let granted = 0;
  for (const c of CARD_ITEMS) {
    const key = keyOf(c.style);
    // eslint-disable-next-line no-await-in-loop
    if (await db.shopItem.findUnique({ where: { key } })) continue;
    let item;
    try {
      // eslint-disable-next-line no-await-in-loop
      item = await db.shopItem.create({
        data: {
          kind: KIND, key, name: c.name, description: c.description, data: JSON.stringify({ style: c.style }),
          rarity: c.rarity, priceCoins: c.priceCoins ?? null, priceGems: c.priceGems ?? null,
          exclusiveTier: c.exclusiveTier || null, active: true, sortOrder: c.sortOrder,
        },
      });
    } catch (err) {
      if (err?.code === 'P2002') continue; // outra instância criou junto
      throw err;
    }
    created += 1;
    if (c.exclusiveTier) continue;
    // eslint-disable-next-line no-await-in-loop
    const users = await db.user.findMany({ where: { walletCardStyle: c.style }, select: { id: true } });
    for (const u of users) {
      try {
        // eslint-disable-next-line no-await-in-loop
        await db.userShopItem.create({ data: { userId: u.id, itemId: item.id } });
        granted += 1;
      } catch (err) { if (err?.code !== 'P2002') throw err; }
    }
  }
  return { created, granted };
}

module.exports = {
  KIND, STYLES, TIER_STYLES, TIER_DEFAULT, CARD_ITEMS, keyOf, styleOfItem,
  effectiveTier, ownedCardStyles, allowedStyles, styleFor, cardState, setStyle, share, getShared, ensureCardItems,
};
