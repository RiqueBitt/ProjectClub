// Configurações → Aparência ("Personalizar layout") e os extras de
// Acessibilidade. Tudo aplica na hora (o app atrás do modal muda junto)
// e salva sozinho na conta — ver utils/appearance.js.
import { useStore } from '../store/useStore';
import {
  layoutOnlyDefaults, isDefaultLayoutOnly, SEASONS, seasonForDate, CLUB_THEMES, CLUB_ACCENTS,
  SIDEBAR_WIDTH_MIN, SIDEBAR_WIDTH_MAX, FONT_SIZE_MIN, FONT_SIZE_MAX, colorVisionPalette,
  EVENT_STYLES, currentSeason,
} from '../utils/appearance';
import PresenceDot from './PresenceDot.jsx';
import '../styles/appearance.css';
import '../styles/natal.css';

function Seg({ value, options, onChange, label }) {
  return (
    <div className="pc-seg" role="radiogroup" aria-label={label}>
      {options.map((o) => (
        <button
          key={o.value} type="button" role="radio" aria-checked={value === o.value}
          className={value === o.value ? 'active' : ''} onClick={() => onChange(o.value)}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

function Switch({ on, onChange, label }) {
  return (
    <button type="button" role="switch" aria-checked={on} aria-label={label} className={`pc-switch ${on ? 'on' : ''}`} onClick={() => onChange(!on)} />
  );
}

function SwitchRow({ title, hint, on, onChange }) {
  return (
    <div className="pc-switch-row">
      <div>
        <strong>{title}</strong>
        {hint && <span>{hint}</span>}
      </div>
      <Switch on={on} onChange={onChange} label={title} />
    </div>
  );
}

function LivePreview({ prefs }) {
  const sidePct = Math.round(18 + ((prefs.sidebarWidth - SIDEBAR_WIDTH_MIN) / (SIDEBAR_WIDTH_MAX - SIDEBAR_WIDTH_MIN)) * 22);
  const cls = [
    'pc-preview',
    prefs.corners === 'square' ? 'is-square' : '',
    prefs.density !== 'normal' ? `d-${prefs.density}` : '',
    prefs.showMembers ? '' : 'no-members',
  ].join(' ');
  const font = (prefs.fontSize / 16) * 11 * ({ compact: 0.93, normal: 1, spacious: 1.06 }[prefs.density]);
  return (
    <div className="pc-preview-wrap">
      <span className="pc-preview-label">Prévia</span>
      <div className={cls} style={{ '--pv-side': `${sidePct}%`, '--pv-font': `${font.toFixed(2)}px` }} aria-hidden="true">
        <div className="pc-preview-side">
          <div className="pc-preview-chan active"># geral</div>
          <div className="pc-preview-chan"># jogos</div>
          <div className="pc-preview-chan"># memes</div>
          <div className="pc-preview-chan"># mods</div>
        </div>
        <div className="pc-preview-chat">
          <div className="pc-preview-msg">
            <span className="pc-preview-avatar" />
            <div className="pc-preview-lines">
              <span className="pc-preview-name">Rique</span>
              <span className="pc-preview-text">Bora jogar hoje?</span>
            </div>
          </div>
          <div className="pc-preview-msg">
            <span className="pc-preview-avatar" />
            <div className="pc-preview-lines">
              <span className="pc-preview-name">Ana</span>
              <span className="pc-preview-text">Bora! Já baixei o modpack</span>
            </div>
          </div>
          <div className="pc-preview-input" />
        </div>
        <div className="pc-preview-members">
          {prefs.showMembers && ['Ana', 'Rique', 'Leo'].map((n) => <div key={n} className="pc-preview-member">{n}</div>)}
        </div>
      </div>
      <p className="pc-preview-note">As mudanças já aparecem no app atrás desta janela.</p>
    </div>
  );
}

// Visual do app: o Clássico (padrão) ou a Fusão (dez/2026: o Clássico e o antigo
// Minimalista num só, com tema e cor de destaque). Aplica na hora e salva na
// conta (layoutPrefs; por dentro a Fusão é o valor "novo").
export function ClubVisualPicker() {
  const prefs = useStore((s) => s.layoutPrefs);
  const setPrefs = useStore((s) => s.setLayoutPrefs);
  // Com um tema colorido ligado (bloco "Temas coloridos" mais abaixo), as
  // cores dele mandam por cima do tema e do destaque daqui.
  const colorTheme = useStore((s) => s.userSettings?.extraPrefs?.colorTheme);
  const hasColorTheme = !!colorTheme && colorTheme !== 'none';
  const club = prefs.visual === 'novo';
  const accentColor = (a) => (a.id === 'mono' && prefs.theme === 'claro' ? '#0B0B0C' : a.color);
  return (
    <section className="pc-layout-panel club-visual-panel" aria-labelledby="club-visual-title">
      <div className="pc-layout-head">
        <div>
          <h4 id="club-visual-title">Visual</h4>
          <p>O jeito do app. A Fusão junta o Clássico com o antigo Minimalista: cada seção ganha a sua cor. Salvo na sua conta.</p>
        </div>
      </div>
      <div className="club-visual-body">
        <div className="pc-field">
          <span className="pc-field-label">Estilo</span>
          <Seg
            label="Estilo" value={prefs.visual} onChange={(v) => setPrefs({ visual: v })}
            options={[{ value: 'classic', label: 'Clássico' }, { value: 'novo', label: 'Fusão' }]}
          />
        </div>
        {club && (
          <>
            <div className="pc-field">
              <span className="pc-field-label">Tema</span>
              <div className="club-theme-grid" role="radiogroup" aria-label="Tema">
                {CLUB_THEMES.map((t) => (
                  <button
                    key={t.id} type="button" role="radio" aria-checked={prefs.theme === t.id}
                    className={`club-theme-card${prefs.theme === t.id ? ' is-on' : ''}`}
                    onClick={() => setPrefs({ theme: t.id })}
                  >
                    <span className="club-theme-swatch" style={{ '--sw-bg': t.bg, '--sw-panel': t.panel, '--sw-ink': t.ink }} aria-hidden="true">
                      <i /><i /><i />
                    </span>
                    <span className="club-theme-name">{t.label}</span>
                  </button>
                ))}
              </div>
            </div>
            <div className="pc-field">
              <span className="pc-field-label">Cor de destaque</span>
              <div className="club-accent-row" role="radiogroup" aria-label="Destaque do visual">
                {CLUB_ACCENTS.map((a) => (
                  <button
                    key={a.id} type="button" role="radio" aria-checked={prefs.accent === a.id} aria-label={a.label}
                    data-tip={a.label}
                    className={`club-accent-dot${prefs.accent === a.id ? ' is-on' : ''}${a.id === 'mono' ? ' is-mono' : ''}${a.bySection ? ' is-sections' : ''}`}
                    style={{ '--dot': accentColor(a) }}
                    onClick={() => setPrefs({ accent: a.id })}
                  />
                ))}
              </div>
              <p className="pc-field-hint">"Por seção" pinta cada parte do app com a cor dela (Central azul, Amigos laranja, Economia verde…). As outras usam uma cor só no app todo.</p>
            </div>
            {hasColorTheme && (
              <p className="pc-field-hint club-visual-note">
                Você está com um tema colorido ligado: o fundo e a cor de destaque vêm dele. Pra usar o tema e a cor daqui, escolha "Nenhum" em Temas coloridos.
              </p>
            )}
          </>
        )}
      </div>
    </section>
  );
}

// Bloco de Aparência: densidade, cantos, coluna, fonte, membros, fundo, temas sazonais.
export function LayoutCustomizer() {
  const prefs = useStore((s) => s.layoutPrefs);
  const setPrefs = useStore((s) => s.setLayoutPrefs);
  const nowSeason = seasonForDate();
  // Só as opções desta tela voltam ao padrão (fonte legível e daltonismo
  // moram em Acessibilidade e não são apagadas daqui).
  const isDefault = isDefaultLayoutOnly(prefs);

  return (
    <section className="pc-layout-panel" aria-labelledby="pc-layout-title">
      <div className="pc-layout-head">
        <div>
          <h4 id="pc-layout-title">Personalizar layout</h4>
          <p>Deixe o Project Club do seu jeito. Salvo na sua conta.</p>
        </div>
        <button type="button" className="pc-btn-ghost" disabled={isDefault} onClick={() => setPrefs(layoutOnlyDefaults())}>
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3 12a9 9 0 1 0 3-6.7L3 8M3 3v5h5" /></svg>
          Restaurar padrão
        </button>
      </div>

      <div className="pc-layout-body">
        <div className="pc-controls">
          <div className="pc-field">
            <span className="pc-field-label">Densidade</span>
            <Seg
              label="Densidade" value={prefs.density} onChange={(v) => setPrefs({ density: v })}
              options={[{ value: 'compact', label: 'Compacta' }, { value: 'normal', label: 'Normal' }, { value: 'spacious', label: 'Espaçosa' }]}
            />
            <p className="pc-field-hint">Espaço e tamanho do texto no chat, na lista de canais e na de membros.</p>
          </div>

          <div className="pc-field">
            <span className="pc-field-label">Cantos</span>
            <Seg
              label="Cantos" value={prefs.corners} onChange={(v) => setPrefs({ corners: v })}
              options={[{ value: 'round', label: 'Arredondados' }, { value: 'square', label: 'Retos' }]}
            />
          </div>

          <div className="pc-field">
            <label className="pc-field-label" htmlFor="pc-font-size">
              Tamanho da fonte <span className="pc-field-value">{prefs.fontSize}px</span>
            </label>
            <input
              id="pc-font-size" className="pc-range" type="range" min={FONT_SIZE_MIN} max={FONT_SIZE_MAX} step="1"
              value={prefs.fontSize} onChange={(e) => setPrefs({ fontSize: Number(e.target.value) })}
            />
          </div>

          <div className="pc-field">
            <label className="pc-field-label" htmlFor="pc-sidebar-width">
              Largura da coluna lateral <span className="pc-field-value">{prefs.sidebarWidth}px</span>
            </label>
            <input
              id="pc-sidebar-width" className="pc-range" type="range" min={SIDEBAR_WIDTH_MIN} max={SIDEBAR_WIDTH_MAX} step="4"
              value={prefs.sidebarWidth} onChange={(e) => setPrefs({ sidebarWidth: Number(e.target.value) })}
            />
            <p className="pc-field-hint">Só no PC, no layout Normal 2.0. Você também pode arrastar a borda da coluna.</p>
          </div>

          <SwitchRow
            title="Mostrar lista de membros" hint="Aberta por padrão ao entrar num canal."
            on={prefs.showMembers} onChange={(v) => setPrefs({ showMembers: v })}
          />

          <div className="pc-field">
            <span className="pc-field-label">Fundo animado</span>
            <Seg
              label="Fundo animado" value={prefs.animatedBg} onChange={(v) => setPrefs({ animatedBg: v })}
              options={[{ value: 'off', label: 'Desligado' }, { value: 'gradient', label: 'Degradê' }, { value: 'particles', label: 'Partículas' }]}
            />
            <p className="pc-field-hint">Movimento suave atrás do app. Fica desligado se o movimento reduzido estiver ativo.</p>
          </div>

          <SwitchRow
            title="Temas sazonais" hint="Pequenos enfeites em datas especiais."
            on={prefs.seasonal} onChange={(v) => setPrefs({ seasonal: v })}
          />
          {prefs.seasonal && (
            <div className="pc-season-list" aria-label="Datas com tema">
              {Object.entries(SEASONS).map(([key, s]) => (
                <span key={key} className={`pc-season-chip ${nowSeason === key ? 'is-now' : ''}`} title={s.when}>
                  <i style={{ background: { natal: '#e23d3d', anonovo: '#f5c542', carnaval: '#ff4fa3', halloween: '#ff8a1f', festajunina: '#e8a33d', aniversario: 'var(--brand)' }[key] }} />
                  {s.label}{nowSeason === key ? ' · agora' : ''}
                </span>
              ))}
            </div>
          )}

          <SwitchRow
            title="Reabrir onde parei" hint="Ao abrir o app, volta pra última página em vez do Início."
            on={prefs.resumeLastPage} onChange={(v) => setPrefs({ resumeLastPage: v })}
          />
        </div>

        <LivePreview prefs={prefs} />
      </div>
    </section>
  );
}

// Extras de Acessibilidade: fonte legível, modo foco e atalhos.
export function AccessibilityExtras() {
  const legibleFont = useStore((s) => s.layoutPrefs.legibleFont);
  const setPrefs = useStore((s) => s.setLayoutPrefs);
  const focusMode = useStore((s) => s.focusMode);
  const setFocusMode = useStore((s) => s.setFocusMode);
  const isDesktopApp = typeof window !== 'undefined' && !!window.electronAPI;

  return (
    <section className="pc-layout-panel" aria-labelledby="pc-a11y-title">
      <div className="pc-layout-head">
        <div>
          <h4 id="pc-a11y-title">Leitura e navegação</h4>
          <p>Opções extras pra ler e navegar com mais conforto.</p>
        </div>
      </div>
      <SwitchRow
        title="Fonte mais legível" hint="Usa a Atkinson Hyperlegible, feita pra facilitar a leitura (ajuda com dislexia)."
        on={legibleFont} onChange={(v) => setPrefs({ legibleFont: v })}
      />
      <SwitchRow
        title="Modo foco" hint="Esconde as colunas laterais e deixa só o conteúdo."
        on={focusMode} onChange={setFocusMode}
      />
      <div className="pc-field">
        <span className="pc-field-label">Atalhos</span>
        <div className="pc-kbd-list">
          <kbd>Ctrl+Shift+F</kbd><span>Liga/desliga o modo foco</span>
          <kbd>Esc</kbd><span>Sai do modo foco</span>
          <kbd>Tab</kbd><span>No início da página, mostra &quot;Pular para o conteúdo&quot;</span>
          {isDesktopApp && <><kbd>Alt+← / Alt+→</kbd><span>Voltar / avançar (também nos botões laterais do mouse)</span></>}
        </div>
      </div>
    </section>
  );
}

// ---------- Daltonismo ----------
const CB_MODES = [
  { value: 'none', label: 'Normal', hint: 'Cores de sempre.' },
  { value: 'protanopia', label: 'Protanopia', hint: 'Dificuldade com vermelho.' },
  { value: 'deuteranopia', label: 'Deuteranopia', hint: 'Dificuldade com verde.' },
  { value: 'tritanopia', label: 'Tritanopia', hint: 'Dificuldade com azul e amarelo.' },
  { value: 'achromatopsia', label: 'Acromatopsia', hint: 'Sem cores: tudo por claro e escuro.' },
];
const CB_ICON = {
  check: 'M5 12.5l4.5 4.5L19 7.5',
  alert: 'M12 8v5M12 16.5v.5M10.3 3.9 2.6 17a2 2 0 0 0 1.7 3h15.4a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z',
  close: 'M6 6l12 12M18 6 6 18',
};
function CbIcon({ name }) {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={CB_ICON[name]} /></svg>
  );
}

// Daltonismo: modo, intensidade, filtro opcional e formatos nos status.
// Tudo aplica na hora no app inteiro (a prévia abaixo já mostra as cores
// reais em uso) e salva na conta junto do layout.
export function ColorVisionSettings() {
  const prefs = useStore((s) => s.layoutPrefs);
  const setPrefs = useStore((s) => s.setLayoutPrefs);
  const mode = prefs.colorblind;
  const active = mode !== 'none';
  const shapesForced = mode === 'achromatopsia';

  return (
    <section className="pc-layout-panel" aria-labelledby="pc-cb-title">
      <div className="pc-layout-head">
        <div>
          <h4 id="pc-cb-title">Daltonismo</h4>
          <p>Troca as cores de status, sucesso, aviso e erro por cores fáceis de distinguir.</p>
        </div>
      </div>

      <div className="pc-cb-modes" role="radiogroup" aria-label="Tipo de daltonismo">
        {CB_MODES.map((m) => {
          const pal = colorVisionPalette(m.value, 100);
          return (
            <button
              key={m.value} type="button" role="radio" aria-checked={mode === m.value}
              className={`pc-cb-mode ${mode === m.value ? 'active' : ''}`}
              onClick={() => setPrefs({ colorblind: m.value })}
            >
              <span className="pc-cb-swatches" aria-hidden="true">
                <i style={{ background: pal.online }} /><i style={{ background: pal.idle }} /><i style={{ background: pal.dnd }} />
              </span>
              <strong>{m.label}</strong>
              <span>{m.hint}</span>
            </button>
          );
        })}
      </div>

      {active && (
        <>
          <div className="pc-field">
            <label className="pc-field-label" htmlFor="pc-cb-strength">
              Intensidade <span className="pc-field-value">{prefs.colorblindStrength}%</span>
            </label>
            <input
              id="pc-cb-strength" className="pc-range" type="range" min="0" max="100" step="5"
              value={prefs.colorblindStrength} onChange={(e) => setPrefs({ colorblindStrength: Number(e.target.value) })}
            />
            <p className="pc-field-hint">0% deixa as cores originais; 100% usa as cores seguras por completo.</p>
          </div>
          <p className="pc-field-hint">O filtro de correção vale para o app inteiro: telas, menus, imagens e vídeos.</p>
        </>
      )}

      <SwitchRow
        title="Ícones além de cores"
        hint={shapesForced ? 'Sempre ligado na Acromatopsia.' : 'Cada status ganha um formato: online cheio, ausente em lua, não perturbe com um traço e offline vazado.'}
        on={prefs.statusShapes || shapesForced} onChange={(v) => setPrefs({ statusShapes: v })}
      />

      <div className="pc-field">
        <span className="pc-field-label">Prévia</span>
        <div className="pc-cb-preview" aria-label="Prévia das cores">
          <div className="pc-cb-preview-row">
            {['ONLINE', 'IDLE', 'DND', 'OFFLINE'].map((st) => (
              <span key={st} className="pc-cb-preview-status">
                <span className="pc-cb-dot-wrap"><PresenceDot status={st} /></span>
                {{ ONLINE: 'Online', IDLE: 'Ausente', DND: 'Não perturbe', OFFLINE: 'Offline' }[st]}
              </span>
            ))}
          </div>
          <div className="pc-cb-preview-row">
            <span className="pc-cb-chip" style={{ background: 'var(--green)' }}><CbIcon name="check" /> Salvo</span>
            <span className="pc-cb-chip" style={{ background: 'var(--yellow)', color: '#1a1a1a' }}><CbIcon name="alert" /> Atenção</span>
            <span className="pc-cb-chip" style={{ background: 'var(--red)' }}><CbIcon name="close" /> Erro</span>
            <span className="pc-cb-chip" style={{ background: 'var(--brand)' }}>Marca</span>
          </div>
          <div
            className="pc-cb-mention"
            style={{ background: 'color-mix(in srgb, var(--pc-mention, #f0b232) 10%, transparent)', borderLeftColor: 'var(--pc-mention, #f0b232)' }}
          >
            <b>@você</b> foi mencionado nesta mensagem.
          </div>
        </div>
        <p className="pc-field-hint">A prévia e o app atrás desta janela já usam as cores escolhidas.</p>
      </div>
    </section>
  );
}

// ---------- Estilo de eventos (Configurações → Aparência) ----------
// Como as datas especiais aparecem: Detalhado (padrão), Clássico, Minimalista
// ou Desligado. Fica na conta (layoutPrefs.eventStyle) e vale pra todo aparelho.
const EVENT_SEASON_CHIPS = [
  ['natal', 'Natal', '#d6303a'], ['anonovo', 'Ano Novo', '#f5c542'], ['carnaval', 'Carnaval', '#ff4fa3'],
  ['festajunina', 'Festa Junina', '#e8a33d'], ['halloween', 'Halloween', '#ff8a1f'], ['aniversario', 'Aniversário', 'var(--brand)'],
];
const BULB_DOTS = ['#ff4a55', '#ffd456', '#3fe08a', '#63c0ff', '#fff3d6'];

function EventStylePreview({ value }) {
  const inner = [];
  if (value === 'detalhado') {
    inner.push(<span key="bar" className="esp-bar" style={{ background: 'linear-gradient(90deg, rgba(214,48,58,.35), #2b2d31 40%, #2b2d31 60%, rgba(31,138,76,.35))' }} />);
    inner.push(<span key="cap" className="esp-snowcap" />, <span key="g" className="esp-garland" />);
    for (let i = 0; i < 11; i++) {
      const left = 6 + i * 9.4; const t = (left % 25) / 25;
      inner.push(<span key={`b${i}`} className="esp-dot" style={{ left: `${left}%`, top: `${19 + 8 * t * (1 - t) * 2}px`, width: 4, height: 6, background: BULB_DOTS[i % 5], boxShadow: `0 0 5px ${BULB_DOTS[i % 5]}` }} />);
    }
    for (let i = 0; i < 16; i++) inner.push(<span key={`s${i}`} className="esp-dot" style={{ left: `${(i * 37) % 100}%`, top: `${26 + ((i * 13) % 34)}px`, width: i % 4 ? 2 : 4, height: i % 4 ? 2 : 4, background: '#fff', opacity: 0.5 + (i % 3) * 0.2 }} />);
  } else if (value === 'classico') {
    inner.push(<span key="l" className="esp-line" />);
    for (let i = 0; i < 9; i++) inner.push(<span key={`b${i}`} className="esp-dot" style={{ left: `${6 + i * 11}%`, top: 18, width: 3, height: 5, background: ['#ff4b4b', '#ffd34d', '#3ee07a', '#5ab8ff'][i % 4] }} />);
    for (let i = 0; i < 10; i++) inner.push(<span key={`s${i}`} className="esp-dot" style={{ left: `${(i * 29) % 100}%`, top: `${26 + ((i * 11) % 32)}px`, width: 2, height: 2, background: '#fff', opacity: 0.6 }} />);
  } else if (value === 'minimalista') {
    inner.push(<span key="l" className="esp-line" />, <span key="b" className="esp-badge" />);
  }
  return (
    <span className="esp" aria-hidden="true">
      {value !== 'detalhado' && <span className="esp-bar" />}
      <span className="esp-body"><i /><i /><i /></span>
      {inner}
    </span>
  );
}

export function EventStyleSettings() {
  const eventStyle = useStore((s) => s.layoutPrefs.eventStyle) || 'detalhado';
  const seasonal = useStore((s) => s.layoutPrefs.seasonal);
  const setPrefs = useStore((s) => s.setLayoutPrefs);
  const now = currentSeason();
  const pick = (value) => setPrefs(value === 'desligado' || seasonal ? { eventStyle: value } : { eventStyle: value, seasonal: true });
  return (
    <div className="settings-block">
      <h4>Estilo de eventos</h4>
      <p className="dim">
        Como as datas especiais aparecem no Project Club: Natal, Ano Novo, Carnaval, Festa Junina, Halloween e o aniversário do Project Club.
        Fica salvo na sua conta. Por enquanto o Natal é a data com os enfeites completos; nas outras, Detalhado e Clássico ficam iguais.
      </p>
      <div className="event-style-options" role="radiogroup" aria-label="Estilo de eventos">
        {EVENT_STYLES.map((opt) => {
          const active = seasonal ? eventStyle === opt.value : opt.value === 'desligado';
          return (
            <button type="button" key={opt.value} role="radio" aria-checked={active}
              className={`event-style-option ${active ? 'active' : ''}`} onClick={() => pick(opt.value)}>
              <EventStylePreview value={opt.value} />
              <b>{opt.label}{opt.value === 'detalhado' && <span className="tag">PADRÃO</span>}</b>
              <small>{opt.hint}</small>
            </button>
          );
        })}
      </div>
      <div className="event-style-seasons" aria-label="Datas com tema">
        {EVENT_SEASON_CHIPS.map(([key, label, color]) => (
          <span key={key} className={now === key ? 'is-now' : ''}><i style={{ background: color }} />{label}{now === key ? ' · agora' : ''}</span>
        ))}
      </div>
    </div>
  );
}
