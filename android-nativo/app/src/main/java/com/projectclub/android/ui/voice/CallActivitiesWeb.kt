package com.projectclub.android.ui.voice

import android.annotation.SuppressLint
import android.content.Context
import android.graphics.Color
import android.net.Uri
import android.os.Handler
import android.os.Looper
import android.webkit.ConsoleMessage
import android.webkit.CookieManager
import android.webkit.JavascriptInterface
import android.webkit.PermissionRequest
import android.webkit.WebChromeClient
import android.webkit.WebResourceRequest
import android.webkit.WebSettings
import android.webkit.WebView
import android.webkit.WebViewClient
import androidx.compose.runtime.MutableState
import androidx.compose.runtime.mutableStateOf
import com.projectclub.android.Config
import com.projectclub.android.data.Repository
import com.projectclub.android.data.User
import com.projectclub.android.ui.praca.Handoff
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.cancel
import kotlinx.coroutines.launch
import org.json.JSONArray
import org.json.JSONObject

/** Quanto espaço a camada de atividades pede na tela da chamada. */
data class ActivityLayout(val mode: String = "hidden", val heightDp: Int = 0) {
    val full get() = mode == "full"
    val stage get() = mode == "stage" && heightDp > 0
    /** Call modo RPG: a mesa (desenhada pela camada) ocupa a área da chamada. */
    val table get() = mode == "table"
}

/**
 * Atividades da call (vídeo e música juntos, dados, soundboard) no app:
 * um WebView TRANSPARENTE por cima da tela nativa da chamada, carregando
 * /embed/atividades-call/<canal> — os mesmos componentes do PC, então o
 * visual (inclusive a rolagem dos dados) é idêntico e tudo fica sincronizado
 * com quem está no PC. A voz continua no app nativo; a página só acompanha
 * a sala (ver client/src/pages/embed/CallActivitiesEmbed.jsx).
 *
 * Login: igual à SiteActivity — sessão própria do WebView; sem ela, entra
 * com um código de uso único do app (/api/auth/app-handoff).
 */
@SuppressLint("SetJavaScriptEnabled", "JavascriptInterface")
class CallActivitiesWeb(context: Context, private val repo: Repository, val channelId: String) {
    val layout: MutableState<ActivityLayout> = mutableStateOf(ActivityLayout())
    /** A página carregou, está logada e acompanhando a sala. */
    val ready: MutableState<Boolean> = mutableStateOf(false)
    /** Em que pé está (a página diz): vai no aviso se tocarem antes de ficar pronta. */
    val status: MutableState<String> = mutableStateOf("Carregando as atividades…")
    /** Na mesa de RPG, tocou em "ver a tela de fulano": o app mostra a transmissão nativa. */
    val screenRequest: MutableState<String?> = mutableStateOf(null)
    private var pendingOpen: String? = null
    private var reloads = 0
    private val main = Handler(Looper.getMainLooper())
    private val scope = CoroutineScope(SupervisorJob() + Dispatchers.Main)
    private var handoffTried = false
    private var pendingViewers: String? = null
    private val path = "/embed/atividades-call/${Uri.encode(channelId)}"

    // Ao girar a tela o WebView muda de tamanho e, em alguns aparelhos, volta
    // com fundo preto por cima da chamada: reaplica o fundo transparente.
    val web: WebView = object : WebView(context) {
        override fun onSizeChanged(w: Int, h: Int, ow: Int, oh: Int) {
            super.onSizeChanged(w, h, ow, oh)
            setBackgroundColor(Color.TRANSPARENT)
        }
    }.apply {
        setBackgroundColor(Color.TRANSPARENT)
        with(settings) {
            javaScriptEnabled = true
            domStorageEnabled = true
            databaseEnabled = true
            mediaPlaybackRequiresUserGesture = false
            cacheMode = WebSettings.LOAD_DEFAULT
            mixedContentMode = WebSettings.MIXED_CONTENT_NEVER_ALLOW
            setSupportMultipleWindows(false)
            userAgentString = Config.userAgent
        }
        addJavascriptInterface(Bridge(), "PcCall")
        webChromeClient = object : WebChromeClient() {
            override fun onConsoleMessage(m: ConsoleMessage): Boolean {
                if (m.messageLevel() == ConsoleMessage.MessageLevel.ERROR) android.util.Log.w("CallActivities", "${m.message()} (${m.sourceId()}:${m.lineNumber()})")
                return true
            }
            override fun onPermissionRequest(request: PermissionRequest) { request.deny() }
        }
        webViewClient = object : WebViewClient() {
            override fun shouldOverrideUrlLoading(view: WebView, request: WebResourceRequest): Boolean {
                val u = request.url
                // Só o próprio site (e o player do YouTube, que roda em iframe).
                return request.isForMainFrame && u.host != Uri.parse(Config.baseUrl).host
            }
            override fun onPageStarted(view: WebView, url: String, favicon: android.graphics.Bitmap?) {
                // Recarregando: até a página avisar de novo, a camada some
                // (senão ficava no tamanho antigo, pintando o carregamento por
                // cima da chamada — a call "toda preta").
                ready.value = false
                layout.value = ActivityLayout()
                status.value = "Carregando as atividades…"
                if (Uri.parse(url).path.orEmpty().startsWith("/login")) onLoginPage()
            }
            // O site manda pro login SEM recarregar (navegação interna) quando a
            // sessão salva do WebView venceu: sem isto a camada ficava presa
            // num login invisível e o botão Atividades não fazia nada.
            override fun doUpdateVisitedHistory(view: WebView, url: String, isReload: Boolean) {
                if (Uri.parse(url).path.orEmpty().startsWith("/login") || Uri.parse(url).path.orEmpty().startsWith("/verify-email")) onLoginPage()
            }
            override fun onPageFinished(view: WebView, url: String) { pendingViewers?.let { sendViewers(it) } }
        }
    }

    private fun onLoginPage() {
        ready.value = false
        layout.value = ActivityLayout()
        status.value = "Entrando na sua conta…"
        if (handoffTried) return
        handoffTried = true
        viaHandoff()
    }

    fun load() {
        CookieManager.getInstance().apply { setAcceptCookie(true); setAcceptThirdPartyCookies(web, false) }
        val cookies = CookieManager.getInstance().getCookie("${Config.baseUrl}/api/auth/refresh").orEmpty()
        if (cookies.contains("refreshToken=")) web.loadUrl(Config.baseUrl + path)
        else { handoffTried = true; viaHandoff() }
    }

    private fun viaHandoff() {
        scope.launch {
            try {
                val h: Handoff = repo.api.post("/api/auth/app-handoff")
                web.loadUrl("${Config.baseUrl}/api/auth/app-handoff/${Uri.encode(h.code)}?to=${Uri.encode(path)}")
            } catch (_: Exception) { /* sem atividades agora; tenta de novo na próxima abertura */ }
        }
    }

    /**
     * Abre o menu Atividades (ou direto uma: youtube, music, dice, soundboard).
     * Ainda carregando: guarda e abre quando a página ficar pronta (true = abriu já).
     */
    fun open(kind: String = "menu"): Boolean {
        if (!ready.value) {
            pendingOpen = kind
            // Travou (sem rede na hora, sessão nova falhou…): tenta de novo.
            if (reloads < 3) main.postDelayed({ if (!ready.value && pendingOpen != null) { reloads++; handoffTried = false; load() } }, 6000)
            return false
        }
        js("window.__pcActivities&&window.__pcActivities.open(${JSONObject.quote(kind)})")
        return true
    }
    fun closePanel() = js("window.__pcActivities&&window.__pcActivities.close()")

    /** Quem está na call (avatares no palco do vídeo, igual ao PC). */
    fun setViewers(users: List<User>) {
        val arr = JSONArray()
        users.forEach { u ->
            arr.put(JSONObject().put("id", u.id).put("displayName", u.displayName ?: u.username ?: "").put("username", u.username ?: "")
                .put("avatarUrl", u.avatarUrl ?: JSONObject.NULL).put("avatarDecoration", u.avatarDecoration ?: JSONObject.NULL))
        }
        val json = arr.toString()
        pendingViewers = json
        sendViewers(json)
    }
    private fun sendViewers(json: String) = js("window.__pcActivities&&window.__pcActivities.setViewers($json)")

    private fun js(code: String) = main.post { runCatching { web.evaluateJavascript(code, null) } }

    fun destroy() {
        scope.cancel()
        runCatching { web.evaluateJavascript("window.__pcActivities&&window.__pcActivities.close()", null) }
        runCatching { web.loadUrl("about:blank"); web.removeJavascriptInterface("PcCall"); web.destroy() }
    }

    private inner class Bridge {
        /** A página diz quanto espaço precisa: {"mode":"full|stage|hidden","height":px}. */
        @JavascriptInterface fun ready(json: String) {
            main.post {
                ready.value = true
                pendingViewers?.let { sendViewers(it) }
                pendingOpen?.let { k -> pendingOpen = null; js("window.__pcActivities&&window.__pcActivities.open(${JSONObject.quote(k)})") }
            }
        }
        @JavascriptInterface fun showScreen(userId: String) { main.post { screenRequest.value = userId } }
        @JavascriptInterface fun status(text: String) { main.post { status.value = text.take(200) } }
        @JavascriptInterface fun layout(json: String) {
            val o = runCatching { JSONObject(json) }.getOrNull() ?: return
            val l = ActivityLayout(o.optString("mode", "hidden"), o.optInt("height", 0))
            main.post { layout.value = l }
        }
    }
}
