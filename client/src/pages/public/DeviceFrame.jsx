// Aparelho da página inicial: a moldura é só CSS (.lc-dev, landing-club.css) e
// a tela é uma foto do app de verdade (ver scripts/vitrine-fotos.mjs).
// kind: 'pc' (monitor), 'note' (notebook com a barra do navegador) ou 'phone'.
const SHOTS = {
  pc: { src: '/apps/projectclub/shots/vitrine-pc.jpg', w: 1600, h: 858 },
  note: { src: '/apps/projectclub/shots/vitrine-notebook.jpg', w: 1280, h: 686 },
  phone: { src: '/apps/projectclub/shots/vitrine-celular.jpg', w: 540, h: 1171 },
};

export default function DeviceFrame({ kind, alt = '', lazy = true }) {
  const shot = SHOTS[kind];
  return (
    <div className={`lc-dev is-${kind}`}>
      <div className="lc-dev-screen">
        {kind === 'note' && <div className="lc-dev-bar" aria-hidden="true"><i /><i /><i /><span>projectclub.shardweb.app</span></div>}
        <img src={shot.src} alt={alt} width={shot.w} height={shot.h} loading={lazy ? 'lazy' : undefined} />
      </div>
      {kind === 'pc' && <><i className="lc-dev-neck" aria-hidden="true" /><i className="lc-dev-foot" aria-hidden="true" /></>}
      {kind === 'note' && <i className="lc-dev-deck" aria-hidden="true" />}
    </div>
  );
}
