import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { openBlackoutSession } from '../api/endpoints';
import '../styles/blackout-page.css';

// Compêndio do RPG BLACKOUT dentro do Project Club. O site fica protegido
// no servidor (routes/blackoutSite.js): primeiro pede o "passe" do site
// (cookie só de /blackout), depois abre em tela cheia aqui dentro.
export default function BlackoutPage() {
  const navigate = useNavigate();
  // ?mesa=1 (Game Hub → "Abrir uma mesa"): o site já abre a lista de mesas.
  const [qs] = useSearchParams();
  const startMesa = qs.get('mesa') === '1';
  const [state, setState] = useState({ status: 'loading', error: '' });

  useEffect(() => {
    let alive = true;
    setState({ status: 'loading', error: '' });
    openBlackoutSession()
      .then(() => { if (alive) setState({ status: 'ready', error: '' }); })
      .catch((err) => { if (alive) setState({ status: 'denied', error: err.response?.data?.error || 'Não foi possível abrir o BLACKOUT.' }); });
    return () => { alive = false; };
  }, []);

  // O site pede pra abrir uma mesa (lobby de mesas injetado no compêndio).
  useEffect(() => {
    const on = (e) => {
      if (e.origin !== window.location.origin || e.data?.type !== 'bo-mesa-open') return;
      const id = String(e.data.id || '');
      if (/^[A-Za-z0-9_-]{4,60}$/.test(id)) navigate(`/mesa/${id}${e.data.convidar ? '?convidar=1' : ''}`);
    };
    window.addEventListener('message', on);
    return () => window.removeEventListener('message', on);
  }, [navigate]);


  if (state.status !== 'ready') {
    return (
      <div className="blackout-page is-msg">
        <div className="blackout-msg">
          <b>BLACKOUT</b>
          {state.status === 'loading' ? <span className="blackout-spin" aria-label="Abrindo" /> : <p role="alert">{state.error}</p>}
        </div>
      </div>
    );
  }
  return (
    <div className="blackout-page">
      <button type="button" className="blackout-back" onClick={() => navigate('/jogos')} title="Voltar pra Jogos">‹ Jogos</button>
      <iframe className="blackout-frame" src={startMesa ? '/blackout/#mesa' : '/blackout/'} title="Compêndio BLACKOUT" allow="fullscreen; clipboard-write" />
      <a className="blackout-newtab" href="/blackout/" target="_blank" rel="noopener" title="Abrir o compêndio numa aba só pra ele">Abrir em nova aba ↗</a>
    </div>
  );
}
