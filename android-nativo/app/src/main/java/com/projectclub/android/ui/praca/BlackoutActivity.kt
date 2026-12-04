package com.projectclub.android.ui.praca

import android.content.Context
import android.content.Intent
import android.net.Uri
import androidx.lifecycle.lifecycleScope
import com.projectclub.android.App
import com.projectclub.android.Config
import kotlinx.coroutines.launch
import kotlinx.serialization.Serializable

@Serializable
internal data class BlackoutSession(val ticket: String = "", val ready: Boolean = true)

/**
 * Compêndio do RPG BLACKOUT (instância BLACKOUT), em tela cheia.
 *
 * Não abre a casca do site: o app (já logado) pede um passe de uso único em
 * POST /api/blackout/session e o WebView abre /blackout/?t=<passe> — o
 * servidor troca pelo cookie do compêndio (ver server/src/routes/blackoutSite.js).
 * Sem acesso à instância, o servidor recusa e a tela mostra o aviso.
 * "Baixar PDF", "Backup .json" e "Abrir ficha" usam o suporte a arquivos da SiteActivity.
 */
class BlackoutActivity : SiteActivity() {
    override val path: String get() = "/blackout/"
    override val loadingText: String get() = "Abrindo o BLACKOUT…"

    override fun open() {
        showLoading(loadingText)
        lifecycleScope.launch {
            try {
                val s: BlackoutSession = (application as App).repo.api.post("/api/blackout/session")
                // "Abrir uma mesa" (Jogos → BLACKOUT): já abre a lista de mesas do compêndio.
                val lobby = if (intent?.getBooleanExtra(EXTRA_MESAS, false) == true) "#mesa" else ""
                web.loadUrl("${Config.baseUrl}/blackout/?t=${Uri.encode(s.ticket)}$lobby")
            } catch (e: Exception) {
                showLoadingError(e.message ?: "Sem acesso ao BLACKOUT.")
            }
        }
    }

    // O compêndio manda pra /mesa/<id> ao abrir/entrar numa mesa: abre a Mesa do app (voz + mesa).
    override fun interceptUrl(url: Uri): Boolean {
        val (id, invite) = MesaActivity.parse(url) ?: return false
        MesaActivity.open(this, id, invite)
        return true
    }

    companion object {
        const val EXTRA_MESAS = "mesas"
        fun open(context: Context, mesas: Boolean = false) =
            context.startActivity(Intent(context, BlackoutActivity::class.java).putExtra(EXTRA_MESAS, mesas).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
    }
}
