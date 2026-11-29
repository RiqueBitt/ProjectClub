import { useNavigate } from 'react-router-dom';
import { useStore } from '../store/useStore';
import { useAuth } from '../context/AuthContext.jsx';
import { useContextMenu } from '../context/ContextMenuContext.jsx';
import PresenceDot from './PresenceDot.jsx';
import { getMyCommunityPermissions, hasPermission } from '../utils/permissions';
import { roleTextStyle, highestColoredRole } from '../utils/roleColor';
import { nameStyleProps, hasCustomNameStyle, nameStyleClassName } from '../utils/nameStyle';
import TagBadge from './TagBadge.jsx';
import ClanTagBadge from './ClanTagBadge.jsx';
import { idCardFramingVars } from './ProfileBanner.jsx';
import ActivityIcon from './ActivityIcon.jsx';
import UserAvatar from './UserAvatar.jsx';
import { createConversation, banMember, timeoutMember, warnMember } from '../api/endpoints';
import personIcon from '../assets/icons/person.png';
import chatIcon from '../assets/icons/chat.png';
import errorIcon from '../assets/icons/error.png';
import ListSkeleton from './ListSkeleton.jsx';
import { conversationPath } from '../utils/prettyLinks';
import RoleIcon from './RoleIcon.jsx';
import AgoraPanel from './AgoraPanel.jsx';

function highestRole(member, roles) {
  const mine = (roles || []).filter((r) => !r.isDefault && member.roleIds?.includes(r.id));
  if (mine.length === 0) return null;
  return mine.reduce((best, r) => (r.position > best.position ? r : best), mine[0]);
}

export default function MembersList({ onToggle }) {
  const members = useStore((s) => s.members);
  const communityLoaded = useStore((s) => s.communityLoaded);
  const roles = useStore((s) => s.roles);
  const presence = useStore((s) => s.presence);
  // Item pedido: "desativar os cargos" — quando desativado, ninguém
  // fica agrupado por cargo (todo mundo cai direto em ONLINE/OFFLINE)
  // nem tem o nome colorido pela cor do cargo.
  const cargosEnabled = !useStore((s) => s.disabledSystems).includes('cargos');
  // Normal 2.0: títulos dos grupos como o cargo foi escrito, sem caixa alta.
  const n2 = useStore((s) => s.layoutStyle) === 'normal2';
  const label = (text) => (n2 ? text : text.toUpperCase());
  // Instância aberta (numa privada a lista já vem só com quem tem acesso).
  const community = useStore((s) => s.community);
  const instance = (community?.instances || []).find((i) => i.id === community?.instance);
  // No celular a lista é uma gaveta: fecha a gaveta. No PC, esconde o painel
  // (a setinha na borda direita reabre).
  const close = () => {
    if (window.matchMedia?.('(max-width: 768px)').matches) useStore.getState().closeMobileMembers?.();
    else onToggle?.();
  };

  const withStatus = members.map((m) => ({
    ...m,
    liveStatus: presence[m.user.id]?.status || m.user.status,
    role: cargosEnabled ? highestRole(m, roles) : null,
  }));
  const online = withStatus.filter((m) => m.liveStatus && m.liveStatus !== 'OFFLINE' && m.liveStatus !== 'INVISIBLE');
  const offline = withStatus.filter((m) => !online.includes(m));

  const hoisted = cargosEnabled ? (roles || []).filter((r) => r.hoist && !r.isDefault).sort((a, b) => b.position - a.position) : [];
  const groups = [];
  const used = new Set();
  for (const role of hoisted) {
    const inRole = online.filter((m) => m.role?.id === role.id);
    inRole.forEach((m) => used.add(m.user.id));
    if (inRole.length > 0) groups.push({ label: `${label(role.name)} — ${inRole.length}`, name: label(role.name), role, members: inRole });
  }
  const restOnline = online.filter((m) => !used.has(m.user.id));

  // Visual novo: "Agora" (calls, quem está jogando, eventos) em cima da lista.
  const club = useStore((s) => s.layoutPrefs.visual) === 'novo';

  return (
    <aside className={`members-list${club ? ' has-agora' : ''}`} aria-label="Membros">
      {club && <AgoraPanel />}
      <div className="members-list-head">
        <span className="members-list-title">
          Membros{communityLoaded ? ` — ${members.length}` : ''}
          {instance && !instance.isPublic && <small className="members-list-instance">{instance.icon ? `${instance.icon} ` : ''}{instance.name}</small>}
        </span>
        <button
          type="button" className="icon-btn members-list-close" onClick={close}
          aria-label="Fechar lista de membros" data-tip="Fechar lista de membros"
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" /></svg>
        </button>
      </div>
      {!communityLoaded && members.length === 0 && <ListSkeleton variant="members" rows={9} label="Carregando membros…" />}
      {groups.map((g) => (
        <MemberGroup key={g.role.id} label={g.label} name={g.name} role={g.role} members={g.members} roles={roles} cargosEnabled={cargosEnabled} />
      ))}
      <MemberGroup label={`${n2 ? 'Disponível' : 'ONLINE'} — ${restOnline.length}`} members={restOnline} roles={roles} cargosEnabled={cargosEnabled} />
      <MemberGroup label={`${n2 ? 'Offline' : 'OFFLINE'} — ${offline.length}`} members={offline} roles={roles} dim cargosEnabled={cargosEnabled} />
    </aside>
  );
}

function MemberGroup({ label, name, role, members, roles, dim, cargosEnabled }) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { openMenu } = useContextMenu();
  if (members.length === 0) return null;

  const myPerms = getMyCommunityPermissions(roles, members, user.id, user.platformRole);
  const isAdmin = user.platformRole === 'ADMIN';
  const canBan = isAdmin || hasPermission(myPerms, 'BAN_MEMBERS');
  const canModerate = isAdmin || hasPermission(myPerms, 'MODERATE_MEMBERS');
  const canManageRoles = isAdmin || hasPermission(myPerms, 'MANAGE_ROLES');

  const openDM = async (userId) => {
    const { conversation } = await createConversation([userId]);
    navigate(conversationPath(conversation));
  };

  const openAddRole = (userId) => useStore.getState().openProfileAddRole(userId);

  const onContextMenu = (e, m) => {
    const isTarget = m.user.id !== user.id;
    const isProtected = m.user.platformRole === 'ADMIN';
    const items = [
      { label: 'Ver perfil', icon: <img className="ui-icon-sm" src={personIcon} alt="" />, onClick: () => useStore.getState().openProfile(m.user.id) },
      { label: 'Copiar ID', icon: '🆔', onClick: () => navigator.clipboard?.writeText(m.user.publicId || m.user.id) },
      { label: 'Enviar mensagem', icon: <img className="ui-icon-sm" src={chatIcon} alt="" />, onClick: () => openDM(m.user.id), disabled: !isTarget },
    ];
    if (canManageRoles) {
      items.push({ label: 'Adicionar cargo', icon: '🏷️', onClick: () => openAddRole(m.user.id) });
    }
    if (isTarget && !isProtected && (canModerate || canBan)) {
      items.push({ divider: true });
      if (canModerate) {
        items.push({
          label: 'Aplicar silêncio temporário', icon: '🔇',
          onClick: () => { const mins = prompt('Duração (minutos):', '10'); if (mins) timeoutMember(m.user.id, { minutes: parseInt(mins, 10) }); },
        });
        items.push({
          label: 'Advertir', icon: <img className="ui-icon-sm" src={errorIcon} alt="" />,
          onClick: () => { const reason = prompt('Motivo da advertência:'); if (reason) warnMember(m.user.id, reason); },
        });
      }
      if (canBan) {
        items.push({
          label: 'Banir', icon: '🔨', danger: true,
          onClick: () => {
            if (!confirm(`Banir ${m.user.displayName}?`)) return;
            const reason = prompt('Motivo (opcional):') || undefined;
            banMember(m.user.id, { reason });
          },
        });
      }
    }
    openMenu(e, items);
  };

  return (
    <div className="member-group">
      {/* Grupo de um cargo: o ícone do cargo vem antes do nome ("{ícone}
          Fundador — 1") e, se o cargo pedir (coloredHeader), o nome sai na
          cor ou no degradê dele. */}
      {role ? (
        <div className="member-group-label has-role">
          <RoleIcon icon={role.icon} />
          <span className="member-group-role" style={role.coloredHeader ? roleTextStyle(role.color) : undefined}>{name}</span>
          {label.slice(name.length)}
        </div>
      ) : <div className="member-group-label">{label}</div>}
      {members.map((m) => (
        <div
          key={m.user.id}
          className={`member-row ${dim ? 'dim' : ''} ${m.user.idCardUrl ? 'has-id-card' : ''}${m.user.supporterTier === 'SUPER' ? ' is-supporter tier-super' : m.user.supporterTier === 'SUBSCRIBER' ? ' is-supporter tier-sub' : ''}`}
          style={m.user.idCardUrl ? { backgroundImage: `linear-gradient(90deg, var(--bg-secondary) 15%, transparent), url(${m.user.idCardUrl})`, '--id-card': `url(${JSON.stringify(m.user.idCardUrl)})`, ...idCardFramingVars(m.user.idCardFraming) } : undefined}
          onContextMenu={(e) => onContextMenu(e, m)}
          data-profile-id={m.user.id}
          onClick={(e) => useStore.getState().openMiniProfile(m.user.id, e.currentTarget.getBoundingClientRect(), 'left')}
        >
          <div className="avatar-wrap small">
            <UserAvatar user={m.user} size={32} />
            <PresenceDot status={m.liveStatus || 'OFFLINE'} userId={m.user.id} />
          </div>
          <div className="member-row-text">
            <span className="member-row-nameline">
            <span className={`truncate member-row-name ${hasCustomNameStyle(m.user) ? nameStyleClassName(m.user) : ''}`} style={hasCustomNameStyle(m.user) ? nameStyleProps(m.user) : roleTextStyle(cargosEnabled ? highestColoredRole(m, roles)?.color : null)}>
              {/* BUG CORRIGIDO ("ícone de cargo do lado do nome"): se o
                  ícone do cargo for uma IMAGEM enviada (caminho tipo
                  "/uploads/xyz.png"), colocar ela direto dentro do texto
                  mostrava o CAMINHO como texto literal em vez de exibir
                  a imagem — só emoji funcionava. Agora renderiza os
                  dois formatos certinho, igual já faz no editor de
                  cargos. */}
              <RoleIcon icon={m.role?.icon} />
              {m.user.displayName}
            </span>
            {/* Destaque de Assinante / Super Assinante na lista de membros. */}
            {(m.user.supporterTier === 'SUBSCRIBER' || m.user.supporterTier === 'SUPER') && (
              <span className="member-supporter-crown" title={m.user.supporterTier === 'SUPER' ? 'Super Assinante' : 'Assinante'} aria-label={m.user.supporterTier === 'SUPER' ? 'Super Assinante' : 'Assinante'}>
                <svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M3 7l4.5 4L12 4l4.5 7L21 7l-2 12H5L3 7z" /></svg>
              </span>
            )}
            </span>
            <span className="member-row-status truncate">
              <ActivityIcon userId={m.user.id} customStatusEmoji={m.user.customStatusEmoji} customStatus={m.user.customStatus} />
            </span>
          </div>
          <TagBadge user={m.user} />
          <ClanTagBadge user={m.user} />
        </div>
      ))}
    </div>
  );
}
