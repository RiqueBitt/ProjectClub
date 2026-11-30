import { useEffect, useRef, useState } from 'react';
import { Capacitor } from '@capacitor/core';
import { WEB_VERSION } from '../utils/nativeUpdateCheck';
import { watchWebVersion, readDismissed, writeDismissed, fetchPublishedVersion, isDifferentWebVersion } from '../utils/webVersionWatch';
import { RESTART_EVENT, BACK_EVENT, isServerRestarting } from '../utils/serverRestart';
import { useVoice } from '../context/VoiceContext.jsx';
import '../styles/speed.css';

// Aviso discreto "Nova versão do Project Club disponível". "Atualizar"
// recarrega; "Depois" esconde até sair uma versão mais nova que essa.
//
// Vale no site E no app do computador. BUG CORRIGIDO ("publiquei e no app
// continua igual"): o app do PC abre o site ao vivo, mas ficava de fora
// deste aviso — e o instalador dele só muda quando o próprio app muda.
// Resultado: depois de uma publicação, quem estava com o app aberto seguia
// na tela antiga até fechar e abrir de novo, sem saber. Só o app Android
// antigo (Capacitor) fica de fora: ele já recarrega sozinho ao voltar pro
// app (utils/nativeUpdateCheck.js).
function isNativeShell() {
  try { return Capacitor.isNativePlatform(); } catch { return false; }
}

export default function UpdateAvailableBanner() {
  const [version, setVersion] = useState(null);
  // Servidor reiniciando (deploy): aviso calmo em vez de erros pela tela —
  // as leituras já estão tentando de novo sozinhas (utils/serverRestart.js).
  const [restarting, setRestarting] = useState(() => isServerRestarting());
  const voice = useVoice();
  const inCall = !!voice?.call;

  useEffect(() => {
    if (isNativeShell()) return undefined;
    // Só mostra se continuar fora por mais de 2s (um soluço rápido nem aparece).
    let showTimer = null;
    const onRestart = () => { clearTimeout(showTimer); showTimer = setTimeout(() => setRestarting(isServerRestarting()), 2000); };
    const onBack = () => { clearTimeout(showTimer); setRestarting(false); };
    window.addEventListener(RESTART_EVENT, onRestart);
    window.addEventListener(BACK_EVENT, onBack);
    return () => {
      clearTimeout(showTimer);
      window.removeEventListener(RESTART_EVENT, onRestart);
      window.removeEventListener(BACK_EVENT, onBack);
    };
  }, []);

  useEffect(() => {
    if (isNativeShell() || !WEB_VERSION) return undefined;
    return watchWebVersion({
      loaded: WEB_VERSION,
      onNewVersion: (v) => { if (readDismissed() !== v) setVersion(v); },
    });
  }, []);

  // Saiu do app e voltou (minimizou, trocou de aba, bloqueou o celular):
  // se saiu versão nova nesse meio tempo, atualiza sozinho na volta — menos
  // durante uma chamada de voz (aí fica o aviso, pra não derrubar a call).
  const inCallRef = useRef(inCall);
  inCallRef.current = inCall;
  useEffect(() => {
    if (isNativeShell() || !WEB_VERSION) return undefined;
    let leftAt = 0;
    const away = () => { if (!leftAt) leftAt = Date.now(); };
    const back = async () => {
      if (!leftAt) return;
      const gone = Date.now() - leftAt;
      leftAt = 0;
      if (gone < 3000 || inCallRef.current) return;
      const remote = await fetchPublishedVersion();
      if (remote && isDifferentWebVersion(WEB_VERSION, remote) && !inCallRef.current) window.location.reload();
    };
    const onVis = () => { if (document.visibilityState === 'hidden') away(); else back(); };
    document.addEventListener('visibilitychange', onVis);
    window.addEventListener('blur', away);
    window.addEventListener('focus', back);
    return () => {
      document.removeEventListener('visibilitychange', onVis);
      window.removeEventListener('blur', away);
      window.removeEventListener('focus', back);
    };
  }, []);

  if (!version && restarting) {
    return (
      <div className="pc-update-banner" role="status" aria-live="polite">
        <span className="pc-update-icon" aria-hidden="true">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 12a9 9 0 1 1-2.64-6.36" /><path d="M21 3v6h-6" /></svg>
        </span>
        <span className="pc-update-text">
          <b>O Project Club está sendo atualizado</b>
          <small>Reconectando sozinho em alguns segundos — não precisa recarregar.</small>
        </span>
      </div>
    );
  }

  if (!version) return null;

  const later = () => { writeDismissed(version); setVersion(null); };
  const update = () => { window.location.reload(); };

  return (
    <div className="pc-update-banner" role="status" aria-live="polite">
      <span className="pc-update-icon" aria-hidden="true">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 12a9 9 0 1 1-2.64-6.36" /><path d="M21 3v6h-6" /></svg>
      </span>
      <span className="pc-update-text">
        <b>Nova versão do Project Club disponível</b>
        <small>{inCall ? 'Atualizar vai sair da chamada de voz.' : 'Atualize pra pegar as correções e novidades.'}</small>
      </span>
      <button type="button" className="pc-update-btn primary" onClick={update}>Atualizar</button>
      <button type="button" className="pc-update-btn" onClick={later}>Depois</button>
    </div>
  );
}
