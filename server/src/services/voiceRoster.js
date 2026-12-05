// Lista de quem está em cada call (evento voice:roster): pra quem ela vai e
// quando alguém que não está mais na chamada deve sair dela. Só regras, sem
// socket nem Redis — quem liga tudo é sockets/index.js.
//
// BUG CORRIGIDO ("saí da call e continuo aparecendo nela, com o tempo
// contando"), parte da lista:
//   1. Canal de voz restrito (privado, com permissão própria ou de uma
//      instância): a lista só ia pra quem estava DENTRO da chamada. Quem
//      saía já tinha deixado a sala do socket e nunca recebia a lista sem
//      ele — ficava se vendo na call pra sempre. E quem podia ver o canal
//      recebia o retrato ao conectar, mas nenhuma atualização depois.
//      Agora vai pra quem está na chamada, pra quem pode VER o canal e pra
//      quem acabou de sair.
//   2. Mesa/chamada cuja lista só vai pra quem está dentro: quem saiu também
//      recebe a última lista.

// Salas do socket.io que recebem a lista de um canal.
//   baseTarget     sala normal do canal ('community', 'clan:x', 'conversation:x', 'voice:x'…)
//   restricted     canal restrito: nada de mandar pra comunidade inteira
//   inCallUserIds  quem está na chamada agora
//   onlineUserIds  quem está conectado (só usado em canal restrito)
//   canView        async (userId) => pode ver o canal?
//   alsoUserIds    recebem de qualquer jeito (quem acabou de sair)
async function rosterAudience({ channelId, baseTarget, restricted = false, inCallUserIds = [], onlineUserIds = [], canView = async () => false, alsoUserIds = [] } = {}) {
  const rooms = new Set();
  const addUser = (id) => { if (id) rooms.add(`user:${id}`); };
  if (!restricted) {
    rooms.add(baseTarget);
  } else {
    rooms.add(`voice:${channelId}`);
    const inCall = new Set(inCallUserIds.map(String));
    const online = [...new Set(onlineUserIds.map(String))];
    const allowed = await Promise.all(online.map(async (uid) => {
      if (inCall.has(uid)) return true;
      try { return !!(await canView(uid)); } catch { return false; }
    }));
    online.forEach((uid, i) => { if (allowed[i]) addUser(uid); });
  }
  alsoUserIds.forEach(addUser);
  return [...rooms];
}

// "Pode ver o canal?" guardado por pouco tempo: a lista de um canal restrito
// sai a cada entrada/saída/mudo, e a resposta é a mesma pra mesma pessoa.
function createViewCache({ check, ttlMs = 30000, now = Date.now, max = 5000 } = {}) {
  const cache = new Map(); // `${channelId}|${userId}` -> { at, ok }
  return async function canView(userId, channelId) {
    const key = `${channelId}|${userId}`;
    const hit = cache.get(key);
    if (hit && now() - hit.at < ttlMs) return hit.ok;
    let ok = false;
    try { ok = !!(await check(userId, channelId)); } catch { ok = false; }
    if (cache.size >= max) cache.clear();
    cache.set(key, { at: now(), ok });
    return ok;
  };
}

// Varredura de quem está na lista com a conexão viva mas SEM mídia: o
// servidor de mídia é quem sabe se a pessoa está mesmo na chamada. Só tira
// depois de `strikesToDrop` respostas "não está" seguidas (a varredura roda
// a cada 30s) e nunca nos primeiros `minAgeMs` da entrada (a mídia ainda
// pode estar conectando). "Não sei" (servidor de mídia fora/antigo) zera a
// contagem: sem certeza, ninguém sai.
function createNoMediaTracker({ strikesToDrop = 3, minAgeMs = 60000, now = Date.now, max = 5000 } = {}) {
  const strikes = new Map(); // `${userId}|${channelId}` -> nº de "não está" seguidos
  return {
    // mediaAlive: true | false | null (não deu pra saber). Devolve true quando é pra tirar.
    observe({ userId, channelId, joinedAt, mediaAlive }) {
      const key = `${userId}|${channelId}`;
      if (mediaAlive !== false || (joinedAt && now() - Number(joinedAt) < minAgeMs)) { strikes.delete(key); return false; }
      const n = (strikes.get(key) || 0) + 1;
      if (n >= strikesToDrop) { strikes.delete(key); return true; }
      if (strikes.size >= max) strikes.clear();
      strikes.set(key, n);
      return false;
    },
    forget(userId, channelId) { strikes.delete(`${userId}|${channelId}`); },
    size() { return strikes.size; },
  };
}

module.exports = { rosterAudience, createViewCache, createNoMediaTracker };
