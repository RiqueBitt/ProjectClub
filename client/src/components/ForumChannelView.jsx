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

// Canal do tipo FORUM: lista de posts (título, texto, imagem) com like e
// dislike, e cada post abre com as respostas. Servidor: server/src/routes/forum.js.
const SORTS = [['active', 'Em alta'], ['new', 'Novos'], ['top', 'Mais curtidos']];

function quando(iso) {
  const s = Math.max(1, Math.floor((Date.now() - new Date(iso).getTime()) / 1000));
  if (s < 60) return 'agora';
  if (s < 3600) return `${Math.floor(s / 60)} min`;
  if (s < 86400) return `${Math.floor(s / 3600)} h`;
  if (s < 86400 * 30) return `${Math.floor(s / 86400)} d`;
  return new Date(iso).toLocaleDateString('pt-BR');
}

const Thumb = ({ down }) => (
  <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={down ? { transform: 'scaleY(-1)' } : undefined}>
    <path d="M7 11v8a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1v-7a1 1 0 0 1 1-1h3zm0 0 4-7.5A2 2 0 0 1 14.6 4.6L14 9h5a2 2 0 0 1 2 2.3l-1.2 7A2 2 0 0 1 17.8 20H7" />
  </svg>
);

function Votes({ post, onVote, disabled }) {
  return (
    <div className="fc-votes" onClick={(e) => e.stopPropagation()}>
      <button type="button" className={`fc-vote up ${post.myVote === 1 ? 'on' : ''}`} disabled={disabled} onClick={() => onVote(post, 1)} title="Curtir">
        <Thumb /> <b>{post.likes}</b>
      </button>
      <button type="button" className={`fc-vote down ${post.myVote === -1 ? 'on' : ''}`} disabled={disabled} onClick={() => onVote(post, -1)} title="Não curtir">
        <Thumb down /> <b>{post.dislikes}</b>
      </button>
    </div>
  );
}

function Composer({ channelId, onDone, onCancel }) {
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [imageUrl, setImageUrl] = useState(null);
  const [busy, setBusy] = useState(false);
  const [erro, setErro] = useState('');
  const fileRef = useRef(null);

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
      const { data } = await api.post(`/forum/channels/${channelId}/posts`, { title, content, imageUrl });
      onDone(data.post);
    } catch (err) { setErro(err?.response?.data?.error || 'Não deu pra publicar.'); setBusy(false); }
  };

  return (
    <form className="fc-composer" onSubmit={publicar}>
      <input className="fc-in-title" autoFocus maxLength={200} placeholder="Título do post" value={title} onChange={(e) => setTitle(e.target.value)} />
      <textarea rows={5} maxLength={4000} placeholder="Escreva o que quiser compartilhar (opcional)" value={content} onChange={(e) => setContent(e.target.value)} />
      {imageUrl && (
        <div className="fc-prev"><img src={imageUrl} alt="" /><button type="button" onClick={() => setImageUrl(null)} aria-label="Remover imagem">×</button></div>
      )}
      {erro && <div className="fc-erro">{erro}</div>}
      <div className="fc-composer-bar">
        <input ref={fileRef} type="file" accept="image/*" hidden onChange={(e) => { anexar(e.target.files?.[0]); e.target.value = ''; }} />
        <button type="button" className="btn-secondary" disabled={busy} onClick={() => fileRef.current?.click()}>Imagem</button>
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

  if (!data) return <div className="fc-empty">Carregando…</div>;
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
      <article className="fc-post-full">
        <div className="fc-meta">
          <button type="button" className="fc-author" onClick={() => openProfile?.(post.author.id)}>
            <UserAvatar user={post.author} size={28} /> <b>{post.author.displayName || post.author.username}</b>
          </button>
          <span>· {quando(post.createdAt)}</span>
          {post.pinnedAt && <span className="fc-pin">Fixado</span>}
        </div>
        <h2>{post.title}</h2>
        {post.content && <div className="fc-body">{renderRichContent(post.content)}</div>}
        {post.imageUrl && <img className="fc-img" src={post.imageUrl} alt="" />}
        <div className="fc-actions">
          <Votes post={post} onVote={votar} disabled={!canSend} />
          <span className="fc-count">{post.replyCount} {post.replyCount === 1 ? 'resposta' : 'respostas'}</span>
          <span style={{ flex: 1 }} />
          {canMod && <button type="button" className="btn-link" onClick={fixar}>{post.pinnedAt ? 'Desafixar' : 'Fixar'}</button>}
          {(canMod || post.authorId === meId) && <button type="button" className="btn-link fc-danger" onClick={apagar}>Apagar</button>}
        </div>
      </article>

      {canSend && (
        <form className="fc-reply-form" onSubmit={responder}>
          <textarea rows={2} maxLength={2000} placeholder="Escreva uma resposta" value={reply} onChange={(e) => setReply(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) responder(e); }} />
          <button type="submit" className="btn-primary" disabled={busy || !reply.trim()}>Responder</button>
        </form>
      )}

      <div className="fc-replies">
        {replies.length === 0 && <div className="fc-empty">Ninguém respondeu ainda.</div>}
        {replies.map((r) => (
          <div key={r.id} className="fc-reply">
            <UserAvatar user={r.author} size={30} />
            <div className="fc-reply-main">
              <div className="fc-meta">
                <button type="button" className="fc-author" onClick={() => openProfile?.(r.author.id)}><b>{r.author.displayName || r.author.username}</b></button>
                <span>· {quando(r.createdAt)}</span>
                {(canMod || r.authorId === meId) && <button type="button" className="btn-link fc-danger fc-small" onClick={() => apagarResp(r.id)}>Apagar</button>}
              </div>
              <div className="fc-body">{renderRichContent(r.content)}</div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function ForumChannelView({ channel }) {
  const { user } = useAuth();
  const { socket } = useSocket() || {};
  const roles = useStore((s) => s.roles);
  const members = useStore((s) => s.members);
  const [posts, setPosts] = useState(null);
  const [sort, setSort] = useState('active');
  const [q, setQ] = useState('');
  const [writing, setWriting] = useState(false);
  const [openId, setOpenId] = useState(null);
  const [tick, setTick] = useState(0);
  const [erro, setErro] = useState('');

  const myPerms = getMyCommunityPermissions(roles, members, user.id, user.platformRole);
  const canMod = hasPermission(myPerms, 'MANAGE_MESSAGES');
  const canSend = hasPermission(myPerms, 'SEND_MESSAGES');

  const load = useCallback(() => {
    api.get(`/forum/channels/${channel.id}/posts`, { params: { sort, q: q.trim() || undefined } })
      .then((r) => { setPosts(r.data.posts); setErro(''); })
      .catch((e) => setErro(e?.response?.data?.error || 'Não deu pra carregar o fórum.'));
  }, [channel.id, sort, q]);

  useEffect(() => { const t = setTimeout(load, q ? 250 : 0); return () => clearTimeout(t); }, [load, q]);
  useEffect(() => { setOpenId(null); setWriting(false); setPosts(null); }, [channel.id]);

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

  return (
    <div className="forum-channel">
      {openId ? (
        <PostDetail
          postId={openId} canMod={canMod} canSend={canSend} meId={user.id} refreshKey={tick}
          onBack={back} onVote={vote}
          onDeleted={(id) => { setPosts((l) => l && l.filter((p) => p.id !== id)); setOpenId(null); }}
        />
      ) : (
        <>
          <div className="fc-top">
            <div className="fc-sorts">
              {SORTS.map(([k, label]) => (
                <button type="button" key={k} className={sort === k ? 'on' : ''} onClick={() => setSort(k)}>{label}</button>
              ))}
            </div>
            <input className="fc-search" placeholder="Buscar posts" value={q} onChange={(e) => setQ(e.target.value)} />
            {canSend && !writing && <button type="button" className="btn-primary" onClick={() => setWriting(true)}>+ Novo post</button>}
          </div>
          {channel.topic && <div className="fc-topic">{channel.topic}</div>}
          {writing && (
            <Composer channelId={channel.id} onCancel={() => setWriting(false)}
              onDone={(p) => { setWriting(false); setPosts((l) => [p, ...(l || [])]); }} />
          )}
          {erro && <div className="fc-erro">{erro}</div>}
          {!posts && !erro && <div className="fc-empty">Carregando…</div>}
          {posts && posts.length === 0 && (
            <div className="fc-empty">{q ? 'Nenhum post com esse título.' : 'Nenhum post ainda. Que tal começar a conversa?'}</div>
          )}
          <div className="fc-list">
            {posts?.map((p) => (
              <article key={p.id} className="fc-card" onClick={() => setOpenId(p.id)}>
                <Votes post={p} onVote={vote} disabled={!canSend} />
                <div className="fc-card-main">
                  <div className="fc-meta">
                    <UserAvatar user={p.author} size={18} /> <b>{p.author.displayName || p.author.username}</b>
                    <span>· {quando(p.createdAt)}</span>
                    {p.pinnedAt && <span className="fc-pin">Fixado</span>}
                  </div>
                  <h3>{p.title}</h3>
                  {p.content && <p className="fc-snippet">{p.content.slice(0, 220)}</p>}
                  <div className="fc-count">{p.replyCount} {p.replyCount === 1 ? 'resposta' : 'respostas'}</div>
                </div>
                {p.imageUrl && <img className="fc-thumb" src={p.imageUrl} alt="" loading="lazy" />}
              </article>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
