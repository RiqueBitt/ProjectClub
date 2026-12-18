import { useEffect, useMemo, useState } from 'react';
import { Link, Route, Routes, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { APPS, DAY, FAQ, detectPlatform } from './public/landingContent.js';
import { DOWNLOAD_FILES, DOWNLOAD_OPTIONS, DOWNLOAD_HELP, guessDownload } from './public/DownloadChooser';
import { STEPS } from './public/DownloadPanel.jsx';
import { CATEGORIES, POSTS, categoryLabel, fmtDate, postBySlug } from './blog/posts.jsx';
import '../styles/retro2000.css';

// Página escondida /2000: a página de download e o Blog do Project Club como
// seriam num portal dos anos 2000 — largura fixa de 760 px, links azuis
// sublinhados, abas, caixas com barra de título, tabelas, letreiro e
// "Novo!" piscando. Ninguém chega aqui por link do site: só digitando o
// endereço (e a página pede pros buscadores não indexarem).
//
// O conteúdo é o de verdade: os mesmos arquivos de download, apps, conversa
// e perguntas da página inicial (public/landingContent.js), os artigos do
// Blog (blog/posts.jsx) e os números do clube (/api/platform/pulse). Os
// ícones são os emoticons originais do MSN que já estão no projeto — nada
// de imagem nova. /2000/blog e /2000/blog/<artigo> mostram o Blog no mesmo
// jeito; "Versão de 2026" volta pro site de hoje.

const BASE = '/2000';
const msn = (name) => `/emoji-sets/msn/msn_${name}.png`;
const Ico = ({ name, size = 16 }) => <img className="y2k-ico" src={msn(name)} alt="" width={size} height={size} />;

const fold = (t) => String(t).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
// Artigos do mais novo pro mais antigo (os de mesma data ficam na ordem do catálogo).
const NEWEST = [...POSTS].sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
const postLink = (slug) => `${BASE}/blog/${slug}`;

// Linhas do "diretório" da capa: assunto → artigos do guia (só os que existem).
const DIRECTORY = [
  ['Conversar', ['chat', 'voz-e-chamadas', 'dms-e-grupos', 'amigos-e-perfil', 'comunidade']],
  ['Jogar', ['biblioteca', 'mods', 'mesa-de-rpg-na-call', 'cinema-e-youtube-juntos', 'assistir-juntos']],
  ['Juntar', ['economia-e-progresso', 'casas', 'clas', 'efeitos-de-texto-na-loja']],
  ['Saber', ['o-que-e-o-project-club', 'conta-e-inscricao', 'politica-de-privacidade', 'termos-de-uso']],
].map(([label, slugs]) => [label, slugs.map(postBySlug).filter(Boolean)]).filter(([, list]) => list.length);

// Arquivos de download, um por linha (os mesmos da página inicial).
const FILE_ROWS = [
  ...DOWNLOAD_OPTIONS.windows.map((o) => ({ ...o, system: 'Windows', ext: '.exe' })),
  { key: 'linux', system: 'Linux', title: 'AppImage', tag: 'App completo', desc: 'Roda na maioria das distros.', ext: '.AppImage' },
  ...DOWNLOAD_OPTIONS.android.map((o) => ({ ...o, system: 'Android', ext: '.apk' })),
];
const FILE_NAME = { windows: 'Windows 64 bits', lite: 'Windows (Lite)', linux: 'Linux', android: 'Android', arm64: 'Android 64 bits', arm32: 'Android 32 bits' };

// A página pede pra não ser indexada e troca o título da aba.
function useHiddenPage(title) {
  useEffect(() => {
    const prev = document.title;
    document.title = title;
    const meta = document.createElement('meta');
    meta.name = 'robots'; meta.content = 'noindex, nofollow';
    document.head.appendChild(meta);
    return () => { document.title = prev; meta.remove(); };
  }, [title]);
}

// Números do clube (só totais): { members, online, messagesToday } ou null.
function usePulse() {
  const [pulse, setPulse] = useState(null);
  useEffect(() => {
    let alive = true;
    fetch('/api/platform/pulse', { credentials: 'omit' })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => { if (alive && d && Number.isFinite(d.members)) setPulse(d); })
      .catch(() => {});
    return () => { alive = false; };
  }, []);
  return pulse;
}

function useNow() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => { const id = setInterval(() => setNow(new Date()), 30000); return () => clearInterval(id); }, []);
  return now;
}

// Âncoras (#baixar, #apps…): a página rola dentro da própria moldura.
function useHashScroll() {
  const { hash, pathname } = useLocation();
  useEffect(() => {
    const root = document.querySelector('.y2k');
    const id = decodeURIComponent((hash || '').slice(1));
    const t = setTimeout(() => {
      if (id) document.getElementById(id)?.scrollIntoView({ behavior: 'auto', block: 'start' });
      else root?.scrollTo?.(0, 0);
    }, 30);
    return () => clearTimeout(t);
  }, [hash, pathname]);
}

function Box({ title, tone = '', extra, id, children }) {
  return (
    <section className={`y2k-box ${tone ? `is-${tone}` : ''}`} id={id}>
      <h2><span>{title}</span>{extra && <small>{extra}</small>}</h2>
      <div className="y2k-box-body">{children}</div>
    </section>
  );
}

function SearchForm({ compact = false }) {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [q, setQ] = useState(params.get('q') || '');
  const submit = (e) => { e.preventDefault(); navigate(`${BASE}/blog${q.trim() ? `?q=${encodeURIComponent(q.trim())}` : ''}`); };
  return (
    <form className={`y2k-search ${compact ? 'is-compact' : ''}`} onSubmit={submit} role="search">
      <label htmlFor={compact ? 'y2k-q-lado' : 'y2k-q'}>{compact ? 'Procurar no Blog:' : 'Buscar no Blog:'}</label>
      <input id={compact ? 'y2k-q-lado' : 'y2k-q'} type="text" value={q} onChange={(e) => setQ(e.target.value)} maxLength={60} autoComplete="off" />
      <button type="submit" className="y2k-btn">{compact ? 'Ir!' : 'Buscar'}</button>
    </form>
  );
}

function Masthead({ tab }) {
  const { user } = useAuth() || {};
  const now = useNow();
  const date = now.toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  const tabs = [
    ['inicio', 'Bem-vindo', BASE],
    ['baixar', 'Baixar', `${BASE}#baixar`],
    ['blog', 'Blog', `${BASE}/blog`],
    ['apps', 'Apps', `${BASE}#apps`],
    ['clube', 'Um dia no clube', `${BASE}#clube`],
    ['perguntas', 'Perguntas', `${BASE}#perguntas`],
  ];
  return (
    <header className="y2k-head">
      <div className="y2k-top">
        <Link className="y2k-logo" to={BASE} aria-label="Project Club 2000: início">
          <img src="/apps/projectclub/icon.png" alt="" width="46" height="46" />
          <span>
            <span className="y2k-word">Project Club</span>
            <span className="y2k-tagline">A sua turma na Internet</span>
          </span>
          <span className="y2k-year" aria-hidden="true">2000</span>
        </Link>
        <ul className="y2k-quick">
          <li><Link to={`${BASE}#baixar`}><Ico name="computer" size={24} /><span>Baixar</span></Link></li>
          <li><Link to={`${BASE}/blog`}><Ico name="e_mail" size={24} /><span>Blog</span></Link></li>
          <li><Link to={user ? '/inicio' : '/login'}><Ico name="messenger" size={24} /><span>{user ? 'Abrir o app' : 'Entrar'}</span></Link></li>
          <li><Link to={postLink('o-que-e-o-project-club')}><Ico name="thinking_smile" size={24} /><span>Ajuda</span></Link></li>
        </ul>
      </div>
      <nav aria-label="Seções">
        <ul className="y2k-tabs">
          {tabs.map(([key, label, to]) => <li key={key}><Link to={to} className={key === tab ? 'is-on' : ''} aria-current={key === tab ? 'page' : undefined}>{label}</Link></li>)}
        </ul>
        <div className="y2k-bar">
          <Link to={`${BASE}#baixar`}>Como baixar</Link>
          <Link to={`${BASE}/blog?cat=novidades`}>Novidades</Link>
          <Link to={`${BASE}/blog?cat=tutoriais`}>Tutoriais</Link>
          <Link to={user ? '/inicio' : '/register'}>{user ? 'Voltar pro app' : 'Criar conta grátis'}</Link>
          <Link to="/">Versão de 2026</Link>
        </div>
      </nav>
      <p className="y2k-date">{date}</p>
    </header>
  );
}

function Footer() {
  return (
    <footer className="y2k-foot">
      <hr />
      <p>
        <Link to={BASE}>Início</Link> | <Link to={`${BASE}#baixar`}>Baixar</Link> | <Link to={`${BASE}/blog`}>Blog</Link> | <Link to={postLink('politica-de-privacidade')}>Privacidade</Link> | <Link to={postLink('termos-de-uso')}>Termos de uso</Link> | <Link to="/status">Status</Link> | <Link to="/">Versão de 2026</Link>
      </p>
      <p className="y2k-fine">Melhor visualizado em 800 x 600, com milhares de cores. Esta página não usa frames.</p>
      <p className="y2k-fine">© {new Date().getFullYear()} Project Club. Esta página é uma brincadeira no jeito do ano 2000; o site de hoje fica na <Link to="/">versão de {new Date().getFullYear()}</Link>.</p>
    </footer>
  );
}

function Shell({ tab, title, children }) {
  useHiddenPage(title);
  useHashScroll();
  return (
    <div className="y2k">
      <div className="y2k-page">
        <a className="y2k-skip" href="#y2k-conteudo">Pular para o conteúdo</a>
        <Masthead tab={tab} />
        <div id="y2k-conteudo">{children}</div>
        <Footer />
      </div>
    </div>
  );
}

// ---------- Capa: download, apps, conversa, perguntas ----------
function Odometer({ value }) {
  const digits = String(Math.max(0, Math.floor(value))).padStart(6, '0');
  return <span className="y2k-odo" role="img" aria-label={`${value}`}>{[...digits].map((d, i) => <b key={i}>{d}</b>)}</span>;
}

function DownloadBox() {
  const [platform] = useState(detectPlatform);
  const [rec, setRec] = useState(() => (platform === 'android' ? 'android' : platform === 'lite' ? 'lite' : platform === 'linux' ? 'linux' : platform === 'windows' ? 'windows' : null));
  const [why, setWhy] = useState('');
  const { user } = useAuth() || {};
  useEffect(() => {
    const family = platform === 'android' ? 'android' : (platform === 'windows' || platform === 'lite') ? 'windows' : null;
    if (!family) return undefined;
    let alive = true;
    guessDownload(family).then((g) => { if (alive) { setRec(g.key); setWhy(g.why); } });
    return () => { alive = false; };
  }, [platform]);
  const steps = STEPS[rec || 'browser'];
  return (
    <Box title="Baixe o Project Club: é de graça" id="baixar">
      <div className="y2k-dl">
        <a className="y2k-shot" href="/apps/projectclub/shots/vitrine-pc.jpg" target="_blank" rel="noreferrer">
          <img src="/apps/projectclub/shots/vitrine-pc.jpg" alt="O app do Project Club no computador, aberto no Chat geral" width="160" height="86" loading="lazy" />
          <span>Clique para ampliar</span>
        </a>
        <div>
          <p className="y2k-lede">Canais, voz, jogos e a loja da comunidade num programa só, no PC, no celular ou no navegador.</p>
          {rec ? (
            <p>
              <a className="y2k-btn is-big" href={DOWNLOAD_FILES[rec]} download>Baixar para {FILE_NAME[rec]}</a>
              {why && <span className="y2k-why">{why}</span>}
            </p>
          ) : (
            <p><Link className="y2k-btn is-big" to={user ? '/inicio' : '/login'}>Abrir no navegador</Link></p>
          )}
        </div>
      </div>
      <table className="y2k-table">
        <caption>Todos os arquivos</caption>
        <thead><tr><th scope="col">Sistema</th><th scope="col">Versão</th><th scope="col">Serve pra</th><th scope="col">Arquivo</th></tr></thead>
        <tbody>
          {FILE_ROWS.map((f) => (
            <tr key={f.key} className={f.key === rec ? 'is-rec' : ''}>
              <td>{f.system}</td>
              <td><b>{f.title}</b>{f.key === rec && <span className="y2k-pick">Indicado pra você</span>}</td>
              <td>{f.desc}</td>
              <td><a href={DOWNLOAD_FILES[f.key]} download>Baixar ({f.ext})</a></td>
            </tr>
          ))}
          <tr>
            <td>Navegador</td>
            <td><b>Sem instalar</b></td>
            <td>A comunidade inteira abre no navegador; só o Mod Manager fica no app de computador.</td>
            <td><Link to={user ? '/inicio' : '/login'}>{user ? 'Abrir o app' : 'Entrar'}</Link></td>
          </tr>
        </tbody>
      </table>
      <div className="y2k-after">
        <b>Depois de baixar:</b>
        <ol>{steps.map((s) => <li key={s}>{s}</li>)}</ol>
        <p className="y2k-fine">{DOWNLOAD_HELP.windows}</p>
        <p className="y2k-fine">{DOWNLOAD_HELP.android}</p>
      </div>
    </Box>
  );
}

function Home() {
  const { user } = useAuth() || {};
  const pulse = usePulse();
  const now = useNow();
  const fresh = NEWEST[0];
  const news = NEWEST.slice(0, 7);
  // "Artigo do dia": um por dia, na ordem do catálogo.
  const pick = POSTS[Math.floor(now.getTime() / 86400000) % POSTS.length];
  const clock = `${now.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })} de ${now.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' })}`;
  return (
    <Shell tab="inicio" title="Project Club 2000: a sua turma na Internet">
      <div className="y2k-ticker" aria-hidden="true">
        <div>
          Bem-vindo ao Project Club! +++ Baixe de graça para Windows, Linux e Android +++ {fresh.title} +++ Chat, voz, jogos e loja num lugar só +++ Sem anúncio +++
        </div>
      </div>
      <div className="y2k-cols">
        <aside className="y2k-left" aria-label="Busca e atalhos">
          <Box title="Busca" tone="amber">
            <SearchForm compact />
            <p className="y2k-fine">Artigo do dia:<br /><Link to={postLink(pick.slug)}>{pick.title}</Link></p>
          </Box>
          <Box title="Navegar">
            <ul className="y2k-list">
              <li><Link to={`${BASE}#baixar`}>Baixar</Link></li>
              <li><Link to={`${BASE}#apps`}>Apps</Link></li>
              {CATEGORIES.map((c) => <li key={c.id}><Link to={`${BASE}/blog?cat=${c.id}`}>{c.label}</Link></li>)}
              <li><Link to={`${BASE}#clube`}>Um dia no clube</Link></li>
              <li><Link to={`${BASE}#perguntas`}>Perguntas</Link></li>
              <li><Link to="/status">Status do servidor</Link></li>
            </ul>
          </Box>
          {pulse && (
            <Box title="Sócios do clube" tone="gray">
              <p className="y2k-center"><Odometer value={pulse.members} /></p>
              <p className="y2k-fine y2k-center">contas criadas até agora</p>
            </Box>
          )}
        </aside>

        <main className="y2k-mid">
          <p className="y2k-flash"><b className="y2k-new">Novo!</b> <Link to={postLink(fresh.slug)}>{fresh.title}</Link>: {fresh.excerpt}</p>
          <table className="y2k-dir">
            <tbody>
              <tr>
                <th scope="row">Baixar</th>
                <td>
                  <a href={DOWNLOAD_FILES.windows} download>Windows</a>, <a href={DOWNLOAD_FILES.lite} download>Windows antigo</a>, <a href={DOWNLOAD_FILES.linux} download>Linux</a>, <a href={DOWNLOAD_FILES.android} download>Android</a>, <Link to={user ? '/inicio' : '/login'}>Navegador</Link>
                </td>
              </tr>
              {DIRECTORY.map(([label, list]) => (
                <tr key={label}>
                  <th scope="row">{label}</th>
                  <td>{list.map((p, i) => <span key={p.slug}>{i > 0 && ', '}<Link to={postLink(p.slug)}>{p.title}</Link></span>)}</td>
                </tr>
              ))}
            </tbody>
          </table>

          <DownloadBox />

          <Box title="Três apps. Uma conta." id="apps">
            <ul className="y2k-apps">
              {APPS.map((a) => (
                <li key={a.id}>
                  <img src={`/apps/${a.id}/icon.png`} alt="" width="48" height="48" loading="lazy" />
                  <b>{a.name}</b>
                  <i>{a.what}</i>
                  <span>{a.line}</span>
                  <small>{a.note}</small>
                </li>
              ))}
            </ul>
          </Box>

          <Box title="Um dia no clube" extra="quadro de mensagens" id="clube">
            <table className="y2k-table is-board">
              <thead><tr><th scope="col">Hora</th><th scope="col">De</th><th scope="col">Mensagem</th><th scope="col">Assunto</th></tr></thead>
              <tbody>
                {DAY.map((m) => (
                  <tr key={m.t}><td>{m.t}</td><td><b>{m.who}</b></td><td>{m.text}</td><td>{m.tag}</td></tr>
                ))}
              </tbody>
            </table>
            <p className="y2k-fine">Tudo o que a galera faz junto acontece no mesmo lugar. Do primeiro oi até a partida da noite.</p>
          </Box>

          <Box title="Diretório do Blog" extra="artigos organizados por assunto" tone="sand">
            <div className="y2k-cats">
              {CATEGORIES.map((c) => {
                const list = POSTS.filter((p) => p.category === c.id);
                return (
                  <div key={c.id}>
                    <Link className="y2k-cat" to={`${BASE}/blog?cat=${c.id}`}>{c.label}</Link>
                    <small>{list.slice(0, 3).map((p, i) => <span key={p.slug}>{i > 0 && ', '}<Link to={postLink(p.slug)}>{p.title}</Link></span>)}{list.length > 3 && '...'}</small>
                  </div>
                );
              })}
            </div>
          </Box>
        </main>

        <aside className="y2k-right" aria-label="Conta, novidades e perguntas">
          <Box title={user ? 'Minha conta' : 'Sócio do clube'} tone="sky" extra={user ? null : <Link to="/login">Entrar</Link>}>
            {user
              ? <p className="y2k-center">Olá, <b>{user.displayName || user.username}</b>! <Link to="/inicio">Voltar pro app</Link></p>
              : <p className="y2k-center"><Link to="/register"><b>Crie a sua conta</b></Link>: é grátis e leva um minuto.</p>}
          </Box>
          <Box title="Novidades" tone="purple" extra={clock}>
            <ul className="y2k-list">
              {news.map((p) => <li key={p.slug}><Link to={postLink(p.slug)}>{p.title}</Link></li>)}
            </ul>
            <p className="y2k-more"><Link to={`${BASE}/blog?cat=novidades`}>Novidades</Link> - <Link to={`${BASE}/blog?cat=tutoriais`}>Tutoriais</Link> - <Link to={`${BASE}/blog`}>Tudo</Link></p>
          </Box>
          {pulse && (
            <Box title="O clube agora" tone="green">
              <ul className="y2k-list">
                <li><b>{pulse.online}</b> {pulse.online === 1 ? 'pessoa online' : 'pessoas online'}</li>
                <li><b>{pulse.messagesToday}</b> {pulse.messagesToday === 1 ? 'mensagem hoje' : 'mensagens hoje'}</li>
              </ul>
            </Box>
          )}
          <Box title="Perguntas" tone="purple" id="perguntas">
            <dl className="y2k-faq">
              {FAQ.map(([q, a]) => <div key={q}><dt>{q}</dt><dd>{a}</dd></div>)}
            </dl>
            <p className="y2k-more"><Link to={`${BASE}/blog?cat=primeiros-passos`}>Mais respostas no Blog</Link></p>
          </Box>
        </aside>
      </div>
    </Shell>
  );
}

// ---------- Blog ----------
function Crumbs({ items }) {
  return (
    <p className="y2k-crumbs">
      {items.map(([label, to], i) => <span key={label}>{i > 0 && ' > '}{to ? <Link to={to}>{label}</Link> : <b>{label}</b>}</span>)}
    </p>
  );
}

function PostLine({ post }) {
  return (
    <li>
      <Link to={postLink(post.slug)}>{post.title}</Link> <small>({categoryLabel(post.category)}, {fmtDate(post.date)})</small>
      <br />{post.excerpt}
    </li>
  );
}

function BlogIndex() {
  const [params] = useSearchParams();
  const q = (params.get('q') || '').trim();
  const cat = CATEGORIES.some((c) => c.id === params.get('cat')) ? params.get('cat') : '';
  const found = useMemo(() => NEWEST.filter((p) => (!cat || p.category === cat) && (!q || fold(`${p.title} ${p.excerpt}`).includes(fold(q)))), [q, cat]);
  const heading = q ? `Resultados da busca por "${q}"` : cat ? categoryLabel(cat) : 'Blog do Project Club';
  return (
    <Shell tab="blog" title={`${heading} - Project Club 2000`}>
      <Crumbs items={[['Início', BASE], cat || q ? ['Blog', `${BASE}/blog`] : ['Blog'], ...(cat ? [[categoryLabel(cat)]] : []), ...(q ? [['Busca']] : [])]} />
      <div className="y2k-cols is-two">
        <main className="y2k-mid">
          <h1 className="y2k-h1"><Ico name="e_mail" size={24} /> {heading}</h1>
          <SearchForm />
          <p className="y2k-fine">{found.length} {found.length === 1 ? 'artigo' : 'artigos'}{cat || q ? <> - <Link to={`${BASE}/blog`}>ver todos</Link></> : ''}</p>
          <hr />
          {found.length === 0 && <p>Nenhum artigo encontrado. Tente outra palavra, como "voz", "loja" ou "download".</p>}
          {cat || q
            ? <ul className="y2k-posts">{found.map((p) => <PostLine key={p.slug} post={p} />)}</ul>
            : CATEGORIES.map((c) => {
              const list = found.filter((p) => p.category === c.id);
              if (!list.length) return null;
              return (
                <section key={c.id}>
                  <h2 className="y2k-h2"><Link to={`${BASE}/blog?cat=${c.id}`}>{c.label}</Link> <small>({list.length})</small></h2>
                  <ul className="y2k-posts">{list.map((p) => <PostLine key={p.slug} post={p} />)}</ul>
                </section>
              );
            })}
        </main>
        <aside className="y2k-right" aria-label="Assuntos">
          <Box title="Assuntos" tone="purple">
            <ul className="y2k-list">
              <li><Link to={`${BASE}/blog`}>Todos os artigos</Link> ({POSTS.length})</li>
              {CATEGORIES.map((c) => <li key={c.id}><Link to={`${BASE}/blog?cat=${c.id}`}>{c.label}</Link> ({POSTS.filter((p) => p.category === c.id).length})</li>)}
            </ul>
          </Box>
          <Box title="Ainda não baixou?" tone="amber">
            <p className="y2k-center"><Link className="y2k-btn" to={`${BASE}#baixar`}>Baixar o Project Club</Link></p>
          </Box>
        </aside>
      </div>
    </Shell>
  );
}

function Article() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const post = postBySlug(slug);
  if (!post) return <NotFound />;
  const also = NEWEST.filter((p) => p.category === post.category && p !== post).slice(0, 4);
  const url = typeof window !== 'undefined' ? `${window.location.origin}${postLink(post.slug)}` : postLink(post.slug);
  // Links do próprio artigo que apontam pro Blog de hoje (/blog/...) continuam em 2000.
  const stayIn2000 = (e) => {
    const a = e.target.closest?.('a[href]');
    if (!a || a.target === '_blank') return;
    const to = new URL(a.href, window.location.href);
    if (to.origin !== window.location.origin || !/^\/blog(\/|$)/.test(to.pathname)) return;
    e.preventDefault();
    navigate(`${BASE}${to.pathname}${to.hash}`);
  };
  return (
    <Shell tab="blog" title={`${post.title} - Project Club 2000`}>
      <Crumbs items={[['Início', BASE], ['Blog', `${BASE}/blog`], [categoryLabel(post.category), `${BASE}/blog?cat=${post.category}`], [post.title]]} />
      <div className="y2k-cols is-two">
        <main className="y2k-mid">
          <h1 className="y2k-h1">{post.title}</h1>
          <p className="y2k-meta">
            Publicado em {fmtDate(post.date)} em <Link to={`${BASE}/blog?cat=${post.category}`}>{categoryLabel(post.category)}</Link>
            <span className="y2k-tools"> [ <button type="button" className="y2k-linkbtn" onClick={() => window.print()}>Versão para impressão</button> | <a href={`mailto:?subject=${encodeURIComponent(post.title)}&body=${encodeURIComponent(url)}`}>Envie a um amigo</a> ]</span>
          </p>
          <hr />
          <div className="y2k-article" onClickCapture={stayIn2000}>{post.body}</div>
          <hr />
          <p><Link to={`${BASE}/blog`}>&laquo; Voltar ao Blog</Link></p>
        </main>
        <aside className="y2k-right" aria-label="Leia também">
          {also.length > 0 && (
            <Box title="Leia também" tone="purple">
              <ul className="y2k-list">{also.map((p) => <li key={p.slug}><Link to={postLink(p.slug)}>{p.title}</Link></li>)}</ul>
            </Box>
          )}
          <Box title="Ainda não baixou?" tone="amber">
            <p className="y2k-center"><Link className="y2k-btn" to={`${BASE}#baixar`}>Baixar o Project Club</Link></p>
          </Box>
        </aside>
      </div>
    </Shell>
  );
}

function NotFound() {
  return (
    <Shell tab="" title="Página não encontrada - Project Club 2000">
      <h1 className="y2k-h1"><Ico name="i_dont_know_smile" size={24} /> Erro 404: página não encontrada</h1>
      <p>O endereço que você digitou não existe em 2000. Confira se não faltou alguma letra ou volte para a <Link to={BASE}>página inicial</Link>.</p>
    </Shell>
  );
}

export default function Retro2000Page() {
  return (
    <Routes>
      <Route index element={<Home />} />
      <Route path="blog" element={<BlogIndex />} />
      <Route path="blog/:slug" element={<Article />} />
      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}
