// Configurações → Indicador de digitação (dez/2026, exclusivo de Assinante).
// Três emojis no lugar dos pontinhos, uma animação e o texto depois do nome
// ("está grasnando…"). Salva sozinho a cada mudança (PUT /typing-indicator);
// os outros veem no chat enquanto a assinatura vale (server/src/services/typingIndicator.js).
import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import { useStore } from '../../store/useStore';
import { getTypingIndicator, saveTypingIndicator, resetTypingIndicator } from '../../api/endpoints';
import EmojiPicker from '../EmojiPicker.jsx';
import TypingFx, { TypingFxEmoji } from '../TypingFx.jsx';
import UiIcon from '../UiIcon.jsx';
import '../../styles/typing-fx.css';

const DEFAULT_EMOJIS = [{ u: '🐧' }, { u: '🐧' }, { u: '🐧' }];

// O que o seletor devolve (emoji unicode ou ":nome:" da comunidade) vira o formato salvo.
function fromPick(value, usable) {
  const m = /^:(.+):$/.exec(value || '');
  if (!m) return value ? { u: value } : null;
  const found = (usable || []).find((e) => e.name === m[1]);
  return found ? { i: found.url, n: found.name } : null;
}

export default function TypingIndicatorSettings({ user }) {
  const navigate = useNavigate();
  const usableEmojis = useStore((s) => s.usableEmojis);
  const [info, setInfo] = useState(null);
  const [emojis, setEmojis] = useState(DEFAULT_EMOJIS);
  const [animation, setAnimation] = useState('none');
  const [text, setText] = useState('');
  const [status, setStatus] = useState(''); // '' | 'saving' | 'saved' | erro
  const [slot, setSlot] = useState(null); // qual dos 3 está escolhendo
  const [pickerStyle, setPickerStyle] = useState(null);
  const slotRefs = useRef([]);
  const pickerRef = useRef(null);
  const saveTimer = useRef(null);

  useEffect(() => {
    let alive = true;
    getTypingIndicator().then((d) => {
      if (!alive) return;
      setInfo(d);
      if (d.value) { setEmojis(d.value.e); setAnimation(d.value.a); setText(d.value.t); } else setText(d.texts?.[0] || 'está digitando…');
    }).catch(() => { if (alive) setInfo({ canUse: false, animations: [], texts: [] }); });
    return () => { alive = false; clearTimeout(saveTimer.current); };
  }, []);

  // Seletor de emoji perto do quadradinho clicado; fecha clicando fora.
  useEffect(() => {
    if (slot == null) { setPickerStyle(null); return undefined; }
    const btn = slotRefs.current[slot];
    if (btn && !window.matchMedia('(max-width: 600px)').matches) {
      const r = btn.getBoundingClientRect();
      const h = Math.min(window.innerHeight * 0.46, window.innerHeight - 24);
      let top = r.bottom + 8;
      if (top + h > window.innerHeight - 8) top = Math.max(8, r.top - h - 8);
      setPickerStyle({ position: 'fixed', top: `${top}px`, left: `${Math.max(8, Math.min(r.right - 360, window.innerWidth - 368))}px` });
    } else setPickerStyle(null);
    const onDown = (e) => {
      if (pickerRef.current?.contains(e.target) || slotRefs.current.some((b) => b?.contains(e.target))) return;
      setSlot(null);
    };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('touchstart', onDown);
    return () => { document.removeEventListener('mousedown', onDown); document.removeEventListener('touchstart', onDown); };
  }, [slot]);

  const canUse = !!info?.canUse;

  const save = (next) => {
    if (!canUse) return;
    clearTimeout(saveTimer.current);
    setStatus('saving');
    saveTimer.current = setTimeout(async () => {
      try {
        const d = await saveTypingIndicator({ emojis: next.emojis, animation: next.animation, text: next.text });
        setInfo((i) => ({ ...i, value: d.value }));
        setStatus('saved');
      } catch (err) {
        setStatus(err?.response?.data?.error || 'Não deu pra salvar. Tente de novo.');
      }
    }, 350);
  };

  const change = (patch) => {
    const next = { emojis, animation, text, ...patch };
    if (patch.emojis) setEmojis(patch.emojis);
    if (patch.animation) setAnimation(patch.animation);
    if (patch.text) setText(patch.text);
    save(next);
  };

  const pick = (value) => {
    const e = fromPick(value, usableEmojis);
    if (e == null || slot == null) { setSlot(null); return; }
    const list = emojis.map((x, i) => (i === slot ? e : x));
    setSlot(null);
    change({ emojis: list });
  };

  const reset = async () => {
    clearTimeout(saveTimer.current);
    setEmojis(DEFAULT_EMOJIS); setAnimation('none'); setText(info?.texts?.[0] || 'está digitando…');
    try { await resetTypingIndicator(); setInfo((i) => ({ ...i, value: null })); setStatus('saved'); } catch { setStatus('Não deu pra redefinir.'); }
  };

  if (!info) return <div className="settings-block tfx-settings"><p className="dim">Carregando…</p></div>;

  const fx = { e: emojis, a: animation, t: text };
  const name = user?.displayName || user?.username || 'Você';

  return (
    <div className={`settings-block tfx-settings${canUse ? '' : ' is-locked'}`}>
      <div className="tfx-title">
        <h4>Indicador de digitação</h4>
        <span className="tfx-badge"><UiIcon name="crown" size={12} /> Assinante</span>
      </div>
      <p className="dim">Quando você estiver digitando, os outros veem isto no lugar do “está digitando…” padrão.</p>

      <div className="tfx-preview" aria-label="Prévia">
        <span className="tfx-label">Prévia</span>
        <div className="tfx-preview-box">
          <div className="chat-typing tfx-preview-line">
            <TypingFx fx={fx} size={15} />
            <span className="truncate"><b>{name}</b> {text}</span>
          </div>
          <div className="tfx-fake-input"><UiIcon name="plus" size={16} /> <span>Conversar no #chat-geral</span></div>
        </div>
      </div>

      {!canUse && (
        <div className="tfx-cta">
          <span>Monte o seu e mostre pra todo mundo assinando o Project Club.</span>
          <button type="button" className="btn-primary" onClick={() => navigate('/assinatura')}><UiIcon name="crown" size={14} /> Ver a Assinatura</button>
        </div>
      )}

      <div className="tfx-row">
        <div className="tfx-row-text">
          <strong>Emojis</strong>
          <span className="dim">Escolha 3 emojis pra substituir os pontos. {canUse && <button type="button" className="link-btn" onClick={reset}>Redefinir</button>}</span>
        </div>
        <div className="tfx-slots">
          {emojis.map((e, i) => (
            <button
              key={i} type="button" ref={(el) => { slotRefs.current[i] = el; }} className={`tfx-slot${slot === i ? ' on' : ''}`}
              disabled={!canUse} aria-label={`Trocar o ${i + 1}º emoji`} onClick={() => setSlot(slot === i ? null : i)}
            >
              <TypingFxEmoji emoji={e} size={24} />
            </button>
          ))}
        </div>
      </div>

      <div className="tfx-row">
        <div className="tfx-row-text">
          <strong>Animação</strong>
          <span className="dim">Como os seus emojis se mexem enquanto você digita.</span>
        </div>
        <select className="tfx-select" value={animation} disabled={!canUse} onChange={(e) => change({ animation: e.target.value })} aria-label="Animação">
          {(info.animations || []).map((a) => <option key={a.id} value={a.id}>{a.label}</option>)}
        </select>
      </div>

      <div className="tfx-row">
        <div className="tfx-row-text">
          <strong>Texto</strong>
          <span className="dim">O que aparece depois do seu nome no lugar de “está digitando…”.</span>
        </div>
        <select className="tfx-select" value={text} disabled={!canUse} onChange={(e) => change({ text: e.target.value })} aria-label="Texto">
          {(info.texts || []).map((t) => <option key={t} value={t}>{t}</option>)}
        </select>
      </div>

      {canUse && status && (
        <p className={`tfx-status${status === 'saved' || status === 'saving' ? '' : ' bad'}`} role="status">
          {status === 'saving' ? 'Salvando…' : status === 'saved' ? 'Salvo. Os outros já veem o seu indicador.' : status}
        </p>
      )}

      {slot != null && createPortal(
        <div ref={pickerRef} style={{ display: 'contents' }}>
          <EmojiPicker variant="reaction" serverEmojis={usableEmojis} style={pickerStyle || {}} onPick={pick} onClose={() => setSlot(null)} />
        </div>,
        document.body,
      )}
    </div>
  );
}
