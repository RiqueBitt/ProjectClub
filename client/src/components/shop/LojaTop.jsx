// Topo da Loja (dez/2026: a Economia e a Loja viraram uma página só): o
// cartão da carteira com o saldo e o baú diário. Veio da antiga EconomyPage.
// Saldo, sequência e resgate são do servidor (GET /economy, POST /economy/daily,
// os dois também no Rust).
import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { getMyEconomy, claimDaily } from '../../api/endpoints';
import { useLiveRefresh } from '../../utils/liveRefresh';
import { TrimmedImg } from '../../utils/trimImage.jsx';
import WalletCard from '../WalletCard.jsx';
import { Ico } from '../PagesKit.jsx';

const fmt = (n) => Math.floor(Number(n) || 0).toLocaleString('pt-BR');
const DAY_MS = 24 * 60 * 60 * 1000;
const DEFAULT_STREAK_GOAL = 5;

// "5h 12min" / "2d 4h": quanto falta até um instante.
function untilText(target, now = Date.now()) {
  const ms = new Date(target).getTime() - now;
  if (!(ms > 0)) return null;
  const d = Math.floor(ms / DAY_MS);
  const h = Math.floor((ms % DAY_MS) / 3600000);
  const m = Math.floor((ms % 3600000) / 60000);
  if (d > 0) return `${d}d ${h}h`;
  return h > 0 ? `${h}h ${m}min` : `${Math.max(1, m)}min`;
}

export default function LojaTop({ user, onBalance, onCardStyle, flash }) {
  const [eco, setEco] = useState(null);
  const [claiming, setClaiming] = useState(false);
  const [won, setWon] = useState(null);
  const [now, setNow] = useState(() => Date.now());

  const refresh = useCallback(() => getMyEconomy().then((e) => { setEco(e); return e; }).catch(() => null), []);
  useEffect(() => { refresh(); }, [refresh]);
  useLiveRefresh(async ({ put }) => { await getMyEconomy().then(put(setEco)).catch(() => {}); });
  // Relógio da contagem do próximo baú.
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 30000);
    return () => clearInterval(t);
  }, []);

  if (!eco) {
    return (
      <section className="lj-top" aria-busy="true">
        <div className="lj-panel lj-wallet lj-skel" />
        <div className="lj-panel lj-daily lj-skel" />
      </section>
    );
  }

  const goal = Number(eco.streakRequired) || DEFAULT_STREAK_GOAL;
  const nextDailyAt = eco.nextDailyAt || (eco.lastDailyAt ? new Date(new Date(eco.lastDailyAt).getTime() + DAY_MS) : null);
  const canClaim = !nextDailyAt || new Date(nextDailyAt).getTime() <= now;
  const streak = Math.min(Number(eco.dailyStreak) || 0, goal);
  const daysToMega = Math.max(0, goal - streak);
  const wait = !canClaim && nextDailyAt ? untilText(nextDailyAt, now) : null;

  const claim = async () => {
    setClaiming(true);
    try {
      const r = await claimDaily();
      setWon({
        name: r.chestName, imageOpened: r.chestImageOpened, coins: r.coins,
        megaAwarded: r.megaAwarded, megaGems: r.megaGems, streakBonus: r.streakBonus || 0,
        streak: r.megaAwarded ? r.streakRequired : r.streak,
      });
      if (!r.chestImageOpened) flash?.(`Baú ${r.chestName}: +${fmt(r.coins)} moedas${r.megaAwarded ? ` e +${r.megaGems} gemas` : ''}!`);
      const e = await refresh();
      if (e) onBalance?.({ coins: e.coins, gems: e.gems });
    } catch (err) {
      flash?.(err?.response?.data?.error || 'Não foi possível resgatar.', 'bad');
    } finally {
      setClaiming(false);
    }
  };

  return (
    <section className="lj-top">
      <div className="lj-panel lj-wallet">
        <WalletCard user={user} coins={eco.coins} gems={eco.gems} level={eco.accountLevel} variant={eco.cardStyle} hint={false} />
        <div className="lj-wallet-links">
          <Link to="/progresso" className="lj-quiet"><Ico name="trophy" size={15} /> Ver ranking</Link>
          <button type="button" className="lj-quiet" onClick={onCardStyle}>
            <Ico name="palette" size={15} /> <span className="lj-long">Trocar o estilo do cartão</span><span className="lj-short">Trocar estilo</span>
          </button>
        </div>
      </div>

      <div className="lj-panel lj-daily">
        <header className="lj-daily-head">
          <h2>Baú diário</h2>
          <span className={`lj-status${canClaim ? ' is-ready' : ''}`}>
            {canClaim ? 'Disponível' : <><Ico name="clock" size={13} /> {wait ? `Volta em ${wait}` : 'Volta amanhã'}</>}
          </span>
        </header>
        <p className="lj-daily-sub">Um baú por dia. No {goal}º dia seguido vem o Mega Baú, com gemas.</p>

        <ol
          className="lj-streak" style={{ '--days': goal, '--fill': goal > 1 ? Math.max(0, Math.min(1, (streak - 1) / (goal - 1))) : 0 }}
          aria-label={`Sequência atual: ${eco.dailyStreak} de ${goal} dias`}
        >
          {Array.from({ length: goal }).map((_, i) => {
            const done = i < streak;
            const isMega = i === goal - 1;
            const isNext = i === streak && canClaim;
            return (
              <li key={i} className={`${done ? 'done' : ''}${isMega ? ' mega' : ''}${isNext ? ' next' : ''}`}>
                <span className="lj-node">
                  {done ? <Ico name="check" size={16} strokeWidth={2.6} /> : isMega ? <Ico name="gem" size={17} /> : i + 1}
                </span>
                <small>{isMega ? 'Mega Baú' : isNext ? 'Hoje' : `Dia ${i + 1}`}</small>
              </li>
            );
          })}
        </ol>

        <div className="lj-claim">
          <button type="button" className="lj-claim-btn" disabled={!canClaim || claiming} onClick={claim}>
            <Ico name={canClaim ? 'chest' : 'check'} size={19} />
            {claiming ? 'Abrindo...' : canClaim ? 'Resgatar baú diário' : 'Já resgatado hoje'}
          </button>
          <p className="lj-claim-note">
            {daysToMega <= 1
              ? <>O próximo resgate abre o <b>Mega Baú</b>, com 1 a 6 gemas.</>
              : <>Faltam <b>{daysToMega} dias</b> para o Mega Baú<span className="lj-short">, com gemas</span>.<span className="lj-long"> Mais de 48h sem resgatar zera a sequência.</span></>}
          </p>
        </div>

        <Link to="/progresso?tab=missoes" className="lj-missions">
          <Ico name="trophy" size={17} />
          <span><b>Missões</b> ficam no Progresso e também dão moedas.</span>
          <Ico name="right" size={16} />
        </Link>
      </div>

      {won?.imageOpened && (
        <div className="chest-reveal-overlay lj-reveal-backdrop" onClick={() => setWon(null)}>
          <div className="chest-reveal-card lj-reveal" onClick={(e) => e.stopPropagation()} role="dialog" aria-label="Recompensa do baú">
            <div className="lj-reveal-glow" aria-hidden="true" />
            <TrimmedImg className="chest-reveal-img" src={won.imageOpened} alt={won.name} />
            <span className="lj-reveal-eyebrow">Você abriu</span>
            <h3>Baú {won.name}!</h3>
            <div className="lj-reveal-rewards">
              <span className="lj-chip coin"><Ico name="coin" size={14} /> +{fmt(won.coins)} moedas</span>
              {won.streakBonus > 0 && <span className="lj-chip ok">+{fmt(won.streakBonus)} pela sequência de {won.streak} dias</span>}
              {won.megaAwarded && <span className="lj-chip gem"><Ico name="gem" size={14} /> Sequência completa: +{won.megaGems} gemas!</span>}
            </div>
            <button type="button" className="lj-claim-btn" onClick={() => setWon(null)}>Show!</button>
          </div>
        </div>
      )}
    </section>
  );
}
