import { useEffect, useState } from 'react';
import { getBlackoutStatus, syncBlackout } from '../api/endpoints';
import { errText } from '../api/community';

// Configurações → BLACKOUT (só administração; dez/2026 — antes ficava na
// instância BLACKOUT, que foi apagada). O site do BLACKOUT é baixado do
// repositório dele no GitHub quando o servidor liga e, depois, só quando
// alguém aperta "Atualizar" aqui (services/blackoutSync.js).
export default function BlackoutSettings() {
  const [st, setSt] = useState(null);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  useEffect(() => {
    getBlackoutStatus().then(setSt).catch((err) => setSt({ error: errText(err) }));
  }, []);
  const update = async () => {
    setBusy(true); setDone(false);
    try { setSt(await syncBlackout()); setDone(true); } catch (err) { setSt((s) => ({ ...(s || {}), error: errText(err) })); }
    setBusy(false);
  };
  const when = st?.at ? new Date(st.at).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' }) : null;
  return (
    <>
      <div className="settings-block bo-settings">
        <img className="bo-settings-logo" src="/apps/blackout/icon.png" alt="" />
        <div className="bo-settings-text">
          <h4>Site do BLACKOUT</h4>
          <p className="dim">
            {!st ? 'Conferindo…' : st.hasSite === false ? 'Ainda não baixado.' : <>Versão <code>{st.sha ? st.sha.slice(0, 7) : '—'}</code>{when ? ` · conferido em ${when}` : ''}</>}
          </p>
          {st && st.hasToken === false && <p className="bo-settings-warn">Sem a variável BLACKOUT_GITHUB_TOKEN: só funciona enquanto o repositório for público.</p>}
          {st?.error && <p className="bo-settings-warn" role="alert">{st.error}</p>}
          {done && !st?.error && <p className="bo-settings-ok" role="status">Atualizado! Quem estiver com o BLACKOUT aberto vê a versão nova ao recarregar.</p>}
        </div>
        <button type="button" className="btn-primary" disabled={busy} onClick={update}>{busy ? 'Atualizando…' : 'Atualizar BLACKOUT'}</button>
      </div>
      <div className="settings-block">
        <h4>Como funciona</h4>
        <p className="dim">O compêndio, as fichas e as mesas usam o site que está no repositório do BLACKOUT no GitHub. Ele é baixado quando o servidor liga e, depois, só quando alguém aperta <strong>Atualizar BLACKOUT</strong> aqui. Se der erro, o Project Club continua usando a última versão baixada.</p>
      </div>
    </>
  );
}
