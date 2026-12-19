// Marca do Project Club (logo da Central, ícone do site, ícone do Android)
// que o fundador troca clicando na logo em cima do carrossel da Central.
// Fica em PlatformSettings (brand*Url); nulo = o padrão do repositório.
const prisma = require('../config/prisma');

const KINDS = {
  logo: { column: 'brandLogoUrl', field: 'banner' }, // até 2400 px de largura
  icon: { column: 'brandIconUrl', field: 'icon' }, // 512 px
  android: { column: 'brandAndroidIconUrl', field: 'icon' },
};

function shape(settings) {
  return {
    logoUrl: settings?.brandLogoUrl || null,
    iconUrl: settings?.brandIconUrl || null,
    androidIconUrl: settings?.brandAndroidIconUrl || null,
    updatedAt: settings?.brandUpdatedAt || null,
  };
}

async function getBranding() {
  const settings = await prisma.platformSettings.findUnique({
    where: { id: 'singleton' },
    select: { brandLogoUrl: true, brandIconUrl: true, brandAndroidIconUrl: true, brandUpdatedAt: true },
  });
  return shape(settings);
}

const plain = (name) => String(name || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

// Fundador = quem tem o cargo "Fundador" (qualquer cargo com "fundador" no
// nome, sem ligar pra acento, emoji ou maiúscula). Se a comunidade ainda não
// tem esse cargo, vale o administrador da plataforma (pra ninguém ficar sem).
async function isFounder(userId) {
  if (!userId) return false;
  const roles = await prisma.role.findMany({ select: { id: true, name: true } });
  const founderRoles = roles.filter((r) => plain(r.name).includes('fundador')).map((r) => r.id);
  if (founderRoles.length) {
    const has = await prisma.userRole.findFirst({ where: { userId, roleId: { in: founderRoles } }, select: { id: true } });
    return !!has;
  }
  const user = await prisma.user.findUnique({ where: { id: userId }, select: { platformRole: true } });
  return user?.platformRole === 'ADMIN';
}

async function setBranding(kind, url) {
  const k = KINDS[kind];
  if (!k) throw Object.assign(new Error('Tipo desconhecido.'), { status: 400 });
  const data = { [k.column]: url, brandUpdatedAt: new Date() };
  const settings = await prisma.platformSettings.upsert({
    where: { id: 'singleton' }, update: data, create: { id: 'singleton', ...data },
  });
  return shape(settings);
}

module.exports = { KINDS, getBranding, isFounder, setBranding, plain };
