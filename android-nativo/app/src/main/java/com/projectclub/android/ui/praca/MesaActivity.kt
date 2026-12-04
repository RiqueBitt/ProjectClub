package com.projectclub.android.ui.praca

import android.Manifest
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.net.Uri
import android.webkit.JavascriptInterface
import androidx.activity.result.contract.ActivityResultContracts
import androidx.core.content.ContextCompat
import androidx.lifecycle.lifecycleScope
import com.projectclub.android.App
import com.projectclub.android.Config
import com.projectclub.android.voice.CallStatus
import kotlinx.coroutines.Job
import kotlinx.coroutines.flow.drop
import kotlinx.coroutines.flow.filter
import kotlinx.coroutines.launch
import kotlinx.serialization.Serializable
import kotlinx.serialization.json.JsonElement
import kotlinx.serialization.json.JsonNull
import org.json.JSONObject

@Serializable
internal data class MesaUser(val id: String, val displayName: String? = null, val username: String? = null, val avatarUrl: String? = null)

@Serializable
internal data class MesaInfo(
    val id: String, val name: String = "Mesa", val tipo: String? = null, val masterId: String? = null,
    val isMaster: Boolean = false, val members: List<MesaUser> = emptyList(),
)

/**
 * Mesa do BLACKOUT no celular (igual a /mesa/<id> do site, pages/MesaPage.jsx):
 * o mapa 3D/2D com tokens, fichas, aba do Mestre, dados e roleta vêm do site
 * do compêndio (/blackout/?pc=mesa&ch=<id>), numa página-moldura com a mesma
 * ponte do site (window.__boMesa, components/voice/BlackoutMesa.jsx) — só que
 * a ponte fala com o servidor pela conexão do app (eventos bomesa:*).
 *
 * A voz é a call do app (sala "bomesa:<id>"): entra ao abrir; desligou a call,
 * a mesa fecha. Voltar só esconde a mesa (a call continua, como "Minimizar").
 */
class MesaActivity : SiteActivity() {
    private val mesaId: String get() = intent?.getStringExtra(EXTRA_ID).orEmpty()
    private val startInvite: Boolean get() = intent?.getBooleanExtra(EXTRA_INVITE, false) == true
    private val room: String get() = "bomesa:$mesaId"
    override val path: String get() = "/mesa/$mesaId"
    override val loadingText: String get() = "Abrindo a mesa…"
    override val keepScreenOn: Boolean get() = true

    private val app get() = application as App
    private var mesa: MesaInfo? = null
    private var jobs = mutableListOf<Job>()

    private val askMic = registerForActivityResult(ActivityResultContracts.RequestPermission()) { ok -> joinVoice(listenOnly = !ok) }

    override fun open() {
        showLoading(loadingText)
        if (!Regex("^[A-Za-z0-9_-]{4,60}$").matches(mesaId)) { showLoadingError("Mesa não encontrada."); return }
        web.addJavascriptInterface(MesaBridge(), "PracaMesa")
        lifecycleScope.launch {
            try {
                val m: MesaInfo = app.repo.api.get("/api/blackout/mesas/$mesaId")
                mesa = m
                val s: BlackoutSession = app.repo.api.post("/api/blackout/session")
                web.loadDataWithBaseURL("${Config.baseUrl}/mesa/$mesaId", page(m, s.ticket), "text/html", "utf-8", null)
                startVoice()
                watch()
            } catch (e: Exception) {
                showLoadingError(e.message ?: "Não deu pra abrir a mesa.")
            }
        }
    }

    // ---------- voz da mesa ----------
    private fun startVoice() {
        val st = app.voice.state.value
        if (st.channelName == room && st.status != CallStatus.Idle) return
        if (ContextCompat.checkSelfPermission(this, Manifest.permission.RECORD_AUDIO) == PackageManager.PERMISSION_GRANTED) joinVoice(false)
        else askMic.launch(Manifest.permission.RECORD_AUDIO)
    }

    private fun joinVoice(listenOnly: Boolean) = app.voice.start(room, mesa?.name ?: "Mesa de BLACKOUT", listenOnly)

    private fun watch() {
        jobs.forEach { it.cancel() }
        // Saiu da call da mesa (desligou pela notificação, entrou em outra) = saiu da mesa.
        var wasIn = false
        jobs += lifecycleScope.launch {
            app.voice.state.collect { st ->
                val inRoom = st.channelName == room && st.status != CallStatus.Idle
                if (inRoom) wasIn = true else if (wasIn) finish()
            }
        }
        // Câmeras de quem está na mesa.
        jobs += lifecycleScope.launch {
            app.voice.state.collect { st ->
                val myId = app.repo.me.value?.id
                syncVideos(if (st.channelName == room) st.remoteVideo - setOfNotNull(myId) else emptySet())
            }
        }
        // Eventos da mesa (documentos e sala) → página.
        jobs += lifecycleScope.launch {
            app.repo.realtime.events.filter { it.name == "bomesa:doc" || it.name == "bomesa:room" }.collect { e ->
                val data = e.data ?: JsonNull
                js("window.__mesaEvt&&__mesaEvt(${JSONObject.quote(e.name)},${JSONObject.quote(data.toString())})")
            }
        }
        // Caiu e voltou a conexão: recarrega a mesa pra entrar de novo com tudo em dia.
        jobs += lifecycleScope.launch {
            app.repo.realtime.connected.drop(1).filter { it }.collect { js("window.__mesaReload&&__mesaReload()") }
        }
    }

    // ---------- câmeras de quem está na mesa ----------
    // Faixa no canto de baixo com a câmera (ou tela) de quem está mandando
    // vídeo na call da mesa; o celular só recebe (como na call do app).
    private var strip: android.widget.LinearLayout? = null
    private val bound = mutableMapOf<String, android.view.View>()
    private fun dp(v: Int) = (v * resources.displayMetrics.density).toInt()

    private fun syncVideos(ids: Set<String>) {
        val parent = web.parent as? android.widget.FrameLayout ?: return
        val s = strip ?: android.widget.LinearLayout(this).apply {
            orientation = android.widget.LinearLayout.HORIZONTAL
            layoutParams = android.widget.FrameLayout.LayoutParams(
                android.view.ViewGroup.LayoutParams.WRAP_CONTENT, android.view.ViewGroup.LayoutParams.WRAP_CONTENT,
            ).apply { gravity = android.view.Gravity.BOTTOM or android.view.Gravity.START; setMargins(dp(8), 0, 0, dp(10)) }
        }.also { parent.addView(it); strip = it }
        (bound.keys - ids).toList().forEach { id -> app.voice.unbindRemoteVideo(id); s.removeView(bound.remove(id)) }
        (ids - bound.keys).forEach { id ->
            val card = android.widget.FrameLayout(this).apply {
                layoutParams = android.widget.LinearLayout.LayoutParams(dp(116), dp(86)).apply { marginEnd = dp(6) }
                background = android.graphics.drawable.GradientDrawable().apply {
                    cornerRadius = dp(12).toFloat(); setColor(0xFF111114.toInt()); setStroke(dp(1), 0x55E5383B)
                }
                clipToOutline = true
            }
            val v = app.voice.createVideoView(this)
            v.setZOrderMediaOverlay(true)
            card.addView(v, android.widget.FrameLayout.LayoutParams(android.view.ViewGroup.LayoutParams.MATCH_PARENT, android.view.ViewGroup.LayoutParams.MATCH_PARENT))
            val name = mesa?.members?.firstOrNull { it.id == id }?.let { it.displayName ?: it.username } ?: "Jogador"
            card.addView(android.widget.TextView(this).apply {
                text = name; setTextColor(android.graphics.Color.WHITE); textSize = 10f; maxLines = 1
                setPadding(dp(6), dp(2), dp(6), dp(2)); setBackgroundColor(0x99000000.toInt())
            }, android.widget.FrameLayout.LayoutParams(android.view.ViewGroup.LayoutParams.WRAP_CONTENT, android.view.ViewGroup.LayoutParams.WRAP_CONTENT, android.view.Gravity.BOTTOM or android.view.Gravity.START))
            s.addView(card)
            app.voice.bindRemoteVideo(v, id)
            bound[id] = card
        }
    }

    private fun js(code: String) = runOnUiThread { if (!isFinishing) web.evaluateJavascript(code, null) }

    override fun interceptUrl(url: Uri): Boolean {
        val p = url.path.orEmpty()
        if (p.startsWith("/compendio-blackout") || p == "/jogos") { finish(); return true }
        return false
    }

    override fun onDestroy() {
        jobs.forEach { it.cancel() }
        bound.keys.toList().forEach { app.voice.unbindRemoteVideo(it) }
        bound.clear()
        runCatching { app.repo.realtime.emit("bomesa:leave", JSONObject().put("channelId", mesaId)) }
        super.onDestroy()
    }

    /** Ponte da página-moldura com o app. Todas as respostas voltam por __mesaAck(k, json|null). */
    inner class MesaBridge {
        @JavascriptInterface
        fun ask(k: Int, evt: String, body: String) {
            if (!evt.startsWith("bomesa:")) return js("__mesaAck($k,null)")
            val o = runCatching { JSONObject(body) }.getOrElse { JSONObject() }.put("channelId", mesaId)
            app.repo.realtime.emitObjectWithAck(evt, o) { r -> js("__mesaAck($k,${if (r == null) "null" else JSONObject.quote(r.toString())})") }
        }

        @JavascriptInterface
        fun leave() { app.repo.realtime.emit("bomesa:leave", JSONObject().put("channelId", mesaId)) }

        /** Chamadas da API da mesa (convidar/remover amigos). Só caminhos da própria mesa. */
        @JavascriptInterface
        fun api(k: Int, method: String, sub: String, body: String) {
            if (!Regex("^(|/amigos|/convidar|/remover)$").matches(sub)) return js("__mesaAck($k,null)")
            val path = "/api/blackout/mesas/$mesaId$sub"
            lifecycleScope.launch {
                val res = runCatching {
                    if (method == "POST") app.repo.api.post<JsonElement>(path, com.projectclub.android.data.AppJson.parseToJsonElement(body.ifBlank { "{}" }))
                    else app.repo.api.get<JsonElement>(path)
                }
                val json = res.fold({ it.toString() }, { JSONObject().put("error", it.message ?: "Não deu certo agora.").toString() })
                js("__mesaAck($k,${JSONObject.quote(json)})")
            }
        }

        /** "Sair da mesa": sai da call e fecha. */
        @JavascriptInterface
        fun quit() = runOnUiThread {
            if (app.voice.state.value.channelName == room) app.voice.leave()
            finish()
        }

        /** "Minimizar": a call continua e a mesa fica guardada até abrir de novo. */
        @JavascriptInterface
        fun minimize() = runOnUiThread { finish() }
    }

    private fun page(m: MesaInfo, ticket: String): String {
        val names = JSONObject().apply { m.members.forEach { put(it.id, it.displayName ?: it.username ?: "Jogador") } }
        val members = org.json.JSONArray().apply {
            m.members.forEach { put(JSONObject().put("id", it.id).put("name", it.displayName ?: it.username ?: "Jogador").put("avatar", Config.media(it.avatarUrl) ?: "")) }
        }
        val cfg = JSONObject()
            .put("ch", m.id).put("name", m.name).put("master", m.masterId ?: "").put("isMaster", m.isMaster)
            .put("ticket", ticket).put("names", names).put("members", members).put("invite", startInvite && m.isMaster)
        return MESA_HTML.replace("__CFG__", cfg.toString().replace("</", "<\\/"))
    }

    companion object {
        const val EXTRA_ID = "mesa"
        const val EXTRA_INVITE = "convidar"

        fun open(context: Context, id: String, invite: Boolean = false) = context.startActivity(
            Intent(context, MesaActivity::class.java).putExtra(EXTRA_ID, id).putExtra(EXTRA_INVITE, invite)
                .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK),
        )

        /** Link do site pra uma mesa (/mesa/<id>[?convidar=1]) → id e convite, ou null. */
        fun parse(url: Uri): Pair<String, Boolean>? {
            val seg = url.pathSegments
            if (seg.size != 2 || seg[0] != "mesa") return null
            val id = seg[1].takeIf { Regex("^[A-Za-z0-9_-]{4,60}$").matches(it) } ?: return null
            return id to (url.getQueryParameter("convidar") == "1")
        }

        // Página-moldura: barra da mesa + o site da mesa num iframe + a ponte.
        private const val MESA_HTML = """<!doctype html><html lang="pt-BR"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<style>
*{box-sizing:border-box}html,body{margin:0;height:100%;background:#0b0b0d;color:#eee;font:14px system-ui,-apple-system,Roboto,sans-serif;overflow:hidden}
#top{position:fixed;left:0;right:0;top:0;height:48px;display:flex;align-items:center;gap:8px;padding:0 10px;background:linear-gradient(#141418,#0d0d10);border-bottom:1px solid #26262c;z-index:3}
#n{flex:1;min-width:0;font-weight:800;letter-spacing:.02em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.b{border:1px solid #33333b;background:#1b1b20;color:#eee;border-radius:999px;padding:7px 12px;font:600 12px inherit;font-family:inherit}
.b.on{background:#e5383b;border-color:#e5383b;color:#fff}.b.red{color:#ff8a8a}
#vista{display:flex;gap:2px;background:#1b1b20;border:1px solid #33333b;border-radius:999px;padding:2px}
#vista .b{border:0;padding:5px 10px}
#f{position:fixed;left:0;right:0;top:48px;bottom:0;width:100%;height:calc(100% - 48px);border:0;background:#000}
#t{display:none}
#msg{position:fixed;inset:48px 0 0;display:flex;align-items:center;justify-content:center;color:#aaa;text-align:center;padding:24px}
#inv{position:fixed;inset:0;background:rgba(0,0,0,.6);display:none;align-items:flex-end;z-index:5}
#inv .p{width:100%;max-height:80%;overflow:auto;background:#16161a;border-radius:20px 20px 0 0;padding:16px 16px 24px;border-top:1px solid #2c2c33}
#inv h3{margin:0 0 4px;font-size:18px}#inv small{color:#999}
.r{display:flex;align-items:center;gap:10px;padding:9px 4px;border-bottom:1px solid #222228}
.r img{width:32px;height:32px;border-radius:50%;object-fit:cover;background:#333}.r span{flex:1}
.r input{width:20px;height:20px;accent-color:#e5383b}
.row{display:flex;gap:8px;justify-content:flex-end;margin-top:14px}.err{color:#ff8a8a;min-height:18px;margin-top:6px}
</style></head><body>
<div id="top"><span id="n">🎲</span>
<span id="vista"><button class="b" data-v="3d">3D</button><button class="b" data-v="2d">2D</button></span>
<button class="b" id="bi" style="display:none">Convidados</button>
<button class="b" id="bm">Minimizar</button>
<button class="b red" id="bq">Sair</button></div>
<div id="msg">Abrindo a mesa…</div>
<iframe id="t"></iframe>
<iframe id="f" title="Mesa do BLACKOUT" allow="fullscreen; clipboard-write" style="display:none"></iframe>
<div id="inv"><div class="p"><h3>Convidados da mesa</h3><small>Quem você marcar recebe o convite no privado.</small><div id="il"></div><div class="err" id="ie"></div>
<div class="row"><button class="b" id="ic">Fechar</button><button class="b on" id="io">Convidar</button></div></div></div>
<script>
var C=__CFG__,seq=0,pend={},docL=[],roomL=[],bridges=[];
var vista=(function(){try{return localStorage.getItem('pc-mesa-vista')==='2d'?'2d':'3d'}catch(e){return '3d'}})();
document.getElementById('n').textContent='🎲 '+C.name;
function setV(v){vista=v;try{localStorage.setItem('pc-mesa-vista',v)}catch(e){}
  [].forEach.call(document.querySelectorAll('#vista .b'),function(b){b.classList.toggle('on',b.dataset.v===v)});
  try{var w=document.getElementById('f').contentWindow;w&&w.__pcVista&&w.__pcVista(v)}catch(e){}}
[].forEach.call(document.querySelectorAll('#vista .b'),function(b){b.onclick=function(){setV(b.dataset.v)}});setV(vista);
function call(fn){return new Promise(function(res,rej){var k=++seq;pend[k]={res:res,rej:rej};fn(k);
  setTimeout(function(){if(pend[k]){delete pend[k];rej(new Error('Sem resposta do servidor.'))}},15000)})}
window.__mesaAck=function(k,j){var p=pend[k];if(!p)return;delete pend[k];
  if(j==null)return p.rej(new Error('Sem conexão com o servidor.'));var r=null;try{r=JSON.parse(j)}catch(e){}
  if(r&&r.error)p.rej(new Error(r.error));else p.res(r)};
function ask(evt,body){return call(function(k){PracaMesa.ask(k,evt,JSON.stringify(body||{}))})}
function api(m,sub,body){return call(function(k){PracaMesa.api(k,m,sub,body?JSON.stringify(body):'')})}
window.__mesaEvt=function(name,j){var e;try{e=JSON.parse(j)}catch(x){return}if(!e||e.channelId!==C.ch)return;
  if(name==='bomesa:doc')docL.slice().forEach(function(f){f(e.path,e.data)});else roomL.slice().forEach(function(f){f(e)})};
window.__boMesa=function(ch){if(ch!==C.ch)return null;var b={
  join:function(){return ask('bomesa:join',{})},
  set:function(path,data,merge){return ask('bomesa:set',{path:path,data:data,merge:merge})},
  del:function(path){return ask('bomesa:del',{path:path})},
  emit:function(evt,data){return ask('bomesa:emit',{evt:evt,data:data})},
  onDoc:function(f){docL.push(f);return function(){docL=docL.filter(function(x){return x!==f})}},
  onRoom:function(f){roomL.push(f);return function(){roomL=roomL.filter(function(x){return x!==f})}},
  profiles:function(ids){var o={};ids.forEach(function(id){o[id]={name:C.names[id]||'Jogador'}});return o},
  videos:function(){return {}},
  dispose:function(){docL=[];roomL=[];PracaMesa.leave()}};bridges.push(b);return b};
function load(){var f=document.getElementById('f');f.style.display='block';document.getElementById('msg').style.display='none';
  f.src='/blackout/?pc=mesa&ch='+encodeURIComponent(C.ch)+'&vista='+vista+'#mesa'}
window.__mesaReload=function(){bridges.forEach(function(b){b.dispose()});bridges=[];load()};
// Passe do compêndio: o servidor troca pelo cookie dele; depois abre a mesa.
var t=document.getElementById('t'),once=false;t.onload=function(){if(once)return;once=true;load()};
t.src='/blackout/?t='+encodeURIComponent(C.ticket);
document.getElementById('bq').onclick=function(){PracaMesa.quit()};
document.getElementById('bm').onclick=function(){PracaMesa.minimize()};
// Convidados (só o mestre).
var inv=document.getElementById('inv'),il=document.getElementById('il'),ie=document.getElementById('ie');
function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}
function openInv(){inv.style.display='flex';ie.textContent='';il.innerHTML='<p style="color:#999">Carregando seus amigos…</p>';
  var inMesa={};C.members.forEach(function(m){inMesa[m.id]=1});
  api('GET','/amigos').then(function(r){var a=(r&&r.amigos)||[];if(!a.length){il.innerHTML='<p style="color:#999">Você ainda não tem amigos pra convidar.</p>';return}
    il.innerHTML=a.map(function(u){var n=u.displayName||u.username||'Amigo';return '<label class="r"><img src="'+esc(u.avatarUrl||'')+'" onerror="this.style.visibility=\'hidden\'"><span>'+esc(n)+'</span>'+
      (inMesa[u.id]?'<button class="b red" data-rm="'+esc(u.id)+'">Tirar</button>':'<input type="checkbox" value="'+esc(u.id)+'">')+'</label>'}).join('');
    [].forEach.call(il.querySelectorAll('[data-rm]'),function(b){b.onclick=function(ev){ev.preventDefault();var id=b.getAttribute('data-rm');
      api('POST','/remover',{userIds:[id]}).then(function(m){if(m&&m.members)C.members=m.members.map(function(x){return {id:x.id}});openInv()}).catch(function(e){ie.textContent=e.message})}})
  }).catch(function(e){il.innerHTML='';ie.textContent=e.message})}
document.getElementById('ic').onclick=function(){inv.style.display='none'};
document.getElementById('io').onclick=function(){var ids=[].map.call(il.querySelectorAll('input:checked'),function(i){return i.value});
  if(!ids.length){ie.textContent='Marque pelo menos um amigo.';return}
  api('POST','/convidar',{userIds:ids}).then(function(m){if(m&&m.members)C.members=m.members.map(function(x){return {id:x.id}});inv.style.display='none'}).catch(function(e){ie.textContent=e.message})};
if(C.isMaster){var bi=document.getElementById('bi');bi.style.display='';bi.onclick=openInv;if(C.invite)openInv()}
</script></body></html>"""
    }
}
