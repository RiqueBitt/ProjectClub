import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Ico } from './PagesKit.jsx';
import UserAvatar from './UserAvatar.jsx';
import { useStore } from '../store/useStore';
import { getMissionSeason, listPersonalStickers } from '../api/endpoints';
import { PLANS, TIER_NAME } from '../utils/subscriptionPlans';
import '../styles/vip-hub.css';

// Área VIP (quem assina): painel com o cartão de sócio, os números do plano
// e um atalho pra cada vantagem. Quem não assina vê a página de planos
// (pages/AssinaturaPage.jsx). As vantagens do Super aparecem trancadas pro
// Assinante, com o convite pra subir de plano.
const STICKER_LIMIT = { SUBSCRIBER: 5, SUPER: 15 };

function fmtDate(iso) {
  if (!iso) return null;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  return d.toLocaleDateString('pt-BR', { month: 'short', year: 'numeric' }).replace('.', '');
}

export default function VipHub({ user, tier, supporter }) {
  const navigate = useNavigate();
  const openProfileEditor = useStore((s) => s.openProfileEditor);
  const [season, setSeason] = useState(null);
  const [stickers, setStickers] = useState(null);
  const isSuper = tier === 'SUPER';
  const plan = PLANS.find((p) => p.id === tier) || PLANS[0];
  const superPlan = PLANS.find((p) => p.id === 'SUPER');

  useEffect(() => {
    let alive = true;
    getMissionSeason().then((d) => { if (alive) setSeason(d); }).catch(() => {});
    listPersonalStickers().then((d) => { if (alive) setStickers(d); }).catch(() => {});
    return () => { alive = false; };
  }, []);

  const discount = supporter?.discount ?? (isSuper ? 20 : 10);
  const xpBonus = supporter?.xpBonus ?? (isSuper ? 15 : 5);
  const stickerLimit = stickers?.limit || STICKER_LIMIT[tier] || 5;
  const stickerCount = stickers?.stickers?.length ?? 0;
  const since = fmtDate(user?.createdAt);

  const stats = [
    { label: 'Desconto na Loja', value: `${discount}%`, hint: 'em todos os itens' },
    { label: 'Bônus de XP', value: `+${xpBonus}%`, hint: 'em tudo que dá XP' },
    { label: 'Passe do clube', value: season ? `Nv ${season.level}` : '—', hint: season ? `de ${season.maxLevel} · ${season.name || 'temporada'}` : 'temporada do mês' },
    { label: 'Figurinhas', value: `${stickerCount}/${stickerLimit}`, hint: 'suas, no chat' },
  ];

  const perks = [
    { icon: 'store', title: 'Loja exclusiva', text: 'Itens que não são vendidos pra mais ninguém.', cta: 'Abrir', go: () => navigate('/loja?secao=exclusive') },
    { icon: 'trophy', title: 'Passe do clube', text: season ? `Você está no nível ${season.level}. Resgate as recompensas do lado VIP.` : 'Recompensas a cada nível da temporada.', cta: 'Ver passe', go: () => navigate('/economia?aba=temporada') },
    { icon: 'palette', title: 'Visual do perfil', text: 'Armário com 6 visuais, quadradinho da call, pingente e placa.', cta: 'Personalizar', go: () => openProfileEditor?.('PROFILE') },
    { icon: 'sticker', title: 'Figurinhas personalizadas', text: `Envie as suas no seletor de figurinhas do chat (${stickerCount} de ${stickerLimit}).`, cta: 'Ir pro chat', go: () => navigate('/dms') },
    { icon: 'crown', title: 'Insígnia e decoração', text: `As de ${TIER_NAME[tier]} já são suas. Escolha na Loja.`, cta: 'Escolher', go: () => navigate('/loja?secao=exclusive') },
    { icon: 'users', title: 'Destaque na lista', text: 'Seu nome aparece em destaque na lista de membros.', status: 'Ativo' },
    { icon: 'house', title: 'Servidor particular', text: 'Um espaço só seu e dos seus amigos dentro do clube.', superOnly: true, status: 'Em breve' },
    { icon: 'cards', title: 'BLACKOUT +', text: 'Vantagens extras no RPG do clube.', superOnly: true, status: 'Em breve' },
  ];

  return (
    <div className={`vip t-${tier.toLowerCase()}`}>
      <header className="vip-top">
        <div className="vip-hello">
          <span className="vip-kicker"><Ico name="crown" size={13} strokeWidth={2.4} /> Área VIP · {TIER_NAME[tier]}</span>
          <h1>Olá, <span>{user?.displayName || 'sócio'}</span>.</h1>
          <p>Suas vantagens estão ativas. Obrigado por manter o Project Club de pé.</p>
          <div className="vip-actions">
            <a className="vip-btn vip-btn-gold" href={plan.url} target="_blank" rel="noopener noreferrer">
              <Ico name="up" size={16} strokeWidth={2.2} /> Renovar {plan.name}
            </a>
            <button type="button" className="vip-btn vip-btn-line" onClick={() => navigate('/loja?secao=exclusive')}>
              <Ico name="store" size={16} strokeWidth={2} /> Loja exclusiva
            </button>
          </div>
        </div>

        <div className="vip-card" aria-label={`Cartão de sócio ${TIER_NAME[tier]}`}>
          <div className="vip-card-shine" aria-hidden="true" />
          <div className="vip-card-head">
            <img src="/apps/projectclub/icon.png" alt="" width="26" height="26" />
            <span>Project Club</span>
            <em>{isSuper ? 'SUPER' : 'VIP'}</em>
          </div>
          <div className="vip-card-who">
            <UserAvatar user={user} size={54} />
            <div>
              <strong>{user?.displayName || 'Você'}</strong>
              <small>@{user?.username || 'membro'}</small>
            </div>
          </div>
          <div className="vip-card-foot">
            <div><small>Plano</small><b>{TIER_NAME[tier]}</b></div>
            <div><small>Sócio desde</small><b>{since || '—'}</b></div>
            <div><small>Mensal</small><b>R$ {plan.price}</b></div>
          </div>
        </div>
      </header>

      <section className="vip-stats" aria-label="Seu plano em números">
        {stats.map((s) => (
          <div key={s.label} className="vip-stat">
            <small>{s.label}</small>
            <b>{s.value}</b>
            <span>{s.hint}</span>
          </div>
        ))}
      </section>

      <section className="vip-section" aria-labelledby="vip-perks-title">
        <div className="vip-section-head">
          <h2 id="vip-perks-title">Suas vantagens</h2>
          <span>{perks.filter((p) => !p.superOnly || isSuper).length} liberadas</span>
        </div>
        <div className="vip-perks">
          {perks.map((p) => {
            const locked = p.superOnly && !isSuper;
            const clickable = !locked && p.go;
            const Tag = clickable ? 'button' : 'div';
            return (
              <Tag
                key={p.title}
                type={clickable ? 'button' : undefined}
                className={`vip-perk${locked ? ' is-locked' : ''}${clickable ? ' is-link' : ''}`}
                onClick={clickable ? p.go : undefined}
              >
                <span className="vip-perk-ico"><Ico name={locked ? 'lock' : p.icon} size={20} strokeWidth={2} /></span>
                <span className="vip-perk-body">
                  <strong>{p.title}</strong>
                  <span>{p.text}</span>
                </span>
                <span className="vip-perk-end">
                  {locked ? <em className="vip-tag-super">Super</em>
                    : p.status ? <em className={p.status === 'Ativo' ? 'vip-tag-on' : 'vip-tag-soon'}>{p.status}</em>
                      : <span className="vip-perk-cta">{p.cta} <Ico name="right" size={14} strokeWidth={2.4} /></span>}
                </span>
              </Tag>
            );
          })}
        </div>
      </section>

      {!isSuper && superPlan && (
        <section className="vip-upgrade" aria-label="Subir pra Super Assinante">
          <div>
            <span className="vip-kicker"><Ico name="sparkles" size={13} strokeWidth={2.2} /> Próximo nível</span>
            <h2>Vire <span>Super Assinante</span></h2>
            <p>O dobro de desconto (20%), três vezes mais XP (+15%), 15 figurinhas, servidor particular e BLACKOUT +.</p>
          </div>
          <a className="vip-btn vip-btn-gold" href={superPlan.url} target="_blank" rel="noopener noreferrer">
            Subir por R$ {superPlan.price}/mês
          </a>
        </section>
      )}
    </div>
  );
}
