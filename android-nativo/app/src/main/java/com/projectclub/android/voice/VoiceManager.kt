package com.projectclub.android.voice

import android.Manifest
import android.content.Context
import android.content.pm.PackageManager
import android.media.projection.MediaProjection
import android.os.Handler
import android.os.Looper
import android.util.Log
import android.view.SurfaceView
import androidx.core.content.ContextCompat
import com.projectclub.android.data.Repository
import com.projectclub.android.data.VoiceJoinResponse
import com.projectclub.android.net.ApiException
import com.projectclub.android.net.isTransientServer
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.Job
import kotlinx.coroutines.delay
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.isActive
import kotlinx.coroutines.launch
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.JsonPrimitive
import org.json.JSONObject

enum class CallStatus { Idle, Connecting, Connected, Reconnecting }

data class CallState(
    val channelName: String? = null,
    val title: String = "",
    val status: CallStatus = CallStatus.Idle,
    val muted: Boolean = false,
    val deafened: Boolean = false,
    val speakerOn: Boolean = true,
    val sharingScreen: Boolean = false,
    /** userIds falando agora ("me" = você). */
    val speaking: Set<String> = emptySet(),
    /** userIds com vídeo (tela compartilhada) chegando. */
    val remoteVideo: Set<String> = emptySet(),
    val error: String? = null,
    val provider: String? = null,
    /** Reações flutuando agora (somem sozinhas em ~3 s). */
    val reactions: List<CallReaction> = emptyList(),
    /** Entrou sem permissão de microfone: só ouve (desmutar pede a permissão). */
    val listenOnly: Boolean = false,
    /** Silenciado/ensurdecido pela MODERAÇÃO (servidor) — separado do seu próprio mudo. */
    val serverMuted: Boolean = false,
    val serverDeafened: Boolean = false,
    /** Apertar para falar: microfone só abre enquanto segura o botão. */
    val pushToTalk: Boolean = false,
    val pttHeld: Boolean = false,
    /** Baú da call aberto agora (quem tocar primeiro leva moedas). */
    val chest: CallChest? = null,
    /** Último baú aberto ("Fulano abriu o baú: +25"), some sozinho. */
    val chestResult: CallChestResult? = null,
    /** Gorjetas que acabaram de acontecer na call (somem sozinhas). */
    val tips: List<CallTip> = emptyList(),
    /** Duelo de dados esperando resposta e o último resultado. */
    val duel: CallDuel? = null,
    val duelResult: CallDuelResult? = null,
)

data class CallDuel(val id: String, val fromId: String, val fromName: String, val toId: String, val toName: String, val stake: Int, val expiresAt: Long)
data class CallDuelResult(val fromId: String, val fromName: String, val toId: String, val toName: String, val fromRoll: Int, val toRoll: Int, val winnerId: String?, val stake: Int)

data class CallTip(val id: Long, val fromId: String?, val fromName: String, val toId: String?, val toName: String, val amount: Int)

data class CallChest(val id: String, val expiresAt: Long)
data class CallChestResult(val userId: String?, val name: String, val coins: Int, val gems: Int)

data class CallReaction(val id: Long, val userId: String, val emoji: String)

/** Os mesmos emojis rápidos do PC (o servidor só aceita estes). */
val QUICK_REACTIONS = listOf("👍", "❤️", "😂", "🎉", "😮")

/**
 * Chamadas de voz. O app usa SÓ o servidor de mídia PRÓPRIO do Project Club
 * (mediasoup no VPS, ver MediasoupEngine): /api/voice/join devolve as
 * credenciais dele.
 * - Canal = o mesmo channelName do servidor (id do canal, "dm:<id>"...).
 * - Usuário = o id do usuário (string), igual ao site.
 * - Compartilhar tela = trilha de tela publicada no mesmo usuário; o roster
 *   do servidor (voice:state { screenSharing }) diz quem está compartilhando.
 *
 * Falhas: se o servidor de mídia não conectar (ou cair e não voltar), o app
 * tenta de novo sozinho com espera crescente (credencial nova a cada vez),
 * mostrando "reconectando"; esgotadas as tentativas, sai da call com uma
 * mensagem clara.
 *
 * Toda a lógica de estado roda na thread principal.
 */
class VoiceManager(context: Context, private val repo: Repository, private val scope: CoroutineScope) {
    /** Contexto da APLICAÇÃO (a call vive mais que qualquer tela). */
    private val appContext: Context = context.applicationContext ?: context

    private val _state = MutableStateFlow(CallState())
    val state: StateFlow<CallState> = _state

    /** Servidor de mídia PRÓPRIO (VPS do Project Club). */
    private var own: MediasoupEngine? = null
    private val usingOwn get() = _state.value.provider == PROVIDER_OWN
    private val audio = CallAudio(
        appContext,
        onRouteChanged = { speaker -> _state.update { it.copy(speakerOn = speaker) } },
        // Ligação do telefone (perdeu o foco de áudio): muta e volta depois.
        onInterrupted = { on -> main.post { onAudioInterrupted(on) } },
    )

    /** Mudo/ensurdecido valem entre canais (igual ao Discord) — guardados aqui. */
    private var keepMuted = false
    private var keepDeafened = false
    /** Mudo forçado pelo palco (plateia): não conta como "meu" mudo. */
    private var roleMuted = false
    /** Ligação do telefone em andamento: o mic da call fica mutado. */
    private var interrupted = false
    /** "Mover para…" de um moderador chegou (o servidor de mídia nos tira da sala antiga). */
    private var forceMoveAt = 0L
    /** Fala local (null = ainda sem medida: vale o detector do servidor). */
    private var localMe: Boolean? = null

    private var projection: MediaProjection? = null
    private var syncJob: Job? = null
    private var connectJob: Job? = null
    private var watchdog: Job? = null
    private val main = Handler(Looper.getMainLooper())

    /** Cada call (e cada saída) muda a sessão: o que chega atrasado de uma call antiga é ignorado. */
    @Volatile private var session = 0
    /** Falhas seguidas do servidor de mídia nesta call (zera quando conecta). */
    private var ownFailures = 0

    private val ownEvents = object : MediasoupEngine.Events {
        private fun on(block: (Int) -> Unit) {
            main.post { if (usingOwn && _state.value.channelName != null) block(session) }
        }
        override fun onConnected() = on { onMediaConnected(it, PROVIDER_OWN) }
        override fun onReconnecting(attempt: Int) = on { s ->
            _state.update { it.copy(status = CallStatus.Reconnecting) }
            // Manda pra equipe o motivo (últimas linhas da caixa-preta da voz).
            repo.report("voz:reconectando", IllegalStateException("reconectando (tentativa $attempt)\n${VoiceTrace.dump(12)}"))
            // Rede de segurança: se a reconexão do próprio engine travar, conta como falha e recomeça.
            armWatchdog(s, PROVIDER_OWN, OWN_RECONNECT_TIMEOUT_MS)
        }
        override fun onReconnected() = on { onMediaConnected(it, PROVIDER_OWN) }
        override fun onGaveUp(message: String, providerBroken: Boolean) = on { s ->
            if (providerBroken) providerFailed(s, PROVIDER_OWN, message) else retryProvider(s)
        }
        override fun onReplaced() = on { replacedElsewhere() }
        override fun onLeft(reason: String) = on { s ->
            when (reason) {
                // Movido por um moderador: o voice:force-move troca de canal. Se não vier, sai.
                "moved" -> main.postDelayed({
                    if (session == s && System.currentTimeMillis() - forceMoveAt > 8_000) leave(notifyServer = false)
                }, 3_000)
                "missed" -> { leave(notifyServer = false); _state.update { it.copy(error = "Ninguém atendeu a chamada.") } }
                else -> { leave(notifyServer = false); _state.update { it.copy(error = "Você foi desconectado da chamada por um moderador.") } }
            }
        }
        override fun onServerState(serverMuted: Boolean, serverDeafened: Boolean, canSpeak: Boolean) = on { applyServerMod(serverMuted, serverDeafened) }
        override fun onLocalSpeaking(speaking: Boolean) = on {
            localMe = speaking
            val ch = _state.value.channelName ?: return@on
            // Os outros veem o anel verde na hora (o servidor limita a ~4/s).
            repo.realtime.emit("voice:speaking", JSONObject().put("channelId", ch).put("speaking", speaking))
            val next = if (speaking) _state.value.speaking + "me" else _state.value.speaking - "me"
            if (next != _state.value.speaking) _state.update { it.copy(speaking = next) }
        }
        override fun onWarning(message: String) = on { _state.update { st -> st.copy(error = message) } }
        override fun onScreenStopped() = on { screenStoppedByEngine() }
        override fun onSpeaking(userIds: Set<String>) = on {
            // O MEU anel vem do microfone (instantâneo); o do servidor só vale sem medida local.
            val me = localMe ?: ("me" in userIds)
            val merged = (userIds - "me") + (if (me) setOf("me") else emptySet())
            if (merged != _state.value.speaking) _state.update { it.copy(speaking = merged) }
        }
        override fun onRemoteVideo(userIds: Set<String>) = on { _state.update { it.copy(remoteVideo = userIds) } }
    }

    init {
        // Servidor confirmou a entrada: manda o estado real (mudo, tela...).
        scope.launch {
            repo.realtime.events.collect { e ->
                val ch = _state.value.channelName ?: return@collect
                when (e.name) {
                    "voice:joined" -> if (e.data.toString().contains(ch)) { sendState(); fetchChest(ch) }
                    "voice:kicked-by-other-device" -> if (e.data.toString().contains(ch)) main.post { replacedElsewhere() }
                    // O servidor não me acha na sala (caí e a tolerância passou): entra de novo.
                    "voice:not-in-room" -> if (e.data.toString().contains(ch) && _state.value.status == CallStatus.Connected) {
                        repo.realtime.emit("voice:join", JSONObject().put("channelId", ch))
                    }
                    // Palco: plateia muta (o servidor de mídia também não deixa falar).
                    "voice:role-update" -> {
                        val o = e.data as? JsonObject ?: return@collect
                        fun f(k: String) = (o[k] as? JsonPrimitive)?.content
                        if (f("channelId") != ch || f("userId") != repo.me.value?.id) return@collect
                        main.post { onRoleUpdate(f("role") == "audience") }
                    }
                    // Moderação do servidor (Silenciar/Ensurdecer no servidor).
                    "voice:server-state" -> {
                        val o = e.data as? JsonObject ?: return@collect
                        fun f(k: String) = (o[k] as? JsonPrimitive)?.content
                        if (f("channelId") != ch) return@collect
                        main.post { applyServerMod(f("serverMuted") == "true", f("serverDeafened") == "true") }
                    }
                    // "Mover para…": troca de canal sozinho.
                    "voice:force-move" -> {
                        val o = e.data as? JsonObject ?: return@collect
                        fun f(k: String) = (o[k] as? JsonPrimitive)?.content
                        val to = f("channelId") ?: return@collect
                        val from = f("fromChannelId")
                        if (from != null && from != ch) return@collect
                        main.post { forceMove(to) }
                    }
                    "voice:force-disconnect" -> if (e.data.toString().contains(ch)) main.post {
                        leave(notifyServer = false)
                        _state.update { it.copy(error = "Você foi desconectado da chamada por um moderador.") }
                    }
                    "soundboard:play" -> {
                        val o = e.data as? JsonObject ?: return@collect
                        if ((o["channelId"] as? JsonPrimitive)?.content != ch) return@collect
                        val url = ((o["sound"] as? JsonObject)?.get("url") as? JsonPrimitive)?.content ?: return@collect
                        main.post { onSoundboardPlay(url) }
                    }
                    "voice:chest" -> {
                        val o = e.data as? JsonObject ?: return@collect
                        fun f(k: String) = (o[k] as? JsonPrimitive)?.content
                        if (f("channelId") != ch) return@collect
                        val c = CallChest(f("id") ?: return@collect, f("expiresAt")?.toLongOrNull() ?: return@collect)
                        _state.update { it.copy(chest = c, chestResult = null) }
                    }
                    "voice:chest-gone" -> {
                        val o = e.data as? JsonObject ?: return@collect
                        val id = (o["id"] as? JsonPrimitive)?.content
                        _state.update { if (it.chest?.id == id) it.copy(chest = null) else it }
                    }
                    "voice:chest-claimed" -> {
                        val o = e.data as? JsonObject ?: return@collect
                        fun f(k: String) = (o[k] as? JsonPrimitive)?.content
                        if (f("channelId") != ch) return@collect
                        val u = o["user"] as? JsonObject
                        fun uf(k: String) = (u?.get(k) as? JsonPrimitive)?.content
                        val res = CallChestResult(
                            uf("id"), uf("displayName") ?: uf("username") ?: "Alguém",
                            f("coins")?.toIntOrNull() ?: 0, f("gems")?.toIntOrNull() ?: 0,
                        )
                        _state.update { it.copy(chest = if (it.chest?.id == f("id")) null else it.chest, chestResult = res) }
                        main.postDelayed({ _state.update { st -> if (st.chestResult === res) st.copy(chestResult = null) else st } }, 4500)
                    }
                    "voice:duel" -> {
                        val o = e.data as? JsonObject ?: return@collect
                        fun f(k: String) = (o[k] as? JsonPrimitive)?.content
                        fun u(k: String, g: String) = ((o[k] as? JsonObject)?.get(g) as? JsonPrimitive)?.content
                        if (f("channelId") != ch) return@collect
                        val d = CallDuel(
                            f("id") ?: return@collect, f("fromId") ?: return@collect, u("from", "displayName") ?: "Alguém",
                            f("toId") ?: return@collect, u("to", "displayName") ?: "alguém",
                            f("stake")?.toIntOrNull() ?: 0, f("expiresAt")?.toLongOrNull() ?: 0L,
                        )
                        _state.update { it.copy(duel = d) }
                    }
                    "voice:duel-gone" -> {
                        val o = e.data as? JsonObject ?: return@collect
                        val id = (o["id"] as? JsonPrimitive)?.content
                        _state.update { if (it.duel?.id == id) it.copy(duel = null) else it }
                    }
                    "voice:duel-result" -> {
                        val o = e.data as? JsonObject ?: return@collect
                        fun f(k: String) = (o[k] as? JsonPrimitive)?.content
                        fun u(k: String, g: String) = ((o[k] as? JsonObject)?.get(g) as? JsonPrimitive)?.content
                        if (f("channelId") != ch) return@collect
                        val fromId = u("from", "id") ?: return@collect
                        val toId = u("to", "id") ?: return@collect
                        val rolls = o["rolls"] as? JsonObject
                        val r = CallDuelResult(
                            fromId, u("from", "displayName") ?: "Alguém", toId, u("to", "displayName") ?: "alguém",
                            (rolls?.get(fromId) as? JsonPrimitive)?.content?.toIntOrNull() ?: 0,
                            (rolls?.get(toId) as? JsonPrimitive)?.content?.toIntOrNull() ?: 0,
                            f("winnerId")?.takeIf { it != "null" }, f("stake")?.toIntOrNull() ?: 0,
                        )
                        _state.update { it.copy(duel = if (it.duel?.id == f("id")) null else it.duel, duelResult = r) }
                        main.postDelayed({ _state.update { st -> if (st.duelResult === r) st.copy(duelResult = null) else st } }, 6000)
                    }
                    "voice:tip" -> {
                        val o = e.data as? JsonObject ?: return@collect
                        if ((o["channelId"] as? JsonPrimitive)?.content != ch) return@collect
                        fun u(k: String, f: String) = ((o[k] as? JsonObject)?.get(f) as? JsonPrimitive)?.content
                        val t = CallTip(
                            System.nanoTime(), u("from", "id"), u("from", "displayName") ?: u("from", "username") ?: "Alguém",
                            u("to", "id"), u("to", "displayName") ?: u("to", "username") ?: "alguém",
                            (o["amount"] as? JsonPrimitive)?.content?.toIntOrNull() ?: 0,
                        )
                        _state.update { it.copy(tips = (it.tips + t).takeLast(3)) }
                        main.postDelayed({ _state.update { st -> st.copy(tips = st.tips.filter { it.id != t.id }) } }, 4000)
                    }
                    "voice:reaction" -> {
                        val o = e.data as? JsonObject ?: return@collect
                        fun f(k: String) = (o[k] as? JsonPrimitive)?.content
                        if (f("channelId") != ch) return@collect
                        val r = CallReaction(System.nanoTime(), f("userId") ?: return@collect, f("emoji") ?: return@collect)
                        _state.update { it.copy(reactions = (it.reactions + r).takeLast(12)) }
                        main.postDelayed({ _state.update { st -> st.copy(reactions = st.reactions.filter { it.id != r.id }) } }, 3200)
                    }
                }
            }
        }
        scope.launch {
            repo.realtime.connected.collect { up ->
                val ch = _state.value.channelName
                if (up && ch != null && _state.value.status == CallStatus.Connected) {
                    repo.realtime.emit("voice:join", JSONObject().put("channelId", ch))
                }
            }
        }
    }

    // ---------------- entrar ----------------

    /** Entra numa call (canal de voz ou "dm:<conversa>"). [listenOnly] = sem permissão de microfone. */
    fun start(channelName: String, title: String, listenOnly: Boolean = false) {
        main.post { join(channelName, title, listenOnly) }
    }

    private fun join(channelName: String, title: String, listenOnly: Boolean) {
        val cur = _state.value
        if (cur.channelName == channelName && cur.status != CallStatus.Idle) return
        if (cur.channelName != null) leave()
        val s = ++session
        ownFailures = 0
        localMe = null
        // Mudo/ensurdecido continuam valendo no canal novo (startMuted = muted || deafened).
        _state.value = CallState(
            channelName = channelName, title = title, status = CallStatus.Connecting, listenOnly = listenOnly,
            muted = listenOnly || keepMuted, deafened = keepDeafened,
            pushToTalk = prefs.pushToTalk, pttHeld = false,
        )
        startService(title)
        connectJob?.cancel()
        connectJob = scope.launch(Dispatchers.Main.immediate) { connect(s) }
    }

    private fun hasMic() = ContextCompat.checkSelfPermission(appContext, Manifest.permission.RECORD_AUDIO) == PackageManager.PERMISSION_GRANTED

    private fun startService(title: String) {
        // Começar o serviço com o app em segundo plano pode ser recusado (Android 12+): a call segue igual.
        runCatching { CallService.start(appContext, title) }.onFailure { Log.w(TAG, "serviço da chamada", it) }
    }

    /**
     * Pergunta ao servidor as credenciais do servidor de mídia e entra.
     * - Erro de rede ou deploy (502/503/504): espera e tenta de novo, sem
     *   mensagem assustadora.
     * - O servidor de mídia não conectou: tenta de novo com espera crescente
     *   (OWN_RETRY_DELAYS_MS); esgotou, sai com uma mensagem clara.
     */
    private suspend fun connect(s: Int) {
        var netTries = 0
        while (session == s) {
            val ch = _state.value.channelName ?: return
            if (ownFailures > 0) {
                if (ownFailures > OWN_RETRY_DELAYS_MS.size) { fail(s, OWN_DOWN_MESSAGE); return }
                if (_state.value.status != CallStatus.Connecting) _state.update { it.copy(status = CallStatus.Reconnecting) }
                delay(OWN_RETRY_DELAYS_MS[ownFailures - 1])
                if (session != s) return
            }
            val res = try {
                repo.voiceJoin(ch)
            } catch (e: CancellationException) {
                throw e
            } catch (e: Exception) {
                if (session != s) return
                if (e is ApiException && !e.isTransientServer() && e.status in 400..499 && e.status != 429) {
                    // Sem permissão, canal não existe...: não adianta insistir.
                    fail(s, e.message ?: "Não deu pra entrar na chamada."); return
                }
                netTries++
                if (netTries > JOIN_RETRY_DELAYS_MS.size) { fail(s, "Sem conexão com o servidor de voz. Tente de novo em instantes."); return }
                if (_state.value.status != CallStatus.Connecting) _state.update { it.copy(status = CallStatus.Reconnecting) }
                delay(JOIN_RETRY_DELAYS_MS[netTries - 1])
                continue
            }
            if (session != s) return
            netTries = 0
            if (startOwn(s, res)) return
            // Credenciais inválidas: já contou a falha — tenta de novo depois da espera.
        }
    }

    /** Sobe a mídia no servidor próprio. false = credenciais inválidas (conta como falha). */
    private fun startOwn(s: Int, res: VoiceJoinResponse): Boolean {
        val st = _state.value
        val myId = repo.me.value?.id
        val pc = res.projectclub
        fun str(k: String) = (pc?.get(k) as? JsonPrimitive)?.content?.takeIf { it.isNotBlank() }
        val url = str("url")
        val token = str("token")
        if (res.provider != PROVIDER_OWN || pc == null || url == null || token == null || myId == null) {
            markFailed(PROVIDER_OWN, "credenciais incompletas")
            return false
        }
        stopMedia()
        _state.update { it.copy(provider = PROVIDER_OWN, status = if (it.status == CallStatus.Connected) CallStatus.Reconnecting else it.status) }
        val ice = MediasoupEngine.iceServers(runCatching { JSONObject(pc.toString()).optJSONArray("iceServers") }.getOrNull())
        audio.start(_state.value.speakerOn)
        val e = own ?: MediasoupEngine(appContext, ownEvents).also { own = it }
        e.join(OwnMediaCreds(url, token, ice), myId, startMuted = st.muted || st.deafened || interrupted || st.pushToTalk, listenOnly = st.listenOnly || !hasMic())
        if (st.deafened) e.setDeafened(true)
        armWatchdog(s, PROVIDER_OWN, OWN_CONNECT_TIMEOUT_MS)
        return true
    }

    /** A mídia conectou (primeira vez ou reconexão). */
    private fun onMediaConnected(s: Int, provider: String) {
        if (session != s || _state.value.provider != provider) return
        watchdog?.cancel()
        _state.update { it.copy(status = CallStatus.Connected) }
        ownFailures = 0
        _state.value.channelName?.let { repo.realtime.emit("voice:join", JSONObject().put("channelId", it)) }
        sendState()
        startSync()
        applyVolumes()
    }

    private fun armWatchdog(s: Int, provider: String, ms: Long) {
        watchdog?.cancel()
        watchdog = scope.launch(Dispatchers.Main.immediate) {
            delay(ms)
            val st = _state.value
            if (session == s && st.provider == provider && st.status != CallStatus.Connected) {
                providerFailed(s, provider, "não conectou em ${ms / 1000} s")
            }
        }
    }

    private fun markFailed(provider: String, why: String) {
        ownFailures++
        repo.report("voz:$provider", IllegalStateException("$provider: $why (tentativa $ownFailures, tentando de novo)"))
    }

    /** O servidor de mídia não conectou/caiu: desliga e tenta de novo (com espera). */
    private fun providerFailed(s: Int, provider: String, why: String) {
        if (session != s || _state.value.provider != provider) return
        markFailed(provider, why)
        restartConnect(s)
    }

    /** Credenciais novas, sem contar falha (ex.: token do servidor próprio venceu). */
    private fun retryProvider(s: Int) {
        if (session != s) return
        restartConnect(s)
    }

    private fun restartConnect(s: Int) {
        stopMedia()
        _state.update {
            it.copy(status = if (it.status == CallStatus.Connecting) CallStatus.Connecting else CallStatus.Reconnecting,
                provider = null, speaking = emptySet(), remoteVideo = emptySet())
        }
        connectJob?.cancel()
        connectJob = scope.launch(Dispatchers.Main.immediate) { connect(s) }
    }

    /** Desliga a mídia (a call em si continua). */
    private fun stopMedia() {
        watchdog?.cancel()
        // O CallAudio.stop() abaixo solta o foco de áudio (e a marca de ligação).
        interrupted = false
        if (_state.value.sharingScreen) {
            projection?.let { p -> runCatching { p.stop() } }
            projection = null
            _state.update { it.copy(sharingScreen = false) }
            runCatching { CallService.screenStopped(appContext) }
        }
        own?.leave()
        audio.stop()
    }

    private fun fail(s: Int, message: String) {
        if (session != s) return
        session++
        stopMedia()
        syncJob?.cancel(); watchdog?.cancel()
        _state.value.channelName?.let { repo.realtime.emit("voice:leave", JSONObject().put("channelId", it)) }
        _state.value = CallState(error = message)
        runCatching { CallService.stop(appContext) }
    }

    /** Você entrou nesta call em outro aparelho: sai deste (sem reconectar) e avisa. */
    private fun replacedElsewhere() {
        if (_state.value.channelName == null) return
        leave(notifyServer = false)
        _state.value = CallState(error = "Você entrou nesta call em outro aparelho.")
    }

    // ---------------- controles ----------------

    private fun startSync() {
        syncJob?.cancel()
        syncJob = scope.launch {
            while (isActive) {
                delay(20_000)
                val ch = _state.value.channelName ?: break
                repo.realtime.emit("voice:sync", JSONObject().put("channelId", ch))
            }
        }
    }

    private fun sendState() {
        val s = _state.value
        val ch = s.channelName ?: return
        repo.realtime.emit("voice:state", JSONObject().apply {
            put("channelId", ch); put("muted", s.muted || s.deafened || (s.pushToTalk && !s.pttHeld)); put("deafened", s.deafened)
            put("video", false); put("screenSharing", s.sharingScreen)
        })
    }

    /** Mudo efetivo do microfone (meu, ensurdecido ou ligação do telefone). */
    private fun applyMicMute() {
        val st = _state.value
        if (usingOwn) own?.setMuted(st.muted || st.deafened || interrupted || (st.pushToTalk && !st.pttHeld))
    }

    /** Liga/desliga o "apertar para falar" (fica salvo pras próximas calls). */
    fun setPushToTalk(on: Boolean) {
        prefs.pushToTalk = on
        _state.update { it.copy(pushToTalk = on, pttHeld = false) }
        applyMicMute()
        sendState()
    }

    /** Segurando (true) ou soltou (false) o botão de falar. */
    fun pushToTalk(held: Boolean) {
        val st = _state.value
        if (!st.pushToTalk || st.pttHeld == held) return
        if (held && (st.muted || st.deafened)) return
        _state.update { it.copy(pttHeld = held) }
        applyMicMute()
        sendState()
    }

    // ---------------- Soundboard (igual ao site: socket 'soundboard:play') ----------------

    private var soundPlayer: android.media.MediaPlayer? = null

    fun playSoundboard(soundId: String, onResult: (String?) -> Unit) {
        val ch = _state.value.channelName ?: return onResult("Entre na call para tocar sons.")
        repo.realtime.emitObjectWithAck("soundboard:play", JSONObject().put("channelId", ch).put("soundId", soundId)) { r ->
            main.post { onResult(if (r?.optBoolean("ok") == true) null else r?.optString("reason")?.ifBlank { null } ?: "Não consegui tocar o som.") }
        }
    }

    private fun onSoundboardPlay(url: String) {
        if (_state.value.deafened) return
        val full = com.projectclub.android.Config.media(url) ?: return
        runCatching { soundPlayer?.release() }
        soundPlayer = android.media.MediaPlayer().apply {
            runCatching {
                setAudioAttributes(android.media.AudioAttributes.Builder().setUsage(android.media.AudioAttributes.USAGE_VOICE_COMMUNICATION).setContentType(android.media.AudioAttributes.CONTENT_TYPE_SONIFICATION).build())
                setVolume(0.7f, 0.7f)
                setDataSource(full)
                setOnPreparedListener { it.start() }
                setOnCompletionListener { it.release(); if (soundPlayer === it) soundPlayer = null }
                prepareAsync()
            }.onFailure { release(); soundPlayer = null }
        }
    }

    private fun onAudioInterrupted(on: Boolean) {
        if (interrupted == on) return
        interrupted = on
        if (_state.value.channelName == null) return
        applyMicMute()
        // Os outros veem você mudo enquanto atende o telefone.
        val ch = _state.value.channelName ?: return
        repo.realtime.emit("voice:state", JSONObject().put("channelId", ch).put("muted", on || _state.value.muted || _state.value.deafened))
    }

    /** Palco: plateia não fala; promovido volta ao mudo que tinha. */
    private fun onRoleUpdate(audience: Boolean) {
        if (audience) {
            if (!_state.value.muted) roleMuted = true
            _state.update { it.copy(muted = true) }
            applyMicMute()
        } else if (roleMuted) {
            roleMuted = false
            _state.update { it.copy(muted = false) }
            applyMicMute()
        }
        sendState()
    }

    private fun applyServerMod(serverMuted: Boolean, serverDeafened: Boolean) {
        val st = _state.value
        if (st.serverMuted == serverMuted && st.serverDeafened == serverDeafened) return
        val msg = when {
            serverDeafened && !st.serverDeafened -> "Você foi ensurdecido no servidor por um moderador."
            serverMuted && !st.serverMuted -> "Você foi silenciado no servidor por um moderador."
            !serverMuted && !serverDeafened -> "A moderação liberou seu microfone."
            else -> null
        }
        _state.update { it.copy(serverMuted = serverMuted, serverDeafened = serverDeafened, error = msg ?: it.error) }
    }

    private fun forceMove(toChannelId: String) {
        if (_state.value.channelName == null || toChannelId == _state.value.channelName) return
        forceMoveAt = System.currentTimeMillis()
        val name = repo.channel(toChannelId)?.name ?: "Canal de voz"
        join(toChannelId, name, _state.value.listenOnly)
        _state.update { it.copy(error = "Um moderador moveu você para $name.") }
    }

    fun toggleMute() {
        val st = _state.value
        if (st.muted && st.serverMuted) _state.update { it.copy(error = "Você foi silenciado no servidor por um moderador.") }
        if (st.deafened) {
            // Mexer no microfone estando ensurdecido desensurdece e desmuta (igual ao Discord).
            if (st.serverDeafened) { _state.update { it.copy(error = "Você foi ensurdecido no servidor por um moderador.") }; return }
            keepDeafened = false
            keepMuted = st.listenOnly
            roleMuted = false
            if (usingOwn) own?.setDeafened(false)
            _state.update { it.copy(deafened = false, muted = st.listenOnly) }
            applyMicMute()
            sendState()
            return
        }
        if (st.listenOnly && st.muted) {
            // Entrou só ouvindo: pra falar precisa da permissão do microfone.
            if (!hasMic()) {
                _state.update { it.copy(error = "Para falar, permita o microfone do Project Club nas configurações do Android.") }
                return
            }
            _state.update { it.copy(listenOnly = false) }
            // Serviço volta como "microfone" (o Android exige pra gravar em segundo plano).
            startService(st.title)
            if (usingOwn) own?.enableMic()
        }
        val muted = !_state.value.muted
        keepMuted = muted
        roleMuted = false
        _state.update { it.copy(muted = muted) }
        applyMicMute()
        sendState()
    }

    fun toggleDeafen() {
        val deaf = !_state.value.deafened
        if (!deaf && _state.value.serverDeafened) { _state.update { it.copy(error = "Você foi ensurdecido no servidor por um moderador.") }; return }
        keepDeafened = deaf
        // O mudo de antes continua guardado em `muted`: desensurdecer volta pra ele.
        if (usingOwn) own?.setDeafened(deaf)
        _state.update { it.copy(deafened = deaf) }
        applyMicMute()
        sendState()
    }

    fun toggleSpeaker() {
        val on = !_state.value.speakerOn
        audio.setSpeaker(on)
        _state.update { it.copy(speakerOn = on) }
    }

    /** Recebe a autorização de captura (pedida na tela) já dentro do serviço. */
    fun startScreenShare(mp: MediaProjection) {
        if (_state.value.status == CallStatus.Idle) { runCatching { mp.stop() }; return }
        val o = own?.takeIf { usingOwn } ?: run { runCatching { mp.stop() }; return }
        projection?.stop()
        projection = mp
        // Android 14+: precisa de um callback registrado antes de capturar.
        mp.registerCallback(object : MediaProjection.Callback() {
            override fun onStop() { main.post { if (_state.value.sharingScreen) stopScreenShare() } }
        }, main)
        o.startScreen(mp) { msg ->
            main.post {
                _state.update { it.copy(sharingScreen = false, error = msg) }
                projection?.stop(); projection = null
                runCatching { CallService.screenStopped(appContext) }
                sendState()
            }
        }
        _state.update { it.copy(sharingScreen = true, error = null) }
        sendState()
    }

    fun stopScreenShare() {
        if (usingOwn) own?.stopScreen()
        projection?.let { runCatching { it.stop() } }
        projection = null
        _state.update { it.copy(sharingScreen = false) }
        sendState()
        runCatching { CallService.screenStopped(appContext) }
    }

    /** A transmissão de tela caiu junto com a conexão (o servidor próprio reconectou). */
    private fun screenStoppedByEngine() {
        if (!_state.value.sharingScreen) return
        projection?.let { runCatching { it.stop() } }
        projection = null
        _state.update { it.copy(sharingScreen = false) }
        runCatching { CallService.screenStopped(appContext) }
        sendState()
    }

    /** Liga a tela compartilhada de alguém num SurfaceView. */
    fun bindRemoteVideo(view: SurfaceView, userId: String): Boolean =
        if (usingOwn) own?.bindRemoteVideo(view, userId) ?: false else false

    fun unbindRemoteVideo(userId: String, view: SurfaceView? = null) {
        if (usingOwn) own?.unbindRemoteVideo(userId, view)
    }

    fun leave(notifyServer: Boolean = true) {
        if (Looper.myLooper() != Looper.getMainLooper()) { main.post { leave(notifyServer) }; return }
        session++
        connectJob?.cancel(); watchdog?.cancel(); syncJob?.cancel()
        val ch = _state.value.channelName
        if (_state.value.sharingScreen) runCatching { stopScreenShare() }
        if (ch != null && notifyServer) repo.realtime.emit("voice:leave", JSONObject().put("channelId", ch))
        stopMedia()
        _state.value = CallState()
        runCatching { CallService.stop(appContext) }
    }

    /** View pra mostrar a tela de alguém (o servidor próprio usa o renderizador do WebRTC). */
    fun createVideoView(ctx: Context): SurfaceView =
        if (usingOwn) own?.createVideoView(ctx) ?: SurfaceView(ctx) else SurfaceView(ctx)

    fun clearError() = _state.update { it.copy(error = null) }

    val prefs: VoicePrefs = VoicePrefs.get(appContext)

    /** Manda uma reação rápida pra todo mundo da chamada (inclusive você). */
    fun sendReaction(emoji: String) {
        val ch = _state.value.channelName ?: return
        if (emoji !in QUICK_REACTIONS) return
        repo.realtime.emit("voice:reaction", JSONObject().put("channelId", ch).put("emoji", emoji))
    }

    /** Tenta abrir o baú da call; [onFail] recebe o motivo quando não deu. */
    fun claimChest(onFail: (String) -> Unit = {}) {
        val ch = _state.value.channelName ?: return
        val c = _state.value.chest ?: return
        repo.realtime.emitObjectWithAck("voice:chest-claim", JSONObject().put("channelId", ch).put("chestId", c.id)) { r ->
            if (r?.optBoolean("ok") != true) main.post { onFail(r?.optString("reason")?.takeIf { it.isNotBlank() } ?: "Não deu pra abrir.") }
        }
    }

    /** Gorjeta pra alguém da mesma call; [onFail] recebe o motivo quando não deu. */
    fun sendTip(toUserId: String, amount: Int, onFail: (String) -> Unit = {}) {
        val ch = _state.value.channelName ?: return
        repo.realtime.emitObjectWithAck("voice:tip", JSONObject().put("channelId", ch).put("toUserId", toUserId).put("amount", amount)) { r ->
            if (r?.optBoolean("ok") != true) main.post { onFail(r?.optString("reason")?.takeIf { it.isNotBlank() } ?: "Não deu pra mandar a gorjeta.") }
        }
    }

    /** Duelo de dados: desafiar, aceitar ou recusar; [onFail] recebe o motivo. */
    fun challengeDuel(toUserId: String, stake: Int, onFail: (String) -> Unit = {}) {
        val ch = _state.value.channelName ?: return
        repo.realtime.emitObjectWithAck("voice:duel-challenge", JSONObject().put("channelId", ch).put("toUserId", toUserId).put("stake", stake)) { r ->
            if (r?.optBoolean("ok") != true) main.post { onFail(r?.optString("reason")?.takeIf { it.isNotBlank() } ?: "Não deu pra desafiar.") }
        }
    }

    fun answerDuel(accept: Boolean, onFail: (String) -> Unit = {}) {
        val d = _state.value.duel ?: return
        repo.realtime.emitObjectWithAck(if (accept) "voice:duel-accept" else "voice:duel-decline", JSONObject().put("duelId", d.id)) { r ->
            if (r?.optBoolean("ok") != true) main.post { onFail(r?.optString("reason")?.takeIf { it.isNotBlank() } ?: "Não deu certo.") }
        }
    }

    /** Ao entrar: já tem um baú aberto nessa call? */
    private fun fetchChest(ch: String) {
        repo.realtime.emitObjectWithAck("voice:chest-get", JSONObject().put("channelId", ch)) { r ->
            val o = r?.optJSONObject("chest") ?: return@emitObjectWithAck
            val c = CallChest(o.optString("id").ifBlank { return@emitObjectWithAck }, o.optLong("expiresAt"))
            main.post { _state.update { if (it.channelName == ch) it.copy(chest = c) else it } }
        }
    }

    /** Volume de uma pessoa (0–200 %), só pra você. */
    fun setUserVolume(userId: String, percent: Int) {
        prefs.setUserVolume(userId, percent)
    }

    /** Aplica os volumes guardados no servidor de mídia (se em uso). */
    private fun applyVolumes() {
        if (usingOwn) own?.applyVolumes()
    }

    init { prefs.onChange { main.post { applyVolumes() } } }

    private companion object {
        const val TAG = "PCVoz"
        const val PROVIDER_OWN = "projectclub"
        /** Tempo pro servidor de mídia conectar (ou reconectar) antes de contar como falha. */
        const val OWN_CONNECT_TIMEOUT_MS = 20_000L
        const val OWN_RECONNECT_TIMEOUT_MS = 90_000L
        /** Espera antes de cada nova tentativa depois de uma falha do servidor de mídia. */
        val OWN_RETRY_DELAYS_MS = longArrayOf(1_000, 3_000, 6_000, 12_000, 20_000)
        const val OWN_DOWN_MESSAGE = "O servidor de voz do Project Club não está respondendo agora. Tente entrar de novo em alguns minutos."
        /** Erro de rede/deploy ao pedir as credenciais: espera e tenta de novo. */
        val JOIN_RETRY_DELAYS_MS = longArrayOf(1_000, 2_000, 4_000, 8_000, 15_000, 15_000, 30_000, 30_000)
    }
}
