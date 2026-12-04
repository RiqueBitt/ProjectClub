package com.projectclub.android.ui.home

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.Casino
import androidx.compose.material.icons.outlined.Lock
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateMapOf
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import com.projectclub.android.data.Repository
import com.projectclub.android.ui.common.Avatar
import com.projectclub.android.ui.praca.MesaActivity
import com.projectclub.android.ui.theme.PC
import kotlinx.coroutines.delay
import kotlinx.coroutines.flow.filter
import org.json.JSONArray
import org.json.JSONObject

private data class LiveMesa(val id: String, val name: String, val masterId: String?, val members: List<String>, val people: List<String>)

private fun JSONArray?.strings(): List<String> = if (this == null) emptyList() else (0 until length()).mapNotNull { optString(it).takeIf(String::isNotBlank) }
private fun parseMesa(o: JSONObject?): LiveMesa? {
    val id = o?.optString("id")?.takeIf { it.isNotBlank() } ?: return null
    return LiveMesa(id, o.optString("name", "Mesa"), o.optString("masterId").takeIf { it.isNotBlank() }, o.optJSONArray("members").strings(), o.optJSONArray("people").strings())
}

/**
 * Mesas do BLACKOUT com gente na voz, no topo da lista de canais (igual ao
 * ActiveMesas.jsx do site: bomesa:active + bomesa:active-update). Só o mestre
 * e os convidados entram; os outros veem com cadeado.
 */
@Composable
internal fun ActiveMesas(repo: Repository) {
    val ctx = LocalContext.current
    val me by repo.me.collectAsState()
    val connected by repo.realtime.connected.collectAsState()
    val mesas = remember { mutableStateMapOf<String, LiveMesa>() }
    fun load() = repo.realtime.emitObjectWithAck("bomesa:active", JSONObject()) { r ->
        val list = r?.optJSONArray("mesas") ?: return@emitObjectWithAck
        val fresh = (0 until list.length()).mapNotNull { parseMesa(list.optJSONObject(it)) }.filter { it.people.isNotEmpty() }
        android.os.Handler(android.os.Looper.getMainLooper()).post { mesas.clear(); fresh.forEach { mesas[it.id] = it } }
    }
    // Confere de tempos em tempos (mesa que esvaziou some) e quando a conexão volta.
    LaunchedEffect(connected) { if (connected) while (true) { load(); delay(15_000) } }
    LaunchedEffect(Unit) {
        repo.realtime.events.filter { it.name == "bomesa:active-update" }.collect { e ->
            val m = parseMesa(runCatching { JSONObject(e.data.toString()) }.getOrNull()) ?: return@collect
            if (m.people.isEmpty()) mesas.remove(m.id) else mesas[m.id] = m
        }
    }
    if (mesas.isEmpty()) return
    Column(Modifier.padding(horizontal = 10.dp, vertical = 6.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
        mesas.values.forEach { m ->
            val can = m.masterId == me?.id || me?.id in m.members
            Row(
                Modifier.fillMaxWidth().clip(RoundedCornerShape(14.dp))
                    .background(Color(0xFFE5383B).copy(alpha = if (can) 0.10f else 0.04f))
                    .border(1.dp, Color(0xFFE5383B).copy(alpha = if (can) 0.35f else 0.12f), RoundedCornerShape(14.dp))
                    .clickable(enabled = can) { MesaActivity.open(ctx, m.id) }.padding(horizontal = 10.dp, vertical = 8.dp),
                verticalAlignment = Alignment.CenterVertically,
            ) {
                Box(Modifier.size(32.dp).clip(CircleShape).background(Color(0xFFE5383B).copy(alpha = 0.18f)), contentAlignment = Alignment.Center) {
                    Icon(Icons.Outlined.Casino, null, tint = Color(0xFFE5383B), modifier = Modifier.size(18.dp))
                }
                Spacer(Modifier.width(10.dp))
                Column(Modifier.weight(1f)) {
                    Text(m.name, color = if (can) PC.Header else PC.Muted, fontWeight = FontWeight.Bold, maxLines = 1, overflow = TextOverflow.Ellipsis)
                    Text(
                        "Mesa de BLACKOUT · ${m.people.size} na mesa" + if (can) "" else " · só convidados",
                        color = PC.Muted, style = MaterialTheme.typography.labelSmall, maxLines = 1,
                    )
                }
                Row(horizontalArrangement = Arrangement.spacedBy(2.dp)) {
                    m.people.take(4).forEach { id -> Avatar(repo.user(id), 20.dp) }
                }
                if (!can) Icon(Icons.Outlined.Lock, "Só convidados", tint = PC.Faint, modifier = Modifier.padding(start = 6.dp).size(16.dp))
            }
        }
    }
}
