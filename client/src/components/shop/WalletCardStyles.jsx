import { useEffect, useState } from 'react';
import { getMyEconomy, setWalletCardStyle } from '../../api/endpoints';
import { getShop, buyCard } from '../../api/decorations';
import WalletCard from '../WalletCard.jsx';
import RarityTag from './RarityTag.jsx';
import { Ico } from '../PagesKit.jsx';

// Loja → "Cartão da carteira": compra e escolhe o cartão (Economia e
// "Mostrar cartão" no chat). O Clássico é de todo mundo; os outros são
// itens da Loja (ShopItem kind CARD — preço, raridade e estoque pelo painel
// da staff). Dourado e Arco-íris são liberados pela assinatura. O servidor
// confere tudo (services/walletCard.js e a compra do shopController).
const CLASSIC = { id: 'classic', style: 'DEFAULT', name: 'Cartão Clássico', description: 'O cartão azul do Project Club. É de todo mundo.', rarity: 'COMUM', owned: true, free: true };
const TIER_LABEL = { SUBSCRIBER: 'Assinante', SUPER: 'Super Assinante' };
const fmt = (n) => Number(n || 0).toLocaleString('pt-BR');
const styleOf = (i) => String(i?.data?.style || (i?.key || '').replace(/^card:/, '')).toUpperCase();
const errText = (e, fb) => e?.response?.data?.error || fb;

export default function WalletCardStyles({ user, flash, onPlans, onWallet }) {
  const [eco, setEco] = useState(null);
  const [cards, setCards] = useState(null);
  const [busy, setBusy] = useState('');
  const [confirm, setConfirm] = useState(null); // { id, currency, price }
  const [error, setError] = useState('');

  const load = () => Promise.all([getMyEconomy(), getShop()])
    .then(([e, s]) => { setEco(e); setCards(s.cards || []); })
    .catch(() => setError('Não foi possível carregar os cartões.'));
  useEffect(() => { load(); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const choose = async (style) => {
    setBusy(style); setError('');
    try {
      const r = await setWalletCardStyle(style);
      setEco((e) => (e ? { ...e, cardStyle: r.style, cardStyles: r.styles } : e));
      flash?.('Cartão trocado.');
    } catch (err) {
      setError(errText(err, 'Não foi possível trocar o cartão.'));
    } finally { setBusy(''); }
  };

  const buy = async () => {
    const c = confirm;
    if (!c) return;
    setBusy(c.id); setError('');
    try {
      const r = await buyCard(c.id, c.currency, c.price);
      onWallet?.(r);
      setConfirm(null);
      flash?.('Cartão comprado! Ele já é seu.');
      await load();
    } catch (err) {
      const d = err?.response?.data || {};
      if (d.code === 'PRICE_CHANGED') { setConfirm({ ...c, price: d.price }); setError('O preço mudou. Confira o valor novo e confirme de novo.'); }
      else setError(errText(err, 'Não deu pra comprar agora.'));
    } finally { setBusy(''); }
  };

  const list = cards ? [CLASSIC, ...cards.filter((c) => c.inShop || c.owned)] : null;

  return (
    <div className="room-page wcs">
      <div className="room-page-head">
        <h1>Cartão da carteira</h1>
        <p>O seu cartão na Economia e quando você mostra ele no chat. Compre um cartão novo e troque quando quiser.</p>
      </div>
      {error && <p className="wcs-error" role="alert">{error}</p>}
      {!eco || !list ? (!error && <p className="room-muted">Carregando…</p>) : (
        <div className="wcs-grid">
          {list.map((c) => {
            const style = c.style || styleOf(c);
            const usable = (eco.cardStyles || ['DEFAULT']).includes(style);
            const current = eco.cardStyle === style;
            const coins = c.pricing?.coins?.final ?? null;
            const gems = c.pricing?.gems?.final ?? null;
            const off = c.pricing?.discount || 0;
            const confirming = confirm?.id === c.id;
            return (
              <div key={c.id} className={`wcs-option${current ? ' is-current' : ''}${usable ? '' : ' is-locked'}${!usable && c.exclusiveTier ? ' is-exclusive' : ''}`}>
                <WalletCard user={user} coins={eco.coins} gems={eco.gems} level={eco.accountLevel} variant={style} compact hint={false} />
                <div className="wcs-info">
                  <div className="wcs-title">
                    <strong>{c.name}</strong>
                    <RarityTag rarity={c.rarity || 'COMUM'} size={19} />
                  </div>
                  {c.description && <span>{c.description}</span>}
                  {c.limited && <span className="wcs-limited">Limitado: {fmt(c.remaining)} de {fmt(c.stock)} restantes</span>}
                </div>
                <div className="wcs-actions">
                  {current ? (
                    <span className="wcs-badge"><Ico name="check" size={14} /> Em uso</span>
                  ) : usable ? (
                    <button type="button" className="room-btn primary" disabled={!!busy} onClick={() => choose(style)}>{busy === style ? 'Trocando…' : 'Usar este'}</button>
                  ) : c.exclusiveTier ? (
                    <button type="button" className="room-btn" onClick={onPlans}><Ico name="crown" size={14} /> Seja {TIER_LABEL[c.exclusiveTier]}</button>
                  ) : c.limited && c.remaining <= 0 ? (
                    <span className="wcs-soldout">Esgotado</span>
                  ) : confirming ? (
                    <>
                      <button type="button" className="room-btn primary" disabled={!!busy} onClick={buy}>
                        {busy === c.id ? 'Comprando…' : <>Confirmar <Ico name={confirm.currency === 'gems' ? 'gem' : 'coin'} size={15} /> {fmt(confirm.price)}</>}
                      </button>
                      <button type="button" className="room-btn ghost" disabled={!!busy} onClick={() => setConfirm(null)}>Cancelar</button>
                    </>
                  ) : (
                    <>
                      {coins != null && (
                        <button type="button" className="room-btn primary wcs-buy" disabled={!!busy || eco.coins < coins} title={eco.coins < coins ? 'Moedas insuficientes' : undefined}
                          onClick={() => { setError(''); setConfirm({ id: c.id, currency: 'coins', price: coins }); }}>
                          <Ico name="coin" size={15} /> {fmt(coins)}
                        </button>
                      )}
                      {gems != null && (
                        <button type="button" className="room-btn wcs-buy" disabled={!!busy || eco.gems < gems} title={eco.gems < gems ? 'Gemas insuficientes' : undefined}
                          onClick={() => { setError(''); setConfirm({ id: c.id, currency: 'gems', price: gems }); }}>
                          <Ico name="gem" size={15} /> {fmt(gems)}
                        </button>
                      )}
                      {coins == null && gems == null && <span className="room-muted">Não está à venda</span>}
                      {off > 0 && (coins != null || gems != null) && <span className="wcs-off">-{off}%</span>}
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
