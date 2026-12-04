package com.projectclub.android.ui.gamehub

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.outlined.MenuBook
import androidx.compose.material.icons.outlined.Casino
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.projectclub.android.data.Repository
import com.projectclub.android.ui.praca.BlackoutActivity
import com.projectclub.android.ui.praca.MesaActivity
import kotlinx.serialization.Serializable

@Serializable
private data class BoMesaMember(val id: String = "")

@Serializable
private data class BoMesa(val id: String, val name: String = "Mesa", val tipo: String? = null, val isMaster: Boolean = false, val members: List<BoMesaMember> = emptyList())

@Serializable
private data class BoMesas(val mesas: List<BoMesa> = emptyList())

private val BoRed = Color(0xFFE5383B)

/**
 * BLACKOUT na aba Jogos (igual ao JogosHub do site): abrir uma mesa, ver o
 * compêndio e as suas mesas. A mesa abre na tela da Mesa do app (voz + mesa).
 */
@Composable
internal fun BlackoutCard(repo: Repository) {
    val ctx = LocalContext.current
    var mesas by remember { mutableStateOf<List<BoMesa>?>(null) }
    var denied by remember { mutableStateOf(false) }
    LaunchedEffect(Unit) {
        runCatching { repo.api.get<BoMesas>("/api/blackout/mesas") }
            .onSuccess { mesas = it.mesas }.onFailure { mesas = emptyList(); denied = true }
    }
    val shape = RoundedCornerShape(24.dp)
    Column(
        Modifier.fillMaxWidth().clip(shape)
            .background(Brush.linearGradient(listOf(Color(0xFF1A0B0C), Color(0xFF0D0D10), Color(0xFF050506))))
            .border(1.dp, BoRed.copy(alpha = 0.35f), shape).padding(18.dp),
    ) {
        Text("B L A C K O U T", color = Color.White, fontWeight = FontWeight.Black, fontSize = 22.sp, letterSpacing = 2.sp)
        Text(
            "Fantasia urbana no Brasil depois do Apagão. Crie seu personagem, abra uma mesa e jogue com os amigos.",
            color = Color.White.copy(alpha = 0.7f), style = MaterialTheme.typography.bodySmall,
        )
        Spacer(Modifier.height(10.dp))
        listOf("🗺️ Mesa em 3D ou 2D, com tokens e neblina", "📜 Fichas com trilhas, poderes e level up", "🎲 Dois dados, dificuldade, estresse e a roleta", "🎙️ Voz com quem você convidar")
            .forEach { Text(it, color = Color.White.copy(alpha = 0.85f), style = MaterialTheme.typography.bodySmall) }
        Spacer(Modifier.height(14.dp))
        Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
            BoButton("Abrir uma mesa", Icons.Outlined.Casino, true, Modifier.weight(1f)) { BlackoutActivity.open(ctx, mesas = true) }
            BoButton("Compêndio", Icons.AutoMirrored.Outlined.MenuBook, false, Modifier.weight(1f)) { BlackoutActivity.open(ctx) }
        }
        Spacer(Modifier.height(14.dp))
        Text("Suas mesas", color = Color.White, fontWeight = FontWeight.Bold)
        Spacer(Modifier.height(6.dp))
        val list = mesas
        when {
            list == null -> Text("Carregando…", color = Color.White.copy(alpha = 0.5f), style = MaterialTheme.typography.bodySmall)
            denied -> Text("Abra o compêndio pra liberar o BLACKOUT na sua conta.", color = Color.White.copy(alpha = 0.5f), style = MaterialTheme.typography.bodySmall)
            list.isEmpty() -> Text("Nenhuma mesa ainda. Abra uma e convide a galera, ou espere um convite no privado.", color = Color.White.copy(alpha = 0.5f), style = MaterialTheme.typography.bodySmall)
            else -> Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                list.take(6).forEach { m ->
                    Row(
                        Modifier.fillMaxWidth().clip(RoundedCornerShape(14.dp)).background(Color.White.copy(alpha = 0.05f))
                            .clickable { MesaActivity.open(ctx, m.id) }.padding(horizontal = 12.dp, vertical = 10.dp),
                        verticalAlignment = Alignment.CenterVertically,
                    ) {
                        Box(Modifier.size(34.dp).clip(CircleShape).background(BoRed.copy(alpha = 0.18f)), contentAlignment = Alignment.Center) {
                            Icon(Icons.Outlined.Casino, null, tint = BoRed, modifier = Modifier.size(18.dp))
                        }
                        Spacer(Modifier.width(10.dp))
                        Column(Modifier.weight(1f)) {
                            Text(m.name, color = Color.White, fontWeight = FontWeight.SemiBold, maxLines = 1, overflow = TextOverflow.Ellipsis)
                            Text(
                                listOfNotNull(if (m.isMaster) "Você é o mestre" else "Convidado", m.tipo, "${m.members.size} na mesa").joinToString(" · "),
                                color = Color.White.copy(alpha = 0.55f), style = MaterialTheme.typography.labelSmall,
                            )
                        }
                        Text("Entrar", color = BoRed, fontWeight = FontWeight.Bold, style = MaterialTheme.typography.labelLarge)
                    }
                }
            }
        }
    }
}

@Composable
private fun BoButton(text: String, icon: ImageVector, filled: Boolean, modifier: Modifier, onClick: () -> Unit) {
    Row(
        modifier.height(44.dp).clip(CircleShape)
            .background(if (filled) BoRed else Color.White.copy(alpha = 0.08f))
            .border(1.dp, if (filled) BoRed else Color.White.copy(alpha = 0.2f), CircleShape)
            .clickable(onClick = onClick).padding(horizontal = 12.dp),
        horizontalArrangement = Arrangement.Center, verticalAlignment = Alignment.CenterVertically,
    ) {
        Icon(icon, null, tint = Color.White, modifier = Modifier.size(18.dp))
        Spacer(Modifier.width(6.dp))
        Text(text, color = Color.White, fontWeight = FontWeight.Bold, style = MaterialTheme.typography.labelLarge, maxLines = 1)
    }
}

