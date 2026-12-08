import { useState } from 'react';

// Lateral da mesa de RPG (nov/2026): Rolagens · Calendário · Turno, no padrão
// da Mesa do site do BLACKOUT (mesmos meses, dias da semana, períodos e
// regra de turnos por iniciativa).

const MESES = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];
const SEMANA = ['Domingo', 'Segunda-feira', 'Terça-feira', 'Quarta-feira', 'Quinta-feira', 'Sexta-feira', 'Sábado'];
const PERIODOS = ['Manhã', 'Tarde', 'Noite'];
const semDe = (dia, mes) => (mes * 30 + dia) % 7; // igual ao semDe do BLACKOUT
const CORV = { 'CRÍTICO': '#ffd166', SUCESSO: '#4fd18b', PARCIAL: '#ff9f43', ERRO: '#ff5d6c' };

function PeriodoIcon({ per }) {
  if (per === 0) return <svg viewBox="-12 -12 24 24" aria-hidden="true"><circle r="5" fill="#ffcf5a" /><g stroke="#ffcf5a" strokeWidth="1.8" strokeLinecap="round"><path d="M0-10v3M0 7v3M-10 0h3M7 0h3M-7-7l2 2M5 5l2 2M-7 7l2-2M5-5l2-2" /></g></svg>;
  if (per === 1) return <svg viewBox="-12 -12 24 24" aria-hidden="true"><circle r="6" fill="#ff8a3c" /><path d="M-11 4h22" stroke="#ff8a3c" strokeWidth="1.8" strokeLinecap="round" /><path d="M-8 8h16" stroke="#ff8a3c" strokeWidth="1.4" strokeLinecap="round" opacity=".6" /></svg>;
  return <svg viewBox="-12 -12 24 24" aria-hidden="true"><path d="M3 9A9 9 0 1 1 3-9a7 7 0 1 0 0 18z" transform="translate(-1 0)" fill="#c9cbff" /><circle cx="7" cy="-6" r="1" fill="#fff" /><circle cx="9" cy="2" r=".8" fill="#fff" /></svg>;
}

function Calendario({ cal, iAmMaster, onStep }) {
  const c = cal || { dia: 1, mes: 0, per: 0 };
  return (
    <div className="rpg-cal">
      <div className={`rpg-cal-card per${c.per}`}>
        <div className="rpg-cal-sem">{SEMANA[semDe(c.dia, c.mes)]}</div>
        <div className="rpg-cal-data"><b>{c.dia}</b><span>de {MESES[c.mes]}</span></div>
      </div>
      <div className={`rpg-cal-per per${c.per}`}>
        <span className="rpg-cal-ic"><PeriodoIcon per={c.per} /></span>
        <strong>{PERIODOS[c.per]}</strong>
      </div>
      {iAmMaster ? (
        <div className="rpg-cal-ac">
          <button type="button" className="rpg-mini" onClick={() => onStep(-1)}>‹ Voltar</button>
          <button type="button" className="rpg-mini primary" onClick={() => onStep(1)}>Avançar ›</button>
        </div>
      ) : <p className="rpg-side-note">Só o mestre avança o tempo.</p>}
    </div>
  );
}

function Turnos({ turnos, iAmMaster, onSave, seatedChars }) {
  const t = turnos || { lista: [], atual: 0, rodada: 1 };
  const l = t.lista || [];
  const save = (patch) => onSave({ ...t, ...patch });
  const setLista = (lista, atual = t.atual) => save({ lista, atual: Math.min(atual, Math.max(0, lista.length - 1)) });
  const addPlayers = () => {
    const have = new Set(l.map((x) => x.userId).filter(Boolean));
    const add = seatedChars.filter((p) => !have.has(p.userId)).map((p) => ({ id: `u-${p.userId}`, nome: p.nome, ini: 0, userId: p.userId }));
    if (add.length) setLista([...l, ...add]);
  };
  const addEnemy = () => {
    const nome = window.prompt('Nome do inimigo');
    if (nome && nome.trim()) setLista([...l, { id: `i-${Date.now().toString(36)}`, nome: nome.trim().slice(0, 40), ini: 0, inimigo: true }]);
  };
  return (
    <div className="rpg-turnos">
      <div className="rpg-turnos-head"><b>Iniciativa</b><span>Rodada {t.rodada || 1}</span></div>
      {!l.length ? (
        <p className="rpg-side-note">{iAmMaster ? 'Ninguém na iniciativa. Adicione os jogadores e os inimigos.' : 'O mestre ainda não montou a iniciativa.'}</p>
      ) : (
        <ol className="rpg-tl">
          {l.map((x, i) => (
            <li key={x.id} className={`${i === t.atual ? 'on' : ''}${x.inimigo ? ' is-enemy' : ''}`}>
              {iAmMaster ? (
                <input
                  type="number" defaultValue={x.ini} aria-label={`Iniciativa de ${x.nome}`}
                  onBlur={(e) => { const v = parseInt(e.target.value, 10) || 0; if (v !== x.ini) setLista(l.map((y, j) => (j === i ? { ...y, ini: v } : y))); }}
                />
              ) : <span className="rpg-tl-ini">{x.ini}</span>}
              <span className="rpg-tl-nome">{x.nome}</span>
              {iAmMaster && <button type="button" className="rpg-tx" aria-label={`Tirar ${x.nome} da iniciativa`} onClick={() => setLista(l.filter((_, j) => j !== i), i < t.atual ? t.atual - 1 : t.atual)}>×</button>}
            </li>
          ))}
        </ol>
      )}
      {iAmMaster && (
        <div className="rpg-ta">
          <button type="button" className="rpg-mini" onClick={addPlayers}>+ Jogadores</button>
          <button type="button" className="rpg-mini" onClick={addEnemy}>+ Inimigo</button>
          {l.length > 1 && <button type="button" className="rpg-mini" onClick={() => save({ lista: [...l].sort((a, b) => b.ini - a.ini), atual: 0 })}>Ordenar</button>}
          {l.length > 0 && (
            <button type="button" className="rpg-mini primary" onClick={() => { const nx = (t.atual + 1) % l.length; save({ atual: nx, rodada: (t.rodada || 1) + (nx === 0 ? 1 : 0) }); }}>Próximo ›</button>
          )}
          {l.length > 0 && <button type="button" className="rpg-mini" onClick={() => { if (window.confirm('Limpar a iniciativa?')) save({ lista: [], atual: 0, rodada: 1 }); }}>Limpar</button>}
        </div>
      )}
    </div>
  );
}

export default function RpgSide({ s, iAmMaster, rpg, renderLog, seatedChars }) {
  const [tab, setTab] = useState('log');
  const tabs = [['log', 'Rolagens'], ['cal', 'Calendário'], ['turno', 'Turno']];
  return (
    <>
      <div className="rpg-side-tabs" role="tablist" aria-label="Lateral da mesa">
        {tabs.map(([k, label]) => (
          <button key={k} type="button" role="tab" aria-selected={tab === k} className={tab === k ? 'on' : ''} onClick={() => setTab(k)}>{label}</button>
        ))}
      </div>
      {tab === 'log' && renderLog()}
      {tab === 'cal' && <div className="rpg-side-pane"><Calendario cal={s?.cal} iAmMaster={iAmMaster} onStep={rpg.stepCal} /></div>}
      {tab === 'turno' && <div className="rpg-side-pane"><Turnos turnos={s?.turnos} iAmMaster={iAmMaster} onSave={rpg.setTurnos} seatedChars={seatedChars} /></div>}
    </>
  );
}

export { CORV };
