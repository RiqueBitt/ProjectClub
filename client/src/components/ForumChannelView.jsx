import { useCallback, useEffect, useRef, useState } from 'react';
import { api } from '../api/client';
import { uploadPostImage } from '../api/endpoints';
import { useAuth } from '../context/AuthContext.jsx';
import { useSocket } from '../context/SocketContext.jsx';
import { useStore } from '../store/useStore';
import { getMyCommunityPermissions, hasPermission } from '../utils/permissions';
import { renderRichContent } from '../utils/richTextRender.jsx';
import UserAvatar from './UserAvatar.jsx';
import '../styles/forum-channel.css';

// Canal do tipo FORUM — no jeito dos fóruns do Discord/Discourse: cada
// discussão é um cartão com tags, resumo, miniatura, like/dislike e a faixa
// de quem respondeu; abrir mostra o post e as respostas.
// Servidor: server/src/routes/forum.js.
const SORTS = [['active', 'Em alta'], ['new', 'Novos'], ['top', 'Mais curtidos']];
const nome = (u) => u?.displayName || u?.username || 'Alguém';

function quando(iso) {
  const s = Math.max(1, Math.floor((Date.now() - new Date(iso).getTime()) / 1000));
  if (s < 60) return 'agora';
  if (s < 3600) return `há ${Math.floor(s / 60)} min`;
  if (s < 86400) return `há ${Math.floor(s / 3600)} h`;
  if (s < 86400 * 30) return `há ${Math.floor(s / 86400)} d`;
  return new Date(iso).toLocaleDateString('pt-BR');
}

// Cor estável por tag (mesmo nome = mesma cor pra todo mundo).
function tagStyle(t) {
  let h = 0;
  for (const c of String(t).toLowerCase()) h = (h * 31 + c.charCodeAt(0)) % 360;
  return { '--tag-h': h };
}
const Tag = ({ name, on, onClick }) => (
  onClick
    ? <button type="button" className={`fc-tag ${on ? 'on' : ''}`} style={tagStyle(name)} onClick={onClick}>{name}</button>
    : <span className="fc-tag" style={tagStyle(name)}>{name}</span>
);

const Icon = {
  thumb: (down) => (
    <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={down ? { transform: 'scaleY(-1)' } : undefined}>
      <path d="M7 11v8a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1v-7a1 1 0 0 1 1-1h3zm0 0 4-7.5A2 2 0 0 1 14.6 4.6L14 9h5a2 2 0 0 1 2 2.3l-1.2 7A2 2 0 0 1 17.8 20H7" />
    </svg>
  ),
  chat: <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round"><path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.4A8 8 0 1 1 21 12z" /></svg>,
  search: <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>,
  pin: <svg viewBox="0 0 24 24" width="13" height="13" fill="currentColor"><path d="M15 3l6 6-3 1-4 4 1 5-2 1-4-4-5 5-1-1 5-5-4-4 1-2 5 1 4-4z" /></svg>,
  image: <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round"><rect x="3" y="4" width="18" height="16" rx="2" /><circle cx="9" cy="10" r="2" /><path d="m21 17-5-5-9 8" /></svg>,
  forum: <svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round"><path d="M4 5h11a2 2 0 0 1 2 2v6a2 2 0 0 1-2 2H9l-4 3v-3H4a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2z" /><path d="M17 9h3a2 2 0 0 1 2 2v6a2 2 0 0 1-2 2h-1v3l-4-3h-4a2 2 0 0 1-2-2" /></svg>,
};

function Votes({ post, onVote, disabled }) {
  const total = post.likes + post.dislikes;
  const pct = total ? Math.round((post.likes / total) * 100) : 0;
  return (
    <div className="fc-votes" onClick={(e) => e.stopPropagation()} title={total ? `${pct}% curtiram` : undefined}>
      <button type="button" className={`fc-vote up ${post.myVote === 1 ? 'on' : ''}`} disabled={disabled} onClick={() => onVote(post, 1)} aria-label="Curtir">
        {Icon.thumb(false)} <b>{post.likes}</b>
      </button>
      <span className="fc-vote-sep" />
      <button type="button" className={`fc-vote down ${post.myVote === -1 ? 'on' : ''}`} disabled={disabled} onClick={() => onVote(post, -1)} aria-label="Não curtir">
        {Icon.thumb(true)} <b>{post.dislikes}</b>
      </button>
    </div>
  );
}

function Faces({ users }) {
  if (!users?.length) return null;
  return <span className="fc-faces">{users.map((u) => <UserAvatar key={u.id} user={u} size={20} />)}</span>;
}

function Composer({ channelId, knownTags, onDone, onCancel }) {
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [imageUrl, setImageUrl] = useState(null);
  const [tags, setTags] = useState([]);
  const [tagDraft, setTagDraft] = useState('');
  const [busy, setBusy] = useState(false);
  const [erro, setErro] = useState('');
  const fileRef = useRef(null);

  const addTag = (t) => {
    const v = String(t || '').trim().slice(0, 20);
    if (!v || tags.length >= 3 || tags.some((x) => x.toLowerCase() === v.toLowerCase())) return;
    setTags([...tags, v]); setTagDraft('');
  };
  const anexar = async (file) => {
    if (!file) return;
    setBusy(true); setErro('');
    try { setImageUrl((await uploadPostImage(file)).url); } catch (e) { setErro(e?.response?.data?.error || 'Não deu pra enviar a imagem.'); }
    setBusy(false);
  };
  const publicar = async (e) => {
    e.preventDefault();
    if (!title.trim()) return;
    setBusy(true); setErro('');
    try {
      const { data } = await api.post(`/forum/channels/${channelId}/posts`, { title, content, imageUrl, tags });
      onDone(data.post);
    } catch (err) { setErro(err?.response?.data?.error || 'Não deu pra publicar.'); setBusy(false); }
  };
  const sugestoes = knownTags.map((t) => t.name).filter((t) => !tags.includes(t)).slice(0, 8);

  return (
    <form className="fc-composer" onSubmit={publicar}>
      <div className="fc-composer-head">Nova discussão</div>
      <input className="fc-in-title" autoFocus maxLength={200} placeholder="Título do post" value={title} onChange={(e) => setTitle(e.target.value)} />
      <textarea rows={5} maxLength={4000} placeholder="Conte mais: contexto, dúvida, links… (opcional)" value={content} onChange={(e) => setContent(e.target.value)} />
      <div className="fc-tags-edit">
        {tags.map((t) => (
          <span key={t} className="fc-tag on" style={tagStyle(t)}>{t}<button type="button" onClick={() => setTags(tags.filter((x) => x !== t))} aria-label={`Tirar ${t}`}>×</button></span>
        ))}
        {tags.length < 3 && (
          <input
            className="fc-tag-in" maxLength={20} placeholder={tags.length ? 'Outra tag' : 'Tags (Enter pra adicionar)'}
            value={tagDraft} onChange={(e) => setTagDraft(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ',') { e.preventDefault(); addTag(tagDraft); } }}
          />
        )}
      </div>
      {tags.length < 3 && sugestoes.length > 0 && (
        <div className="fc-tag-sug">{sugestoes.map((t) => <Tag key={t} name={t} onClick={() => addTag(t)} />)}</div>
      )}
      {imageUrl && (
        <div className="fc-prev"><img src={imageUrl} alt="" /><button type="button" onClick={() => setImageUrl(null)} aria-label="Remover imagem">×</button></div>
      )}
      {erro && <div className="fc-erro">{erro}</div>}
      <div className="fc-composer-bar">
        <input ref={fileRef} type="file" accept="image/*" hidden onChange={(e) => { anexar(e.target.files?.[0]); e.target.value = ''; }} />
        <button type="button" className="fc-ghost" disabled={busy} onClick={() => fileRef.current?.click()}>{Icon.image} Imagem</button>
        <span style={{ flex: 1 }} />
        <button type="button" className="btn-link" onClick={onCancel}>Cancelar</button>
        <button type="submit" className="btn-primary" disabled={busy || !title.trim()}>{busy ? 'Enviando…' : 'Publicar'}</button>
      </div>
    </form>
  );
}

function PostDetail({ postId, canMod, canSend, meId, onBack, onVote, onDeleted, refreshKey }) {
  const [data, setData] = useState(null);
  const [reply, setReply] = useState('');
  const [busy, setBusy] = useState(false);
  const openProfile = useStore((s) => s.openProfile);

  const load = useCallback(() => {
    api.get(`/forum/posts/${postId}`).then((r) => setData(r.data)).catch(() => onBack());
  }, [postId, onBack]);
  useEffect(() => { load(); }, [load, refreshKey]);

  if (!data) return <div className="fc-detail"><div className="fc-skel fc-skel-big" /></div>;
  const { post, replies } = data;

  const responder = async (e) => {
    e.preventDefault();
    if (!reply.trim()) return;
    setBusy(true);
    try { await api.post(`/forum/posts/${postId}/replies`, { content: reply }); setReply(''); load(); } finally { setBusy(false); }
  };
  const apagar = async () => {
    if (!window.confirm('Apagar este post e todas as respostas?')) return;
    await api.delete(`/forum/posts/${postId}`); onDeleted(postId);
  };
  const apagarResp = async (id) => { await api.delete(`/forum/replies/${id}`); load(); };
  const fixar = async () => { await api.post(`/forum/posts/${postId}/pin`); load(); };
  const votar = async (p, v) => { const r = await onVote(p, v); if (r) setData((d) => ({ ...d, post: { ...d.post, ...r } })); };

  return (
    <div className="fc-detail">
      <button type="button" className="fc-back" onClick={onBack}>← Voltar aos posts</button>
      <article className={`fc-post-full ${post.pinnedAt ? 'pinned' : ''}`}>
        <header className="fc-op">
          <button type="button" className="fc-author" onClick={() => openProfile?.(post.author.id)}>
            <UserAvatar user={post.author} size={40} />
            <span><b>{nome(post.author)}</b><small>{quando(post.createdAt)}</small></span>
          </button>
          {post.pinnedAt && <span className="fc-pin">{Icon.pin} Fixado</span>}
        </header>
        {post.tags?.length > 0 && <div className="fc-tags">{post.tags.map((t) => <Tag key={t} name={t} />)}</div>}
        <h2>{post.title}</h2>
        {post.content && <div className="fc-body">{renderRichContent(post.content)}</div>}
        {post.imageUrl && <a href={post.imageUrl} target="_blank" rel="noreferrer"><img className="fc-img" src={post.imageUrl} alt="" /></a>}
        <div className="fc-actions">
          <Votes post={post} onVote={votar} disabled={!canSend} />
          <span className="fc-stat">{Icon.chat} {post.replyCount}</span>
          <span style={{ flex: 1 }} />
          {canMod && <button type="button" className="fc-ghost" onClick={fixar}>{Icon.pin} {post.pinnedAt ? 'Desafixar' : 'Fixar'}</button>}
          {(canMod || post.authorId === meId) && <button type="button" className="fc-ghost fc-danger" onClick={apagar}>Apagar</button>}
        </div>
      </article>

      <div className="fc-replies-head">{replies.length} {replies.length === 1 ? 'resposta' : 'respostas'}</div>
      <div className="fc-replies">
        {replies.length === 0 && <div className="fc-empty small">Ninguém respondeu ainda. Seja a primeira pessoa!</div>}
        {replies.map((r) => (
          <div key={r.id} className="fc-reply">
            <UserAvatar user={r.author} size={32} />
            <div className="fc-reply-main">
              <div className="fc-meta">
                <button type="button" className="fc-author" onClick={() => openProfile?.(r.author.id)}><b>{nome(r.author)}</b></button>
                {r.authorId === post.authorId && <span className="fc-op-badge">Autor</span>}
                <span>{quando(r.createdAt)}</span>
                {(canMod || r.authorId === meId) && <button type="button" className="fc-link-danger" onClick={() => apagarResp(r.id)}>Apagar</button>}
              </div>
              <div className="fc-body">{renderRichContent(r.content)}</div>
            </div>
          </div>
        ))}
      </div>

      {canSend && (
        <form className="fc-reply-form" onSubmit={responder}>
          <textarea rows={1} maxLength={2000} placeholder="Escreva uma resposta" value={reply} onChange={(e) => setReply(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) responder(e); }} />
          <button type="submit" className="btn-primary" disabled={busy || !reply.trim()}>Responder</button>
        </form>
      )}
    </div>
  );
}

export default function ForumChannelView({ channel }) {
  const { user } = useAuth();
  const { socket } = useSocket() || {};
  const roles = useStore((s) => s.roles);
  const members = useStore((s) => s.members);
  const [posts, setPosts] = useState(null);
  const [allTags, setAllTags] = useState([]);
  const [sort, setSort] = useState('active');
  const [tag, setTag] = useState('');
  const [q, setQ] = useState('');
  const [writing, setWriting] = useState(false);
  const [openId, setOpenId] = useState(null);
  const [tick, setTick] = useState(0);
  const [erro, setErro] = useState('');

  const myPerms = getMyCommunityPermissions(roles, members, user.id, user.platformRole);
  const canMod = hasPermission(myPerms, 'MANAGE_MESSAGES');
  const canSend = hasPermission(myPerms, 'SEND_MESSAGES');

  const load = useCallback(() => {
    api.get(`/forum/channels/${channel.id}/posts`, { params: { sort, q: q.trim() || undefined, tag: tag || undefined } })
      .then((r) => { setPosts(r.data.posts); if (r.data.tags) setAllTags(r.data.tags); setErro(''); })
      .catch((e) => setErro(e?.response?.data?.error || 'Não deu pra carregar o fórum.'));
  }, [channel.id, sort, q, tag]);

  useEffect(() => { const t = setTimeout(load, q ? 250 : 0); return () => clearTimeout(t); }, [load, q]);
  useEffect(() => { setOpenId(null); setWriting(false); setPosts(null); setTag(''); setAllTags([]); }, [channel.id]);

  // Tempo real: entra na sala do canal e recarrega quando alguém posta/vota/responde.
  useEffect(() => {
    if (!socket) return undefined;
    const join = () => socket.emit('channel:join', channel.id);
    join();
    const upd = (ev) => {
      if (ev?.channelId !== channel.id) return;
      if (ev.kind === 'vote') {
        setPosts((list) => list && list.map((p) => (p.id === ev.postId ? { ...p, likes: ev.likes, dislikes: ev.dislikes } : p)));
      } else load();
      setTick((t) => t + 1);
    };
    socket.on('connect', join);
    socket.on('forum:update', upd);
    return () => { socket.off('connect', join); socket.off('forum:update', upd); socket.emit('channel:leave', channel.id); };
  }, [socket, channel.id, load]);

  const vote = async (post, value) => {
    try {
      const { data } = await api.post(`/forum/posts/${post.id}/vote`, { value });
      setPosts((list) => list && list.map((p) => (p.id === post.id ? { ...p, ...data } : p)));
      return data;
    } catch { return null; }
  };
  const back = useCallback(() => setOpenId(null), []);
  const total = posts?.length || 0;

  if (openId) {
    return (
      <div className="forum-channel">
        <PostDetail
          postId={openId} canMod={canMod} canSend={canSend} meId={user.id} refreshKey={tick}
          onBack={back} onVote={vote}
          onDeleted={(id) => { setPosts((l) => l && l.filter((p) => p.id !== id)); setOpenId(null); }}
        />
      </div>
    );
  }

  return (
    <div className="forum-channel">
      <header className="fc-hero">
        <span className="fc-hero-ico">{Icon.forum}</span>
        <div className="fc-hero-txt">
          <h1>{channel.name}</h1>
          <p>{channel.topic || 'Cada assunto vira um post: pergunte, compartilhe e responda.'}</p>
        </div>
        {canSend && !writing && <button type="button" className="btn-primary fc-new" onClick={() => setWriting(true)}>+ Novo post</button>}
      </header>

      {writing && (
        <Composer channelId={channel.id} knownTags={allTags} onCancel={() => setWriting(false)}
          onDone={(p) => { setWriting(false); setPosts((l) => [p, ...(l || [])]); }} />
      )}

      <div className="fc-toolbar">
        <label className="fc-search">{Icon.search}<input placeholder="Buscar posts" value={q} onChange={(e) => setQ(e.target.value)} /></label>
        <div className="fc-sorts">
          {SORTS.map(([k, label]) => (
            <button type="button" key={k} className={sort === k ? 'on' : ''} onClick={() => setSort(k)}>{label}</button>
          ))}
        </div>
      </div>
      {allTags.length > 0 && (
        <div className="fc-tagbar">
          <button type="button" className={`fc-tag all ${!tag ? 'on' : ''}`} onClick={() => setTag('')}>Todas</button>
          {allTags.map((t) => <Tag key={t.name} name={t.name} on={tag === t.name} onClick={() => setTag(tag === t.name ? '' : t.name)} />)}
        </div>
      )}

      {erro && <div className="fc-erro">{erro}</div>}
      {!posts && !erro && <div className="fc-list">{[0, 1, 2].map((i) => <div key={i} className="fc-skel" />)}</div>}
      {posts && posts.length === 0 && (
        <div className="fc-empty">
          <span className="fc-empty-ico">{Icon.forum}</span>
          <b>{q || tag ? 'Nada encontrado' : 'Nenhum post ainda'}</b>
          <span>{q || tag ? 'Tente outra busca ou tag.' : 'Que tal começar a primeira discussão?'}</span>
        </div>
      )}
      {posts && posts.length > 0 && <div className="fc-count-line">{total} {total === 1 ? 'post' : 'posts'}{tag && <> em <Tag name={tag} /></>}</div>}
      <div className="fc-list">
        {posts?.map((p) => (
          <article key={p.id} className={`fc-card ${p.pinnedAt ? 'pinned' : ''}`} onClick={() => setOpenId(p.id)} tabIndex={0}
            onKeyDown={(e) => { if (e.key === 'Enter') setOpenId(p.id); }}>
            <div className="fc-card-main">
              {(p.pinnedAt || p.tags?.length > 0) && (
                <div className="fc-tags">
                  {p.pinnedAt && <span className="fc-pin">{Icon.pin} Fixado</span>}
                  {p.tags?.map((t) => <Tag key={t} name={t} />)}
                </div>
              )}
              <h3>{p.title}</h3>
              <div className="fc-meta">
                <UserAvatar user={p.author} size={18} /> <b>{nome(p.author)}{p.content ? ':' : ''}</b>
                {p.content && <span className="fc-snippet">{p.content.replace(/\s+/g, ' ').slice(0, 180)}</span>}
              </div>
              <div className="fc-foot">
                <Votes post={p} onVote={vote} disabled={!canSend} />
                <span className="fc-stat">{Icon.chat} {p.replyCount}</span>
                <Faces users={p.participants} />
                <span className="fc-time">{quando(p.lastActivityAt || p.createdAt)}</span>
              </div>
            </div>
            {p.imageUrl && <img className="fc-thumb" src={p.imageUrl} alt="" loading="lazy" />}
          </article>
        ))}
      </div>
    </div>
  );
}
