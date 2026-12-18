// Logo do Project Club em cima do carrossel da Central (dez/2026), mais ou
// menos do tamanho do banner. O fundador clica nela e troca a logo, o ícone
// do site e o ícone do app Android pra todo mundo (server/src/routes/branding.js).
import { useEffect, useRef, useState } from 'react';
import { api } from '../../api/client';
import { useSocket } from '../../context/SocketContext.jsx';
import { useBranding, setBranding } from '../../utils/branding';
import { proxyImage } from '../../utils/imageProxy';
import Modal from '../Modal.jsx';
import UiIcon from '../UiIcon.jsx';
import markImg from '../../assets/icons/logo-project-club.png';

function DefaultLogo() {
  return (
    <span className="cl-default" aria-label="Project Club">
      <span className="cl-mark"><img src={markImg} alt="" draggable="false" /></span>
      <span className="cl-word">Project<br />Club</span>
    </span>
  );
}

const ITEMS = [
  { kind: 'logo', title: 'Logo da Central', hint: 'A imagem grande em cima do carrossel. PNG com fundo transparente fica melhor.', key: 'logoUrl' },
  { kind: 'icon', title: 'Ícone do site', hint: 'Aparece na aba do navegador e no atalho. Quadrado, pelo menos 512×512.', key: 'iconUrl' },
  { kind: 'android', title: 'Ícone do app Android', hint: 'Quadrado, pelo menos 512×512. Deixe o desenho principal no meio: o Android corta as bordas. Entra na próxima versão do app.', key: 'androidIconUrl' },
];

function BrandingEditor({ onClose }) {
  const branding = useBranding();
  const [busy, setBusy] = useState(null);
  const [error, setError] = useState('');
  const inputs = useRef({});

  const send = async (kind, file) => {
    if (!file) return;
    setBusy(kind); setError('');
    try {
      const field = kind === 'logo' ? 'banner' : 'icon';
      const fd = new FormData();
      fd.append(field, file);
      const { data } = await api.post(`/branding/${kind}`, fd);
      setBranding(data);
    } catch (err) {
      setError(err?.response?.data?.error || 'Não deu pra enviar a imagem. Tente de novo.');
    } finally { setBusy(null); }
  };

  const reset = async (kind) => {
    setBusy(kind); setError('');
    try {
      const { data } = await api.delete(`/branding/${kind}`);
      setBranding(data);
    } catch (err) {
      setError(err?.response?.data?.error || 'Não deu pra voltar ao padrão.');
    } finally { setBusy(null); }
  };

  return (
    <Modal title="Marca do Project Club" onClose={onClose} width="520px" className="cl-editor">
      <p className="cl-editor-lead">O que você trocar aqui muda pra todo mundo.</p>
      {ITEMS.map((it) => {
        const url = branding[it.key];
        return (
          <section key={it.kind} className="cl-row">
            <div className={`cl-preview cl-preview-${it.kind}`}>
              {url ? <img src={proxyImage(url)} alt="" /> : it.kind === 'logo' ? <DefaultLogo /> : <img src="/icon.png" alt="" />}
            </div>
            <div className="cl-row-text">
              <strong>{it.title}</strong>
              <span>{it.hint}</span>
              <div className="cl-row-actions">
                <input
                  ref={(el) => { inputs.current[it.kind] = el; }} type="file" accept="image/png,image/jpeg,image/webp,image/gif" hidden
                  onChange={(e) => { send(it.kind, e.target.files?.[0]); e.target.value = ''; }}
                />
                <button type="button" className="cl-btn cl-btn-primary" disabled={!!busy} onClick={() => inputs.current[it.kind]?.click()}>
                  <UiIcon name="photo" size={16} /> {busy === it.kind ? 'Enviando…' : 'Trocar'}
                </button>
                {url && (
                  <button type="button" className="cl-btn" disabled={!!busy} onClick={() => reset(it.kind)}>
                    <UiIcon name="refresh" size={16} /> Voltar ao padrão
                  </button>
                )}
              </div>
            </div>
          </section>
        );
      })}
      {error && <p className="cl-error" role="alert">{error}</p>}
    </Modal>
  );
}

export default function CentralLogo() {
  const branding = useBranding();
  const { socket } = useSocket() || {};
  const [canEdit, setCanEdit] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    let alive = true;
    api.get('/branding/me').then(({ data }) => { if (alive) setCanEdit(!!data?.canEdit); }).catch(() => {});
    return () => { alive = false; };
  }, []);

  useEffect(() => {
    if (!socket) return undefined;
    const onUpdate = (data) => setBranding(data);
    socket.on('branding:update', onUpdate);
    return () => { socket.off('branding:update', onUpdate); };
  }, [socket]);

  const art = branding.logoUrl
    ? <img className="cl-img" src={proxyImage(branding.logoUrl)} alt="Project Club" draggable="false" />
    : <DefaultLogo />;

  return (
    <>
      {canEdit ? (
        <button type="button" className="central-logo is-editable" onClick={() => setOpen(true)} title="Trocar a logo e os ícones do Project Club">
          {art}
          <span className="cl-edit-chip"><UiIcon name="pencil" size={14} /> Trocar marca</span>
        </button>
      ) : (
        <div className="central-logo">{art}</div>
      )}
      {open && <BrandingEditor onClose={() => setOpen(false)} />}
    </>
  );
}
