import { useEffect, useMemo, useRef, useState } from 'react';
import { useAuth } from '../../context/AuthContext.jsx';
import UserAvatar from '../UserAvatar.jsx';
import { Ico } from '../PagesKit.jsx';
import { MockProfile, decoValue } from './ShopPreviews.jsx';
import ShopItemFlagsFields, { FLAGS_EMPTY, flagsFrom } from './ShopItemFlagsFields.jsx';
import UserPicker from './UserPicker.jsx';
import RarityTag from './RarityTag.jsx';
import WalletCard from '../WalletCard.jsx';
import { RARITY_LABEL, RARITY_ORDER } from '../../utils/shopRarity';
import {
  adminListShopItems, adminSaveShopItem, adminDeleteShopItem,
  adminShopCatalog, adminGrantItem, adminRevokeItem,
  adminListCodes, adminCreateCode, adminRemoveCode,
  adminListBanners, adminSaveBanner, adminDeleteBanner,
} from '../../api/decorations';
import { nameStyleProps } from '../../utils/nameStyle';
import { proxyImage } from '../../utils/imageProxy';
import { PROFILE_STYLES } from '../../utils/profileStyle';
import useObjectUrl from '../../utils/useObjectUrl';

// Painel da staff → Loja: Fontes do nome, Estilos de perfil, Cartões da carteira e "Dar item".

const errMsg = (e) => e?.response?.data?.error || 'Não deu certo, tente de novo.';
const priceText = (i) => [i.priceCoins != null && `${i.priceCoins} moedas`, i.priceGems != null && `${i.priceGems} gemas`].filter(Boolean).join(' · ') || 'Sem preço';
const stockText = (i) => (i.stock != null ? ` · limitado ${i.sold}/${i.stock}` : '');
const fontRaw = (i) => (i?.data?.family ? JSON.stringify({ id: i.id, family: i.data.family, url: i.data.url || null }) : null);
const styleKey = (i) => i?.data?.style || (i?.key || '').replace(/^style:/, '');

function useItems(kind) {
  const [items, setItems] = useState(null);
  const [error, setError] = useState('');
  const load = () => adminListShopItems(kind).then((d) => setItems(d.items || [])).catch((e) => setError(errMsg(e)));
  useEffect(() => { load(); }, []);
  return { items, error, setError, load };
}

// Campos comuns de preço/coleção/ordem/ativo.
function CommonFields({ form, set, collections }) {
  return (
    <>
      <div className="deco-row">
        <label>Preço em moedas<input type="number" min="0" value={form.priceCoins} onChange={set('priceCoins')} placeholder="vazio = não vende" /></label>
        <label>Preço em gemas<input type="number" min="0" value={form.priceGems} onChange={set('priceGems')} placeholder="vazio = não vende" /></label>
      </div>
      <label>Coleção
        <select value={form.collectionId} onChange={set('collectionId')}>
          <option value="">Nenhuma</option>
          {collections.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
      </label>
      <ShopItemFlagsFields form={form} set={set} />
      <div className="deco-row">
        <label>Ordem na loja<input type="number" value={form.sortOrder} onChange={set('sortOrder')} /></label>
        <label className="deco-check"><input type="checkbox" checked={form.active} onChange={set('active')} /> Ativo (aparece na Loja)</label>
      </div>
    </>
  );
}

const BASE = { name: '', priceCoins: '', priceGems: '', collectionId: '', active: true, sortOrder: 0, ...FLAGS_EMPTY };
function formFrom(d, extra = {}) {
  return {
    ...BASE, ...extra, name: d.name || '', priceCoins: d.priceCoins ?? '', priceGems: d.priceGems ?? '',
    collectionId: d.collectionId || '', active: !!d.active, sortOrder: d.sortOrder || 0, ...flagsFrom(d),
  };
}
const setter = (setForm) => (k) => (e) => setForm((s) => ({ ...s, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }));

// ---------- Fontes do nome ----------
export function FontsAdmin({ collections }) {
  const { user } = useAuth();
  const { items, error, setError, load } = useItems('FONT');
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(BASE);
  const [fontFile, setFontFile] = useState(null);
  const [preview, setPreview] = useState(null);
  const [saving, setSaving] = useState(false);
  const set = setter(setForm);
  const current = useMemo(() => (items || []).find((d) => d.id === editing), [items, editing]);

  const start = (d) => {
    setError(''); setFontFile(null); setPreview(null);
    if (!d) { setEditing('new'); setForm({ ...BASE, priceCoins: '600', family: '' }); return; }
    setEditing(d.id);
    setForm(formFrom(d, { family: d.data?.source === 'file' ? '' : d.data?.family || '' }));
  };
  const save = async () => {
    if (!form.name.trim()) { setError('Dê um nome pra fonte.'); return; }
    if (editing === 'new' && !fontFile && !form.family.trim()) { setError('Escreva o nome da fonte do Google Fonts ou envie o arquivo da fonte.'); return; }
    setSaving(true); setError('');
    try {
      const fields = { ...form, kind: 'FONT' };
      delete fields.sold;
      if (editing !== 'new' && !form.family.trim()) delete fields.family;
      await adminSaveShopItem(editing === 'new' ? null : editing, fields, { font: fontFile, preview });
      setEditing(null); await load();
    } catch (e) { setError(errMsg(e)); }
    setSaving(false);
  };
  const remove = async (d) => {
    if (!window.confirm(`Excluir a fonte "${d.name}"? Quem comprou perde a fonte.`)) return;
    try { await adminDeleteShopItem(d.id); await load(); } catch (e) { setError(errMsg(e)); }
  };
  // Prévia: Google Fonts pela família digitada; arquivo novo só depois de salvar.
  const previewFont = form.family?.trim() ? JSON.stringify({ id: `pv-${form.family}`, family: form.family.trim() }) : fontRaw(current);

  if (editing) {
    return (
      <>
        {error && <div className="shop-notice bad">{error}</div>}
        <div className="fx-editor">
          <div className="fx-previews">
            <span className="fx-preview-label">Prévia do nome</span>
            <div className="shopadm-font-preview">
              <strong style={nameStyleProps({ ...user, profileFont: previewFont })}>{user?.displayName || 'Seu nome'}</strong>
              <small style={nameStyleProps({ profileFont: previewFont })}>Aa Bb Cc Çç Ãã 0123456789</small>
            </div>
            <span className="fx-preview-label">Mini perfil</span>
            <MockProfile user={{ ...user, profileFont: previewFont }} size="mini" />
            {fontFile && <small className="shop-muted">Fonte por arquivo: a prévia aparece depois de salvar.</small>}
          </div>
          <div className="deco-form">
            <label>Nome na Loja<input value={form.name} onChange={set('name')} maxLength={60} placeholder="Ex.: Assombrada Deluxe" /></label>
            <label>Fonte do Google Fonts (nome exato)
              <input value={form.family} onChange={set('family')} maxLength={60} placeholder="Ex.: Creepster, Bungee Spice, Nosifer" />
            </label>
            <small className="shop-muted">Procure em fonts.google.com e copie o nome. Ou envie um arquivo abaixo (vale o arquivo).</small>
            <label>Ou arquivo da fonte (.woff2, .woff, .ttf, .otf)
              <input type="file" accept=".woff2,.woff,.ttf,.otf,font/woff2,font/woff,font/ttf,font/otf" onChange={(e) => setFontFile(e.target.files?.[0] || null)} />
            </label>
            {current?.data?.source === 'file' && !fontFile && <small className="shop-muted">Usando o arquivo enviado antes.</small>}
            <label>Imagem de prévia (opcional)<input type="file" accept="image/png,image/jpeg,image/webp,image/gif" onChange={(e) => setPreview(e.target.files?.[0] || null)} /></label>
            <CommonFields form={form} set={set} collections={collections} />
            <div className="deco-actions">
              <span style={{ flex: 1 }} />
              <button type="button" className="shop-btn ghost" onClick={() => setEditing(null)} disabled={saving}>Cancelar</button>
              <button type="button" className="shop-btn primary" onClick={save} disabled={saving}>{saving ? 'Salvando…' : 'Salvar fonte'}</button>
            </div>
          </div>
        </div>
      </>
    );
  }
  return (
    <>
      {error && <div className="shop-notice bad">{error}</div>}
      <div className="deco-admin-head"><button type="button" className="shop-btn primary" onClick={() => start(null)}>Nova fonte</button></div>
      {!items ? <p className="shop-muted">Carregando…</p> : items.length === 0 ? <p className="shop-muted">Nenhuma fonte criada ainda.</p> : (
        <div className="shop-grid">
          {items.map((d) => (
            <article key={d.id} className={`shop-card${d.active ? '' : ' off'}`}>
              <div className="shop-card-art shopadm-font-card"><span style={nameStyleProps({ profileFont: fontRaw(d) })}>{user?.displayName || 'Seu nome'}</span></div>
              <h3>{d.name}</h3>
              <small className="shop-muted">{d.data?.family}{d.data?.source === 'file' ? ' (arquivo)' : ''} · {priceText(d)} · {d._count?.owners || 0} donos{stockText(d)}{d.active ? '' : ' · fora da loja'}</small>
              <div className="shop-prices">
                <button type="button" className="shop-btn ghost" onClick={() => start(d)}>Editar</button>
                <button type="button" className="shop-btn danger" onClick={() => remove(d)}>Excluir</button>
              </div>
            </article>
          ))}
        </div>
      )}
    </>
  );
}

// ---------- Estilos de perfil ----------
export function StylesAdmin({ collections }) {
  const { user } = useAuth();
  const { items, error, setError, load } = useItems('STYLE');
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(BASE);
  const [preview, setPreview] = useState(null);
  const [saving, setSaving] = useState(false);
  const set = setter(setForm);
  const current = useMemo(() => (items || []).find((d) => d.id === editing), [items, editing]);

  const start = (d) => { setError(''); setPreview(null); setEditing(d.id); setForm(formFrom(d)); };
  const save = async () => {
    if (!form.name.trim()) { setError('Dê um nome pro estilo.'); return; }
    setSaving(true); setError('');
    try {
      const fields = { ...form };
      delete fields.sold;
      await adminSaveShopItem(editing, fields, { preview });
      setEditing(null); await load();
    } catch (e) { setError(errMsg(e)); }
    setSaving(false);
  };
  const [msg, setMsg] = useState('');
  const quickToggle = async (d) => {
    try {
      await adminSaveShopItem(d.id, { active: !d.active });
      setMsg(d.active ? `"${d.name}" saiu da Loja.` : `"${d.name}" está à venda na Loja.`);
      await load();
    } catch (e) { setError(errMsg(e)); }
  };

  if (editing && current) {
    const key = styleKey(current);
    return (
      <>
        {error && <div className="shop-notice bad">{error}</div>}
        <div className="fx-editor">
          <div className="fx-previews">
            <span className="fx-preview-label">Perfil completo</span>
            <MockProfile user={user} style={key} size="mini" wide />
            <span className="fx-preview-label">Mini perfil</span>
            <div className="fx-previews-row"><MockProfile user={user} style={key} size="mini" /></div>
          </div>
          <div className="deco-form">
            <label>Nome na Loja<input value={form.name} onChange={set('name')} maxLength={60} /></label>
            <small className="shop-muted">Estilo: {PROFILE_STYLES[key] || key}. O visual (cores, botões, barras) é fixo; aqui você escolhe como ele é vendido.</small>
            <label>Imagem de prévia (opcional)<input type="file" accept="image/png,image/jpeg,image/webp,image/gif" onChange={(e) => setPreview(e.target.files?.[0] || null)} /></label>
            <CommonFields form={form} set={set} collections={collections} />
            <div className="deco-actions">
              <span style={{ flex: 1 }} />
              <button type="button" className="shop-btn ghost" onClick={() => setEditing(null)} disabled={saving}>Cancelar</button>
              <button type="button" className="shop-btn primary" onClick={save} disabled={saving}>{saving ? 'Salvando…' : 'Salvar estilo'}</button>
            </div>
          </div>
        </div>
      </>
    );
  }
  return (
    <>
      {error && <div className="shop-notice bad">{error}</div>}
      {msg && <div className="shop-notice">{msg}</div>}
      <p className="shop-muted">Os estilos começam desativados (não aparecem na Loja). Mude o preço, a coleção e o estoque direto no cartão e clique em Salvar; depois em "Ativar na Loja".</p>
      {!items ? <p className="shop-muted">Carregando…</p> : (
        <div className="shop-grid">
          {items.map((d) => (
            <article key={d.id} className={`shop-card${d.active ? '' : ' off'}`}>
              <div className="shop-card-art"><MockProfile user={user} style={styleKey(d)} /></div>
              <h3>{d.name}</h3>
              <small className="shop-muted">{priceText(d)} · {d._count?.owners || 0} donos{stockText(d)} · {d.active ? 'na Loja' : 'desativado'}</small>
              <QuickStyleEdit item={d} collections={collections} onSaved={(m) => { setMsg(m); load(); }} onError={setError} />
              <div className="shop-prices">
                <button type="button" className="shop-btn ghost" onClick={() => start(d)}>Mais opções</button>
                <button type="button" className={`shop-btn ${d.active ? 'danger' : 'primary'}`} onClick={() => quickToggle(d)}>{d.active ? 'Tirar da Loja' : 'Ativar na Loja'}</button>
              </div>
            </article>
          ))}
        </div>
      )}
    </>
  );
}

// Edição rápida no próprio cartão: preço, coleção e estoque.
function QuickStyleEdit({ item, collections, onSaved, onError, withRarity = false }) {
  const fromItem = () => ({ priceCoins: item.priceCoins ?? '', priceGems: item.priceGems ?? '', collectionId: item.collectionId || '', stock: item.stock ?? '', ...(withRarity ? { rarity: item.rarity || '' } : {}) });
  const [f, setF] = useState(fromItem);
  const [busy, setBusy] = useState(false);
  // Só atualiza do servidor quando a pessoa não está no meio de uma edição.
  const dirtyRef = useRef(false);
  useEffect(() => { if (!dirtyRef.current) setF(fromItem()); }, [item]); // eslint-disable-line react-hooks/exhaustive-deps
  const set = (k) => (e) => { dirtyRef.current = true; setF((s) => ({ ...s, [k]: e.target.value })); };
  const dirty = String(f.priceCoins) !== String(item.priceCoins ?? '') || String(f.priceGems) !== String(item.priceGems ?? '')
    || f.collectionId !== (item.collectionId || '') || String(f.stock) !== String(item.stock ?? '')
    || (withRarity && f.rarity !== (item.rarity || ''));
  const save = async () => {
    setBusy(true);
    try { await adminSaveShopItem(item.id, f); dirtyRef.current = false; onSaved(`"${item.name}" salvo.`); } catch (e) { onError(errMsg(e)); }
    setBusy(false);
  };
  return (
    <div className="shopadm-quick" onKeyDown={(e) => { e.stopPropagation(); if (e.key === 'Enter' && dirty && !busy) save(); }}>
      <label><span><Ico name="coin" size={13} /> Moedas</span><input type="number" min="0" inputMode="numeric" value={f.priceCoins} onChange={set('priceCoins')} placeholder="não vende" /></label>
      <label><span><Ico name="gem" size={13} /> Gemas</span><input type="number" min="0" inputMode="numeric" value={f.priceGems} onChange={set('priceGems')} placeholder="não vende" /></label>
      <label className="wide"><span>Coleção</span>
        <select value={f.collectionId} onChange={set('collectionId')}>
          <option value="">Nenhuma</option>
          {collections.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
      </label>
      <label><span>Estoque</span><input type="number" min="0" inputMode="numeric" value={f.stock} onChange={set('stock')} placeholder="ilimitado" /></label>
      {withRarity && (
        <label className="wide"><span>Raridade</span>
          <select value={f.rarity} onChange={set('rarity')}>
            <option value="">Automática (pelo preço)</option>
            {RARITY_ORDER.map((r) => <option key={r} value={r}>{RARITY_LABEL[r]}</option>)}
          </select>
        </label>
      )}
      <button type="button" className="shop-btn primary" disabled={!dirty || busy} onClick={save}>{busy ? 'Salvando…' : dirty ? 'Salvar' : 'Salvo'}</button>
    </div>
  );
}

// ---------- Cartões da carteira ----------
// Os cartões (services/walletCard.js) já vêm prontos: aqui a staff escolhe
// preço em moedas/gemas, raridade, estoque, se está à venda e dá pra alguém.
// O Clássico é de todo mundo e não aparece aqui. Dourado e Arco-íris são
// liberados pela assinatura (Exclusivo); a staff também pode dar.
const cardStyleOf = (i) => (i?.data?.style || (i?.key || '').replace(/^card:/, '')).toUpperCase();
export function CardsAdmin({ collections, onGive }) {
  const { user } = useAuth();
  const { items, error, setError, load } = useItems('CARD');
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(BASE);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState('');
  const set = setter(setForm);
  const current = useMemo(() => (items || []).find((d) => d.id === editing), [items, editing]);
  const start = (d) => { setError(''); setEditing(d.id); setForm(formFrom(d)); };
  const save = async () => {
    if (!form.name.trim()) { setError('Dê um nome pro cartão.'); return; }
    setSaving(true); setError('');
    try {
      const fields = { ...form };
      delete fields.sold;
      await adminSaveShopItem(editing, fields);
      setEditing(null); setMsg(`"${form.name}" salvo.`); await load();
    } catch (e) { setError(errMsg(e)); }
    setSaving(false);
  };
  const quickToggle = async (d) => {
    try {
      await adminSaveShopItem(d.id, { active: !d.active });
      setMsg(d.active ? `"${d.name}" saiu da Loja.` : `"${d.name}" está à venda na Loja.`);
      await load();
    } catch (e) { setError(errMsg(e)); }
  };
  const art = (d) => <WalletCard user={user} coins={12500} gems={42} level={user?.accountLevel || 1} variant={cardStyleOf(d)} compact hint={false} />;

  if (editing && current) {
    return (
      <>
        {error && <div className="shop-notice bad">{error}</div>}
        <div className="fx-editor">
          <div className="fx-previews"><span className="fx-preview-label">Prévia</span>{art(current)}</div>
          <div className="deco-form">
            <label>Nome na Loja<input value={form.name} onChange={set('name')} maxLength={60} /></label>
            <small className="shop-muted">O desenho do cartão é fixo; aqui você escolhe como ele é vendido. Quem já tem continua usando mesmo se sair da Loja.</small>
            <CommonFields form={form} set={set} collections={collections} />
            <div className="deco-actions">
              <span style={{ flex: 1 }} />
              <button type="button" className="shop-btn ghost" onClick={() => setEditing(null)} disabled={saving}>Cancelar</button>
              <button type="button" className="shop-btn primary" onClick={save} disabled={saving}>{saving ? 'Salvando…' : 'Salvar cartão'}</button>
            </div>
          </div>
        </div>
      </>
    );
  }
  return (
    <>
      {error && <div className="shop-notice bad">{error}</div>}
      {msg && <div className="shop-notice">{msg}</div>}
      <p className="shop-muted">Cartões da carteira (Economia e "Mostrar cartão" no chat). O Clássico é de todo mundo. Mude preço, raridade e estoque direto no cartão; "Dar a alguém" entrega de graça.</p>
      {!items ? <p className="shop-muted">Carregando…</p> : items.length === 0 ? (
        <p className="shop-muted">Os cartões aparecem aqui depois que o servidor reinicia com a versão nova.</p>
      ) : (
        <div className="shop-grid shopadm-cards">
          {items.map((d) => (
            <article key={d.id} className={`shop-card${d.active ? '' : ' off'}`}>
              <div className="shop-card-art shopadm-card-art">{art(d)}</div>
              <div className="shopadm-card-title"><h3>{d.name}</h3>{d.rarity && <RarityTag rarity={d.rarity} size={17} />}</div>
              <small className="shop-muted">
                {d.exclusiveTier ? `Exclusivo de ${d.exclusiveTier === 'SUPER' ? 'Super Assinante' : 'Assinante'}` : priceText(d)} · {d._count?.owners || 0} donos{stockText(d)} · {d.active ? 'na Loja' : 'fora da Loja'}
              </small>
              <QuickStyleEdit item={d} collections={collections} withRarity onSaved={(m) => { setMsg(m); load(); }} onError={setError} />
              <div className="shop-prices">
                <button type="button" className="shop-btn ghost" onClick={() => start(d)}>Mais opções</button>
                {onGive && <button type="button" className="shop-btn ghost" onClick={() => onGive(d)}><Ico name="gift" size={14} /> Dar a alguém</button>}
                <button type="button" className={`shop-btn ${d.active ? 'danger' : 'primary'}`} onClick={() => quickToggle(d)}>{d.active ? 'Tirar da Loja' : 'Pôr na Loja'}</button>
              </div>
            </article>
          ))}
        </div>
      )}
    </>
  );
}

// ---------- Dar item a alguém ----------
const KIND_LABEL = { deco: 'Moldura', effect: 'Efeito', font: 'Fonte', style: 'Estilo', textfx: 'Efeito de texto', card: 'Cartão' };

function CatalogArt({ item, user }) {
  if (item.kind === 'deco') return <UserAvatar user={{ ...user, avatarDecoration: decoValue(item) }} size={40} />;
  if (item.kind === 'effect') return <img src={proxyImage(item.imageUrl)} alt="" />;
  if (item.kind === 'font') return <span style={nameStyleProps({ profileFont: fontRaw(item) })}>Aa</span>;
  if (item.kind === 'card') return <Ico name="walletcard" size={20} />;
  return <Ico name="palette" size={20} />;
}

export function GrantItemsAdmin({ initialKind = 'all', initialItem = null }) {
  const { user: me } = useAuth();
  const [catalog, setCatalog] = useState(null);
  const [kind, setKind] = useState(initialKind);
  const [iq, setIq] = useState('');
  const [item, setItem] = useState(null);
  const [target, setTarget] = useState(null);
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState(null);

  useEffect(() => {
    adminShopCatalog().then((d) => {
      setCatalog(d.items || []);
      // Veio de "Dar a alguém" num item: já deixa ele escolhido.
      if (initialItem) setItem((d.items || []).find((i) => i.id === initialItem.id && i.kind === initialItem.kind) || null);
    }).catch((e) => setMsg({ bad: true, text: errMsg(e) }));
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const list = (catalog || []).filter((i) => (kind === 'all' || i.kind === kind) && (!iq.trim() || i.name.toLowerCase().includes(iq.trim().toLowerCase())));
  const soldOut = item && item.stock != null && item.sold >= item.stock;

  const run = async (revoke = false, force = false) => {
    if (!item || !target) return;
    setBusy(true); setMsg(null);
    try {
      const body = { kind: item.kind, itemId: item.id, userId: target.id, note, force };
      if (revoke) {
        if (!window.confirm(`Tirar "${item.name}" de ${target.displayName}?`)) { setBusy(false); return; }
        await adminRevokeItem(body);
        setMsg({ text: `"${item.name}" foi tirado de ${target.displayName}.` });
      } else {
        const r = await adminGrantItem(body);
        setMsg({ text: `${target.displayName} ganhou "${item.name}"${r.serial ? ` (cópia #${r.serial})` : ''}. Ela recebeu um aviso.` });
        setNote('');
      }
      adminShopCatalog().then((d) => setCatalog(d.items || [])).catch(() => {});
    } catch (e) {
      const code = e?.response?.data?.code;
      if (code === 'SOLD_OUT' && !force && window.confirm('Esse limitado está esgotado. Criar uma cópia extra (aumenta o estoque em 1) pra dar mesmo assim?')) { setBusy(false); run(false, true); return; }
      setMsg({ bad: true, text: errMsg(e) });
    }
    setBusy(false);
  };

  return (
    <div className="shopadm-grant">
      <p className="shop-muted">Escolha qualquer item da Loja (inclusive desativados) e quem vai ganhar. Não cobra nada; a pessoa recebe um aviso e tudo fica no histórico da staff.</p>
      {msg && <div className={`shop-notice${msg.bad ? ' bad' : ''}`}>{msg.text}</div>}
      <div className="shopadm-grant-cols">
        <section>
          <h4>1. Item</h4>
          <div className="deco-row">
            <select value={kind} onChange={(e) => setKind(e.target.value)}>
              <option value="all">Todos os tipos</option>
              {Object.entries(KIND_LABEL).map(([k, l]) => <option key={k} value={k}>{l}s</option>)}
            </select>
            <input value={iq} onChange={(e) => setIq(e.target.value)} placeholder="Buscar item" />
          </div>
          <div className="shopadm-grant-list">
            {!catalog ? <p className="shop-muted">Carregando…</p> : list.length === 0 ? <p className="shop-muted">Nenhum item.</p> : list.map((i) => (
              <button key={`${i.kind}:${i.id}`} type="button" className={item?.id === i.id && item?.kind === i.kind ? 'on' : ''} onClick={() => setItem(i)}>
                <span className="shopadm-grant-art"><CatalogArt item={i} user={me} /></span>
                <span className="shopadm-grant-name"><b>{i.name}</b><small>{KIND_LABEL[i.kind]}{i.stock != null ? ` · limitado ${i.sold}/${i.stock}` : ''}{i.active ? '' : ' · desativado'}</small></span>
              </button>
            ))}
          </div>
        </section>
        <section>
          <h4>2. Quem ganha</h4>
          <UserPicker value={target} onChange={setTarget} includeSelf />
          <label>Mensagem no aviso (opcional)<input value={note} onChange={(e) => setNote(e.target.value)} maxLength={200} placeholder="Ex.: Prêmio do evento de Halloween" /></label>
          <div className="shopadm-grant-summary">
            {item && target ? <>Dar <b>{item.name}</b> ({KIND_LABEL[item.kind]}) para <b>{target.displayName}</b>{soldOut ? ' — esgotado, vai pedir confirmação' : ''}</> : 'Escolha o item e a pessoa.'}
          </div>
          <div className="deco-actions">
            <button type="button" className="shop-btn danger" disabled={!item || !target || busy} onClick={() => run(true)}>Tirar item</button>
            <span style={{ flex: 1 }} />
            <button type="button" className="shop-btn primary" disabled={!item || !target || busy} onClick={() => run(false)}><Ico name="gift" size={15} /> {busy ? 'Enviando…' : 'Dar item'}</button>
          </div>
        </section>
      </div>
    </div>
  );
}


// ---------- Seletor de item da Loja (códigos, recompensa de missão) ----------
export function ShopItemSelect({ value, onChange, allowLimited = false }) {
  const [catalog, setCatalog] = useState(null);
  const [q, setQ] = useState('');
  useEffect(() => { adminShopCatalog().then((d) => setCatalog(d.items || [])).catch(() => setCatalog([])); }, []);
  const chosen = value && (catalog || []).find((i) => i.kind === value.kind && i.id === value.id);
  const list = (catalog || []).filter((i) => (allowLimited || i.stock == null) && (!q.trim() || i.name.toLowerCase().includes(q.trim().toLowerCase()))).slice(0, 60);
  return (
    <div className="shopadm-itemsel">
      {value ? (
        <div className="shopadm-itemsel-chosen">
          <b>{chosen?.name || 'Item'}</b> <small>{KIND_LABEL[value.kind]}</small>
          <button type="button" className="shop-btn" onClick={() => onChange(null)}>Trocar</button>
        </div>
      ) : (
        <>
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar item da Loja (limitados não entram)" />
          <div className="shopadm-itemsel-list">
            {!catalog ? <small className="shop-muted">Carregando…</small> : list.map((i) => (
              <button key={`${i.kind}:${i.id}`} type="button" onClick={() => onChange({ kind: i.kind, id: i.id })}>
                <b>{i.name}</b> <small>{KIND_LABEL[i.kind]}{i.active ? '' : ' · desativado'}</small>
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

// ---------- Códigos de resgate ----------
const CODE_EMPTY = { code: '', note: '', rewardCoins: '', rewardGems: '', maxUses: '1', expiresAt: '', item: null, itemDays: '' };
export function CodesAdmin() {
  const [codes, setCodes] = useState(null);
  const [form, setForm] = useState(CODE_EMPTY);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState(null);
  const load = () => adminListCodes().then((d) => setCodes(d.codes || [])).catch((e) => setMsg({ bad: true, text: errMsg(e) }));
  useEffect(() => { load(); }, []);
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));
  const create = async (e) => {
    e.preventDefault();
    setBusy(true); setMsg(null);
    try {
      const r = await adminCreateCode({
        code: form.code, note: form.note, rewardCoins: form.rewardCoins, rewardGems: form.rewardGems, maxUses: form.maxUses,
        expiresAt: form.expiresAt || null, itemKind: form.item?.kind, itemId: form.item?.id, itemDays: form.itemDays,
      });
      setMsg({ text: `Código ${r.code.code} criado.` });
      setForm(CODE_EMPTY);
      load();
    } catch (err) { setMsg({ bad: true, text: errMsg(err) }); }
    setBusy(false);
  };
  const remove = async (c) => {
    if (!window.confirm(`Apagar o código ${c.code}? Quem ainda não resgatou não vai conseguir mais.`)) return;
    try { await adminRemoveCode(c.id); load(); } catch (err) { setMsg({ bad: true, text: errMsg(err) }); }
  };
  const copy = (c) => { try { navigator.clipboard.writeText(c.code); setMsg({ text: `${c.code} copiado.` }); } catch { /* sem área de transferência */ } };
  return (
    <div className="shopadm-codes">
      <p className="shop-muted">Crie códigos pra eventos, sorteios e parcerias. Cada pessoa resgata uma vez em Loja → Presentes e códigos.</p>
      {msg && <div className={`shop-notice${msg.bad ? ' bad' : ''}`}>{msg.text}</div>}
      <form className="shopadm-codes-form" onSubmit={create}>
        <label>Código (vazio = gerar)<input value={form.code} onChange={(e) => setForm((f) => ({ ...f, code: e.target.value.toUpperCase() }))} maxLength={40} placeholder="HALLOWEEN2026" /></label>
        <label>Anotação<input value={form.note} onChange={set('note')} maxLength={120} placeholder="Ex.: sorteio no Discord" /></label>
        <label>Moedas<input type="number" min="0" value={form.rewardCoins} onChange={set('rewardCoins')} /></label>
        <label>Gemas<input type="number" min="0" value={form.rewardGems} onChange={set('rewardGems')} /></label>
        <label>Usos no total<input type="number" min="1" value={form.maxUses} onChange={set('maxUses')} /></label>
        <label>Vale até (opcional)<input type="datetime-local" value={form.expiresAt} onChange={set('expiresAt')} /></label>
        <div className="shopadm-codes-item">
          <span>Item da Loja (opcional)</span>
          <ShopItemSelect value={form.item} onChange={(item) => setForm((f) => ({ ...f, item }))} />
          {form.item && <label>Dias com o item (vazio = pra sempre)<input type="number" min="1" max="3650" value={form.itemDays} onChange={set('itemDays')} /></label>}
        </div>
        <button type="submit" className="shop-btn primary" disabled={busy}><Ico name="plus" size={15} /> {busy ? 'Criando…' : 'Criar código'}</button>
      </form>
      <div className="shopadm-codes-list">
        {!codes ? <p className="shop-muted">Carregando…</p> : codes.length === 0 ? <p className="shop-muted">Nenhum código ainda.</p> : codes.map((c) => {
          const expired = c.expiresAt && new Date(c.expiresAt) < new Date();
          return (
            <div key={c.id} className={`shopadm-code${expired || c.uses >= c.maxUses ? ' off' : ''}`}>
              <button type="button" className="shopadm-code-val" onClick={() => copy(c)} title="Copiar">{c.code}</button>
              <span className="shopadm-code-info">
                {[c.rewardCoins && `${c.rewardCoins} moedas`, c.rewardGems && `${c.rewardGems} gemas`, c.itemId && `item${c.itemDays ? ` (${c.itemDays} dias)` : ''}`].filter(Boolean).join(' + ')}
                {' · '}{c.uses}/{c.maxUses} usos{c.expiresAt ? ` · até ${new Date(c.expiresAt).toLocaleString('pt-BR')}` : ''}{c.note ? ` · ${c.note}` : ''}
              </span>
              <button type="button" className="shop-btn danger" onClick={() => remove(c)}>Apagar</button>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ---------- Banners promocionais da Loja ----------
const BANNER_EMPTY = { title: '', subtitle: '', badge: 'Por tempo limitado', buttonLabel: 'Bora lá!', collectionId: '', accentColor: '#7c3aed', active: true, sortOrder: 0, endsAt: '' };
function BannerEditor({ banner, collections, onSaved, onDelete }) {
  const [f, setF] = useState(() => (banner ? {
    ...BANNER_EMPTY, ...banner, collectionId: banner.collectionId || '', accentColor: banner.accentColor || '#7c3aed',
    endsAt: banner.endsAt ? new Date(banner.endsAt).toISOString().slice(0, 16) : '',
  } : BANNER_EMPTY));
  const [file, setFile] = useState(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const set = (k) => (e) => setF((s) => ({ ...s, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }));
  const fileUrl = useObjectUrl(file);
  const preview = fileUrl || (banner?.imageUrl ? proxyImage(banner.imageUrl) : null);
  const save = async (e) => {
    e.preventDefault(); setBusy(true); setMsg('');
    try {
      const { id, createdAt, imageUrl, ...fields } = f;
      const r = await adminSaveBanner(banner?.id, { ...fields, endsAt: f.endsAt || '' }, file);
      setMsg('Salvo.'); setFile(null); onSaved(r.banner, !banner);
      if (!banner) setF(BANNER_EMPTY);
    } catch (err) { setMsg(errMsg(err)); }
    setBusy(false);
  };
  return (
    <div className="shopadm-banner">
      <div className="shopadm-banner-art" style={{ backgroundImage: preview ? `url(${preview})` : undefined, boxShadow: `inset 0 -40px 40px -20px ${f.accentColor}` }}>{!preview && 'Sem arte'}</div>
      <form onSubmit={save}>
        <label>Título<input value={f.title} onChange={set('title')} maxLength={80} required /></label>
        <label>Subtítulo<input value={f.subtitle || ''} onChange={set('subtitle')} maxLength={200} /></label>
        <label>Selo<input value={f.badge || ''} onChange={set('badge')} maxLength={40} /></label>
        <label>Texto do botão<input value={f.buttonLabel || ''} onChange={set('buttonLabel')} maxLength={30} /></label>
        <label>Abre a coleção
          <select value={f.collectionId} onChange={set('collectionId')}>
            <option value="">Nenhuma</option>
            {(collections || []).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </label>
        <label>Cor<input type="color" value={f.accentColor} onChange={set('accentColor')} /></label>
        <label>Termina em (opcional)<input type="datetime-local" value={f.endsAt} onChange={set('endsAt')} /></label>
        <label>Ordem<input type="number" value={f.sortOrder} onChange={set('sortOrder')} /></label>
        <label>Arte (imagem larga)<input type="file" accept="image/png,image/jpeg,image/webp,image/gif" onChange={(e) => setFile(e.target.files?.[0] || null)} /></label>
        <label className="deco-check"><input type="checkbox" checked={!!f.active} onChange={set('active')} /> Ativo</label>
        <button type="submit" className="shop-btn primary" disabled={busy}>{banner ? 'Salvar' : '+ Criar banner'}</button>
        {banner && <button type="button" className="shop-btn danger" onClick={() => onDelete(banner)}>Apagar</button>}
        {msg && <small className="shop-muted">{msg}</small>}
      </form>
    </div>
  );
}

export function BannersAdmin({ collections }) {
  const [list, setList] = useState(null);
  useEffect(() => { adminListBanners().then((d) => setList(d.banners || [])).catch(() => setList([])); }, []);
  const saved = (b, isNew) => setList((l) => (isNew ? [b, ...(l || [])] : (l || []).map((x) => (x.id === b.id ? b : x))));
  const del = async (b) => {
    if (!window.confirm(`Apagar o banner "${b.title}"?`)) return;
    await adminDeleteBanner(b.id).catch(() => {});
    setList((l) => l.filter((x) => x.id !== b.id));
  };
  return (
    <div className="shopadm-banners">
      <p className="shop-muted">Banners grandes no Início da Loja (até 6 ativos, na ordem escolhida). O botão abre a coleção escolhida.</p>
      <BannerEditor collections={collections} onSaved={saved} onDelete={del} />
      {!list ? <p className="shop-muted">Carregando…</p> : list.map((b) => <BannerEditor key={b.id} banner={b} collections={collections} onSaved={saved} onDelete={del} />)}
    </div>
  );
}
