// Coleção "Noite Feliz" da Loja (dez/2026, pedido do dono): um estilo de
// perfil (Natal), uma fonte (Mountains of Christmas, Google Fonts, OFL) e um
// efeito de texto (Pisca-Pisca), cada um por 450 moedas ou 5 gemas.
// Na PRIMEIRA vez (quando a coleção ainda não existe) põe os três nela com o
// preço e ativos; depois disso nunca mais mexe — a staff edita à vontade.
const prisma = require('../config/prisma');
const { ensureBuiltinStyles } = require('./profileStyles');
const { ensureBuiltinTextEffects } = require('./textEffects');

const COLLECTION_NAME = 'Noite Feliz';
const PRICE_COINS = 450;
const PRICE_GEMS = 5;
const FONT_KEY = 'natal:mountains-of-christmas';

async function ensureNatalCollection({ db = prisma } = {}) {
  if (await db.shopCollection.findFirst({ where: { name: COLLECTION_NAME }, select: { id: true } })) return { created: false };
  // Os itens embutidos precisam existir antes (o boot cria em paralelo).
  await ensureBuiltinStyles().catch(() => {});
  await ensureBuiltinTextEffects().catch(() => {});

  const collection = await db.shopCollection.create({
    data: {
      name: COLLECTION_NAME,
      description: 'Coleção de Natal: perfil com pisca-pisca e neve, fonte natalina e o nome piscando como luzinhas de árvore.',
      accentColor: '#e53935', active: true, featured: true, showInShop: true,
    },
  });
  const price = { priceCoins: PRICE_COINS, priceGems: PRICE_GEMS, active: true, collectionId: collection.id, rarity: 'RARA' };

  if (!(await db.shopItem.findUnique({ where: { key: FONT_KEY } }))) {
    await db.shopItem.create({
      data: {
        kind: 'FONT', key: FONT_KEY, name: 'Mountains of Christmas',
        description: 'Letras de cartão de Natal, com cara de biscoito de gengibre. Por Tart Workshop (Google Fonts, licença OFL).',
        data: JSON.stringify({ family: 'Mountains of Christmas', source: 'google' }),
        sortOrder: 0, ...price,
      },
    }).catch((err) => { if (err?.code !== 'P2002') throw err; });
  } else {
    await db.shopItem.update({ where: { key: FONT_KEY }, data: price });
  }
  let order = 1;
  for (const key of ['style:natal', 'textfx:natal']) {
    // eslint-disable-next-line no-await-in-loop
    await db.shopItem.updateMany({ where: { key }, data: { ...price, sortOrder: order } });
    order += 1;
  }
  return { created: true, collectionId: collection.id };
}

module.exports = { ensureNatalCollection, COLLECTION_NAME, PRICE_COINS, PRICE_GEMS };
