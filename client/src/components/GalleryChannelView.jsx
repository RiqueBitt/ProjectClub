import { useCallback, useEffect, useRef, useState } from 'react';
import { api } from '../api/client';
import { uploadPostImage } from '../api/endpoints';
import { useAuth } from '../context/AuthContext.jsx';
import { useSocket } from '../context/SocketContext.jsx';
import { useStore } from '../store/useStore';
import { getMyCommunityPermissions, hasPermission } from '../utils/permissions';
import { renderRichContent } from '../utils/richTextRender.jsx';
import UserAvatar from './UserAvatar.jsx';
import '../styles/gallery-channel.css';
import UiIcon from './UiIcon.jsx';

// Canal do tipo GALLERY: grade de álbuns (uma foto ou várias), curtidas,
// comentários e visualização em tela cheia. Servidor: routes/channelGallery.js.
const MAX_PHOTOS = 30;
const nome = (u) => u?.displayName || u?.username || 'Alguém';

function quando(iso) {
  const s = Math.max(1, Math.floor((Date.now() - new Date(iso).getTime()) / 1000));
  if (s < 60) return 'agora';
  if (s < 3600) return `${Math.floor(s / 60)} min`;
  if (s < 86400) return `${Math.floor(s / 3600)} h`;
  if (s < 86400 * 30) return `${Math.floor(s / 86400)} d`;
  return new Date(iso).toLocaleDateString('pt-BR');
}

const Heart = ({ on }) => (
  <svg viewBox="0 0 24 24" width="16" height="16" fill={on ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="2" strokeLinejoin="round">
    <path d="M12 20s-7-4.4-9.2-8.6C1.2 8.3 3.2 4.5 6.8 4.5c2 0 3.4 1.1 5.2 3 1.8-1.9 3.2-3 5.2-3 3.6 0 5.6 3.8 4 6.9C19 15.6 12 20 12 20z" />
  </svg>
);
const Stack = () => (
  <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2"><rect x="7" y="7" width="13" height="13" rx="2" /><path d="M4 16V6a2 2 0 0 1 2-2h10" /></svg>
);

const GalleryIcon = () => (
  <svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round"><rect x="3" y="3" width="18" height="18" rx="3" /><circle cx="8.5" cy="8.5" r="1.8" /><path d="m21 15-5-5L5 21" /></svg>
);
const Open = () => (
  <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M14 4h6v6M20 4l-9 9M19 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1h5" /></svg>
);

function Composer({ channelId, onDone, onCancel }) {
  const [photos, setPhotos] = useState([]); // { url?, preview, caption, status }
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [busy, setBusy] = useState(false);
  const [erro, setErro] = useState('');
  const [drag, setDrag] = useState(false);
  const fileRef = useRef(null);
  // Prévias "blob:" das fotos: soltas ao tirar a foto ou fechar o formulário.
  const previewsRef = useRef([]);
  useEffect(() => () => previewsRef.current.forEach((u) => URL.revokeObjectURL(u)), []);
  const blobUrl = (f) => { const u = URL.createObjectURL(f); previewsRef.current.push(u); return u; };
  const dropPhoto = (i) => setPhotos((x) => x.filter((p, j) => {
    if (j !== i) return true;
    URL.revokeObjectURL(p.preview);
    previewsRef.current = previewsRef.current.filter((u) => u !== p.preview);
    return false;
  }));

  const addFiles = async (files) => {
    const imgs = [...files].filter((f) => f.type.startsWith('image/')).slice(0, MAX_PHOTOS - photos.length);
    if (!imgs.length) return;
    const start = photos.length;
    setPhotos((p) => [...p, ...imgs.map((f) => ({ preview: blobUrl(f), caption: '', status: 'up' }))]);
    for (let i = 0; i < imgs.length; i += 1) {
      try {
        // eslint-disable-next-line no-await-in-loop
        const { url } = await uploadPostImage(imgs[i]);
        setPhotos((p) => p.map((x, j) => (j === start + i ? { ...x, url, status: 'ok' } : x)));
      } catch (e) {
        setPhotos((p) => p.map((x, j) => (j === start + i ? { ...x, status: 'err' } : x)));
        setErro(e?.response?.data?.error || 'Alguma foto não foi enviada.');
      }
    }
  };

  const enviando = photos.some((p) => p.status === 'up');
  const prontas = photos.filter((p) => p.status === 'ok');
  const publicar = async (e) => {
    e.preventDefault();
    if (!prontas.length || enviando) return;
    setBusy(true); setErro('');
    try {
      const { data } = await api.post(`/channel-gallery/channels/${channelId}/albums`, {
        title, description, photos: prontas.map((p) => ({ url: p.url, caption: p.caption })),
      });
      onDone(data.album);
    } catch (err) { setErro(err?.response?.data?.error || 'Não deu pra publicar.'); setBusy(false); }
  };
  const move = (i, d) => setPhotos((p) => {
    const j = i + d; if (j < 0 || j >= p.length) return p;
    const n = [...p]; [n[i], n[j]] = [n[j], n[i]]; return n;
  });

  return (
    <form className="gc-composer" onSubmit={publicar}>
      <div
        className={`gc-drop ${drag ? 'drag' : ''}`}
        onClick={() => fileRef.current?.click()}
        onDragOver={(e) => { e.preventDefault(); setDrag(true); }}
        onDragLeave={() => setDrag(false)}
        onDrop={(e) => { e.preventDefault(); setDrag(false); addFiles(e.dataTransfer.files); }}
      >
        <input ref={fileRef} type="file" accept="image/*" multiple hidden onChange={(e) => { addFiles(e.target.files); e.target.value = ''; }} />
        <b>Escolha ou arraste as fotos</b>
        <span>Uma foto ou várias (até {MAX_PHOTOS}) — com mais de uma vira um álbum.</span>
      </div>
      {photos.length > 0 && (
        <div className="gc-up-grid">
          {photos.map((p, i) => (
            <div key={p.preview} className={`gc-up ${p.status}`}>
              <img src={p.preview} alt="" />
              {i === 0 && <span className="gc-capa">Capa</span>}
              {p.status === 'up' && <span className="gc-up-st">Enviando…</span>}
              {p.status === 'err' && <span className="gc-up-st">Falhou</span>}
              <div className="gc-up-bar">
                <button type="button" onClick={() => move(i, -1)} disabled={i === 0} aria-label="Mover pra esquerda">‹</button>
                <button type="button" onClick={() => dropPhoto(i)} aria-label="Tirar foto">×</button>
                <button type="button" onClick={() => move(i, 1)} disabled={i === photos.length - 1} aria-label="Mover pra direita">›</button>
              </div>
              <input placeholder="Legenda" maxLength={300} value={p.caption} onChange={(e) => setPhotos((x) => x.map((y, j) => (j === i ? { ...y, caption: e.target.value } : y)))} />
            </div>
          ))}
        </div>
      )}
      <input className="gc-in" maxLength={120} placeholder={photos.length > 1 ? 'Nome do álbum (opcional)' : 'Título (opcional)'} value={title} onChange={(e) => setTitle(e.target.value)} />
      <textarea className="gc-in" rows={2} maxLength={2000} placeholder="Descrição (opcional)" value={description} onChange={(e) => setDescription(e.target.value)} />
      {erro && <div className="gc-erro">{erro}</div>}
      <div className="gc-bar">
        <span className="gc-muted">{prontas.length} foto(s) pronta(s)</span>
        <span style={{ flex: 1 }} />
        <button type="button" className="btn-link" onClick={onCancel}>Cancelar</button>
        <button type="submit" className="btn-primary" disabled={busy || enviando || !prontas.length}>{busy ? 'Publicando…' : 'Publicar'}</button>
      </div>
    </form>
  );
}

function Lightbox({ photos, index, onClose, onIndex }) {
  const stripRef = useRef(null);
  useEffect(() => {
    const k = (e) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowRight') onIndex(Math.min(photos.length - 1, index + 1));
      if (e.key === 'ArrowLeft') onIndex(Math.max(0, index - 1));
    };
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [index, photos.length, onClose, onIndex]);
  useEffect(() => {
    stripRef.current?.querySelector('.on')?.scrollIntoView?.({ block: 'nearest', inline: 'center', behavior: 'smooth' });
  }, [index]);
  const p = photos[index];
  if (!p) return null;
  return (
    <div className="gc-lightbox" onClick={onClose} role="dialog" aria-label="Foto em tela cheia">
      <div className="gc-lb-top" onClick={(e) => e.stopPropagation()}>
        {photos.length > 1 && <span className="gc-lb-count">{index + 1} / {photos.length}</span>}
        <span style={{ flex: 1 }} />
        <a className="gc-lb-btn" href={p.url} target="_blank" rel="noreferrer" aria-label="Abrir original"><Open /></a>
        <button type="button" className="gc-lb-btn" onClick={onClose} aria-label="Fechar">×</button>
      </div>
      {index > 0 && <button type="button" className="gc-lb-nav prev" onClick={(e) => { e.stopPropagation(); onIndex(index - 1); }} aria-label="Anterior">‹</button>}
      <figure onClick={(e) => e.stopPropagation()}>
        <img key={p.id || p.url} src={p.url} alt={p.caption || ''} />
        {(p.caption || photos.length > 1) && (
          <figcaption>{p.caption}{photos.length > 1 && <span className="gc-muted"> {index + 1} / {photos.length}</span>}</figcaption>
        )}
      </figure>
      {index < photos.length - 1 && <button type="button" className="gc-lb-nav next" onClick={(e) => { e.stopPropagation(); onIndex(index + 1); }} aria-label="Próxima">›</button>}
      {photos.length > 1 && (
        <div className="gc-lb-strip" ref={stripRef} onClick={(e) => e.stopPropagation()}>
          {photos.map((x, i) => (
            <button type="button" key={x.id || x.url} className={i === index ? 'on' : ''} onClick={() => onIndex(i)} aria-label={`Foto ${i + 1}`}>
              <img src={x.url} alt="" loading="lazy" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function AlbumView({ albumId, canMod, canSend, meId, onBack, onLike, onDeleted, refreshKey }) {
  const [data, setData] = useState(null);
  const [lb, setLb] = useState(null);
  const [comment, setComment] = useState('');
  const [busy, setBusy] = useState(false);
  const openProfile = useStore((s) => s.openProfile);

  const load = useCallback(() => {
    api.get(`/channel-gallery/albums/${albumId}`).then((r) => setData(r.data)).catch(() => onBack());
  }, [albumId, onBack]);
  useEffect(() => { load(); }, [load, refreshKey]);
  const closeLb = useCallback(() => setLb(null), []);

  if (!data) return <div className="gc-empty">Carregando…</div>;
  const { album, photos, comments } = data;
  const single = photos.length === 1;

  const comentar = async (e) => {
    e.preventDefault();
    if (!comment.trim()) return;
    setBusy(true);
    try { await api.post(`/channel-gallery/albums/${albumId}/comments`, { content: comment }); setComment(''); load(); } finally { setBusy(false); }
  };
  const apagar = async () => {
    if (!window.confirm(single ? 'Apagar esta foto?' : 'Apagar este álbum e todas as fotos dele?')) return;
    await api.delete(`/channel-gallery/albums/${albumId}`); onDeleted(albumId);
  };
  const curtir = async () => { const r = await onLike(album); if (r) setData((d) => ({ ...d, album: { ...d.album, ...r } })); };

  return (
    <div className="gc-album">
      <button type="button" className="gc-back" onClick={onBack}>← Voltar à galeria</button>
      <header className="gc-album-hero">
        <div className="gc-hero-bg" style={{ backgroundImage: `url("${album.coverUrl}")` }} />
        <div className="gc-hero-in">
          {!single && <span className="gc-kicker"><Stack /> Álbum · {photos.length} fotos</span>}
          {album.title && <h2 className="gc-title">{album.title}</h2>}
          {album.description && <div className="gc-desc">{renderRichContent(album.description)}</div>}
          <div className="gc-album-head">
            <button type="button" className="gc-author" onClick={() => openProfile?.(album.author.id)}>
              <UserAvatar user={album.author} size={38} />
              <span><b>{nome(album.author)}</b><small>{quando(album.createdAt)}</small></span>
            </button>
            <span style={{ flex: 1 }} />
            <button type="button" className={`gc-like big ${album.liked ? 'on' : ''}`} disabled={!canSend} onClick={curtir}><Heart on={album.liked} /> {album.likes}</button>
            {(canMod || album.authorId === meId) && <button type="button" className="gc-ghost gc-danger" onClick={apagar}>Apagar</button>}
          </div>
        </div>
      </header>

      <div className={single ? 'gc-single' : 'gc-photos'}>
        {photos.map((p, i) => (
          <button type="button" key={p.id} className="gc-photo" onClick={() => setLb(i)}>
            <img
              src={p.url} alt={p.caption || ''} loading="lazy"
              onLoad={(e) => { const { naturalWidth: w, naturalHeight: h } = e.currentTarget; if (w && h) e.currentTarget.parentElement.style.setProperty('--ar', (w / h).toFixed(3)); }}
            />
            {p.caption && !single && <span className="gc-cap">{p.caption}</span>}
          </button>
        ))}
      </div>
      {single && photos[0]?.caption && <div className="gc-muted gc-single-cap">{photos[0].caption}</div>}

      <section className="gc-comments">
        <h3>Comentários {comments.length > 0 && <span className="gc-muted">{comments.length}</span>}</h3>
        {canSend && (
          <form className="gc-comment-form" onSubmit={comentar}>
            <input maxLength={1000} placeholder="Escreva um comentário" value={comment} onChange={(e) => setComment(e.target.value)} />
            <button type="submit" className="btn-primary" disabled={busy || !comment.trim()}>Comentar</button>
          </form>
        )}
        {comments.length === 0 && <div className="gc-muted">Ninguém comentou ainda.</div>}
        {comments.map((c) => (
          <div key={c.id} className="gc-comment">
            <UserAvatar user={c.author} size={28} />
            <div>
              <div className="gc-c-meta"><b>{nome(c.author)}</b> <span className="gc-muted">{quando(c.createdAt)}</span>
                {(canMod || c.authorId === meId) && (
                  <button type="button" className="btn-link gc-danger gc-small" onClick={async () => { await api.delete(`/channel-gallery/comments/${c.id}`); load(); }}>Apagar</button>
                )}
              </div>
              <div className="gc-c-body">{renderRichContent(c.content)}</div>
            </div>
          </div>
        ))}
      </section>
      {lb !== null && <Lightbox photos={photos} index={lb} onClose={closeLb} onIndex={setLb} />}
    </div>
  );
}

export default function GalleryChannelView({ channel }) {
  const { user } = useAuth();
  const { socket } = useSocket() || {};
  const roles = useStore((s) => s.roles);
  const members = useStore((s) => s.members);
  const [albums, setAlbums] = useState(null);
  const [sort, setSort] = useState('new');
  const [kind, setKind] = useState('all');
  const [writing, setWriting] = useState(false);
  const [openId, setOpenId] = useState(null);
  const [tick, setTick] = useState(0);
  const [erro, setErro] = useState('');

  const myPerms = getMyCommunityPermissions(roles, members, user.id, user.platformRole);
  const canMod = hasPermission(myPerms, 'MANAGE_MESSAGES');
  const canSend = hasPermission(myPerms, 'SEND_MESSAGES');

  const load = useCallback(() => {
    api.get(`/channel-gallery/channels/${channel.id}/albums`, { params: { sort } })
      .then((r) => { setAlbums(r.data.albums); setErro(''); })
      .catch((e) => setErro(e?.response?.data?.error || 'Não deu pra carregar a galeria.'));
  }, [channel.id, sort]);
  useEffect(() => { load(); }, [load]);
  useEffect(() => { setOpenId(null); setWriting(false); setAlbums(null); }, [channel.id]);

  useEffect(() => {
    if (!socket) return undefined;
    const join = () => socket.emit('channel:join', channel.id);
    join();
    const upd = (ev) => {
      if (ev?.channelId !== channel.id) return;
      if (ev.kind === 'like') setAlbums((l) => l && l.map((a) => (a.id === ev.albumId ? { ...a, likes: ev.likes } : a)));
      else load();
      setTick((t) => t + 1);
    };
    socket.on('connect', join);
    socket.on('gallery:update', upd);
    return () => { socket.off('connect', join); socket.off('gallery:update', upd); socket.emit('channel:leave', channel.id); };
  }, [socket, channel.id, load]);

  const like = async (album) => {
    try {
      const { data } = await api.post(`/channel-gallery/albums/${album.id}/like`);
      setAlbums((l) => l && l.map((a) => (a.id === album.id ? { ...a, ...data } : a)));
      return data;
    } catch { return null; }
  };
  const back = useCallback(() => setOpenId(null), []);

  if (openId) {
    return (
      <div className="gallery-channel">
        <AlbumView
          albumId={openId} canMod={canMod} canSend={canSend} meId={user.id} refreshKey={tick}
          onBack={back} onLike={like}
          onDeleted={(id) => { setAlbums((l) => l && l.filter((a) => a.id !== id)); setOpenId(null); }}
        />
      </div>
    );
  }

  const lista = (albums || []).filter((a) => (kind === 'albums' ? a.photoCount > 1 : kind === 'single' ? a.photoCount <= 1 : true));
  const fotos = (albums || []).reduce((n, a) => n + (a.photoCount || 1), 0);

  return (
    <div className="gallery-channel">
      <header className="gc-hero">
        <span className="gc-hero-ico"><GalleryIcon /></span>
        <div className="gc-hero-txt">
          <h1>{channel.name}</h1>
          <p>{channel.topic || 'Fotos, artes e álbuns da comunidade.'}</p>
          {albums && albums.length > 0 && <span className="gc-stats">{albums.length} {albums.length === 1 ? 'publicação' : 'publicações'} · {fotos} {fotos === 1 ? 'foto' : 'fotos'}</span>}
        </div>
        {canSend && !writing && <button type="button" className="btn-primary gc-new" onClick={() => setWriting(true)}>+ Publicar fotos</button>}
      </header>
      {writing && (
        <Composer channelId={channel.id} onCancel={() => setWriting(false)}
          onDone={(a) => { setWriting(false); setAlbums((l) => [a, ...(l || [])]); }} />
      )}
      <div className="gc-top">
        <div className="gc-pills">
          {[['all', 'Tudo'], ['albums', 'Álbuns'], ['single', 'Fotos']].map(([k, label]) => (
            <button type="button" key={k} className={kind === k ? 'on' : ''} onClick={() => setKind(k)}>{label}</button>
          ))}
        </div>
        <span style={{ flex: 1 }} />
        <div className="gc-sorts">
          {[['new', 'Recentes'], ['top', 'Mais curtidos']].map(([k, label]) => (
            <button type="button" key={k} className={sort === k ? 'on' : ''} onClick={() => setSort(k)}>{label}</button>
          ))}
        </div>
      </div>
      {erro && <div className="gc-erro">{erro}</div>}
      {!albums && !erro && (
        <div className="gc-grid">{[220, 300, 180, 260, 320, 200, 240, 280].map((h, i) => <div key={i} className="gc-skel" style={{ height: h }} />)}</div>
      )}
      {albums && lista.length === 0 && (
        <div className="gc-empty">
          <span className="gc-empty-ico"><GalleryIcon /></span>
          <b>{albums.length ? 'Nada por aqui com esse filtro' : 'Nenhuma foto ainda'}</b>
          <span>{albums.length ? 'Troque o filtro lá em cima.' : 'Publique a primeira foto ou álbum!'}</span>
        </div>
      )}
      <div className="gc-grid">
        {lista.map((a) => (
          <article key={a.id} className={`gc-card ${a.photoCount > 1 ? 'is-album' : ''}`} onClick={() => setOpenId(a.id)} tabIndex={0}
            onKeyDown={(e) => { if (e.key === 'Enter') setOpenId(a.id); }}>
            <div className="gc-media">
              <img src={a.coverUrl} alt={a.title || ''} loading="lazy" />
              {a.photoCount > 1 && <span className="gc-count"><Stack /> {a.photoCount}</span>}
              <div className="gc-over">
                {a.title && <b className="gc-card-title">{a.title}</b>}
                {a.description && <span className="gc-card-desc">{a.description.slice(0, 90)}</span>}
              </div>
            </div>
            <div className="gc-card-meta">
              <UserAvatar user={a.author} size={22} /> <span className="gc-card-who">{nome(a.author)}</span>
              <span style={{ flex: 1 }} />
              {a.commentCount > 0 && <span className="gc-cc"><UiIcon name="message-circle" size={13} /> {a.commentCount}</span>}
              <button type="button" className={`gc-like small ${a.liked ? 'on' : ''}`} disabled={!canSend} onClick={(e) => { e.stopPropagation(); like(a); }} aria-label="Curtir">
                <Heart on={a.liked} /> {a.likes}
              </button>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
