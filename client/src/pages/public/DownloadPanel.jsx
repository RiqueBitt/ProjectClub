import { useEffect, useRef, useState } from 'react';
import DeviceFrame from './DeviceFrame.jsx';
import { DOWNLOAD_FILES, DOWNLOAD_OPTIONS, DOWNLOAD_HELP, guessDownload } from './DownloadChooser';

// Seção "Escolha o seu sistema" da página inicial (LandingPage.jsx).
//
// Uma aba por sistema (a do visitante já vem escolhida) e um painel só: o
// botão do arquivo indicado, as outras versões à vista (sem abrir janela), o
// que fazer depois de baixar e, ao lado, o aparelho com a foto real do app.
// Os textos das versões são os mesmos da janela "Qual versão baixar?"
// (DownloadChooser.jsx), que continua valendo pros botões da abertura.

export const SYSTEMS = [
  { key: 'windows', name: 'Windows', title: 'Project Club para Windows', device: 'pc', family: 'windows' },
  { key: 'linux', name: 'Linux', title: 'Project Club para Linux', device: 'pc',
    file: 'linux', desc: 'AppImage, roda na maioria das distros.' },
  { key: 'android', name: 'Android', title: 'Project Club para Android', device: 'phone', family: 'android' },
  { key: 'browser', name: 'Navegador', title: 'Project Club no navegador', device: 'note',
    desc: 'Sem instalar nada. A comunidade inteira abre no navegador; só o Mod Manager fica no app de computador.' },
];

// O que fazer depois de baixar, por arquivo (os mesmos avisos do download).
export const STEPS = {
  windows: ['Abra o instalador que baixou.', 'Ele baixa o resto e instala sozinho.', 'Entre na sua conta e pronto.'],
  lite: ['Abra o instalador do Project Club Lite.', 'Siga as telas até o fim.', 'Entre na sua conta e pronto.'],
  linux: ['Dê permissão de execução ao AppImage.', 'Abra o arquivo.', 'Entre na sua conta e pronto.'],
  android: ['Abra o .apk que baixou.', 'Permita instalar apps deste navegador.', 'Entre na sua conta e pronto.'],
  browser: ['Clique em Entrar.', 'Use a sua conta ou crie uma: é grátis e leva um minuto.'],
};

const startKey = (platform) => (platform === 'lite' ? 'windows' : SYSTEMS.some((s) => s.key === platform) ? platform : 'browser');

export default function DownloadPanel({ platform, user, onDownload, onLogin, Icon }) {
  const mine = platform === 'lite' ? 'windows' : platform;
  const [sel, setSel] = useState(() => startKey(platform));
  // Versão indicada de cada família (64 bits ou Lite; .apk universal).
  const [rec, setRec] = useState({ windows: platform === 'lite' ? 'lite' : 'windows', android: 'android' });
  const tabs = useRef({});
  useEffect(() => {
    let alive = true;
    Promise.all([guessDownload('windows'), guessDownload('android')]).then(([w, a]) => { if (alive) setRec({ windows: w.key, android: a.key }); });
    return () => { alive = false; };
  }, []);

  const sys = SYSTEMS.find((s) => s.key === sel);
  const options = sys.family ? DOWNLOAD_OPTIONS[sys.family] : [];
  const main = options.find((o) => o.key === rec[sys.family]) || options[0] || null;
  const others = options.filter((o) => o !== main);
  const fileKey = main ? main.key : sys.file;
  const steps = STEPS[fileKey || 'browser'];

  // Setas trocam de aba (o foco acompanha), como numa lista de abas.
  const onKey = (e) => {
    const i = SYSTEMS.findIndex((s) => s.key === sel);
    const to = e.key === 'ArrowRight' ? i + 1 : e.key === 'ArrowLeft' ? i - 1 : e.key === 'Home' ? 0 : e.key === 'End' ? SYSTEMS.length - 1 : null;
    if (to === null) return;
    e.preventDefault();
    const next = SYSTEMS[(to + SYSTEMS.length) % SYSTEMS.length].key;
    setSel(next);
    tabs.current[next]?.focus();
  };

  return (
    <div className="lc-dlp lp-reveal">
      <div className="lc-dlp-tabs" role="tablist" aria-label="Sistemas">
        {SYSTEMS.map((s) => (
          <button
            key={s.key} type="button" role="tab" id={`dl-aba-${s.key}`} ref={(el) => { tabs.current[s.key] = el; }}
            className={`lc-dlp-tab${s.key === sel ? ' is-on' : ''}`} aria-selected={s.key === sel} aria-controls="dl-painel"
            tabIndex={s.key === sel ? 0 : -1} onClick={() => setSel(s.key)} onKeyDown={onKey}
          >
            <Icon name={s.key} size={20} />{s.name}{s.key === mine && <em>seu sistema</em>}
          </button>
        ))}
      </div>

      <div className="lc-dlp-box" role="tabpanel" id="dl-painel" aria-labelledby={`dl-aba-${sel}`}>
        <div className="lc-dlp-text" key={sel}>
          <h3>{sys.title}</h3>
          {main && <p className="lc-dlp-kind"><strong>{main.title}</strong><em>{main.tag}</em></p>}
          <p className="lc-dlp-desc">{main ? main.desc : sys.desc}</p>

          <div className="lc-dlp-go">
            {fileKey ? (
              <a className="lc-btn is-brand" href={DOWNLOAD_FILES[fileKey]} download onClick={(e) => onDownload(e, fileKey)}>
                <Icon name="download" size={18} /> Baixar para {sys.name}
              </a>
            ) : (
              <button type="button" className="lc-btn is-brand" onClick={onLogin}>{user ? 'Abrir o Project Club' : 'Entrar pelo navegador'}</button>
            )}
            {main?.size && <small>{main.size}</small>}
          </div>

          {others.length > 0 && (
            <ul className="lc-dlp-alt" aria-label="Outras versões">
              {others.map((o) => (
                <li key={o.key}>
                  <a href={DOWNLOAD_FILES[o.key]} download onClick={(e) => onDownload(e, o.key)}>
                    <span><strong>{o.title}</strong><em>{o.tag}</em></span>
                    <small>{o.desc}</small>
                    <i aria-hidden="true"><Icon name="download" size={16} /></i>
                  </a>
                </li>
              ))}
            </ul>
          )}

          {!(sel === 'browser' && user) && (
            <>
              <h4>{fileKey ? 'Depois de baixar' : 'Como entrar'}</h4>
              <ol className="lc-dlp-steps">{steps.map((t) => <li key={t}>{t}</li>)}</ol>
            </>
          )}
          {sys.family && <p className="lc-dlp-help">{DOWNLOAD_HELP[sys.family]}</p>}
        </div>

        {/* Enfeite: o aparelho do sistema escolhido (as mesmas fotos da vitrine, que lá têm descrição). */}
        <div className="lc-dlp-view" aria-hidden="true" key={sys.device}>
          <DeviceFrame kind={sys.device} />
        </div>
      </div>
    </div>
  );
}
