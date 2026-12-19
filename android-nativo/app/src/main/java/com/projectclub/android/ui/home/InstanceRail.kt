package com.projectclub.android.ui.home

import android.widget.Toast
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.projectclub.android.data.CommunityInfo
import com.projectclub.android.data.InstanceInfo
import com.projectclub.android.data.Repository
import com.projectclub.android.ui.theme.PC
import kotlinx.coroutines.launch

/**
 * Barra de servidores (dez/2026): as instâncias (Pública, Amigos, Empresarial...)
 * numa coluna à esquerda da lista de canais, no mesmo estilo do site — rosto
 * redondo que vira quadradinho na instância aberta, com a pílula branca na
 * borda. Só aparece pra quem tem acesso a mais de uma. Trocar usa o mesmo
 * [Repository.switchInstance] do seletor do topo (InstanceSwitcher.kt).
 */
@Composable
fun InstanceRail(repo: Repository, info: CommunityInfo?) {
    val list = info?.instances.orEmpty()
    if (list.size < 2) return
    val currentId = info?.instance ?: "publica"
    var busy by remember { mutableStateOf<String?>(null) }
    val scope = rememberCoroutineScope()
    val context = LocalContext.current

    Column(
        Modifier.width(72.dp).fillMaxHeight().background(PC.Bar).verticalScroll(rememberScrollState()).padding(vertical = 12.dp),
        horizontalAlignment = Alignment.CenterHorizontally,
        verticalArrangement = Arrangement.spacedBy(10.dp),
    ) {
        list.forEach { inst ->
            val current = inst.id == currentId
            InstanceRailItem(inst, current, busy == inst.id) {
                // Uma troca de cada vez (o toque duplo não manda dois pedidos).
                if (busy == null && !current) {
                    busy = inst.id
                    scope.launch {
                        runCatching { repo.switchInstance(inst.id) }
                            .onFailure {
                                repo.report("instance-switch", it)
                                Toast.makeText(context, "Não deu pra trocar de instância.", Toast.LENGTH_SHORT).show()
                            }
                        busy = null
                    }
                }
            }
        }
    }
}

@Composable
private fun InstanceRailItem(inst: InstanceInfo, current: Boolean, loading: Boolean, onClick: () -> Unit) {
    val initials = inst.name.split(" ").filter { it.isNotBlank() }.joinToString("") { it.take(1) }.take(2).uppercase()
    Box(Modifier.width(72.dp).height(52.dp)) {
        // Pílula na borda esquerda: só na instância aberta.
        if (current) {
            Box(
                Modifier.align(Alignment.CenterStart).width(4.dp).height(32.dp)
                    .clip(RoundedCornerShape(topEnd = 4.dp, bottomEnd = 4.dp)).background(PC.Header),
            )
        }
        Box(
            Modifier.align(Alignment.Center).size(48.dp)
                .clip(RoundedCornerShape(if (current) 16.dp else 24.dp))
                .background(if (current) PC.Brand else PC.Surface2)
                .clickable(onClick = onClick)
                .semantics { contentDescription = if (current) "${inst.name} (aberta)" else inst.name },
            contentAlignment = Alignment.Center,
        ) {
            if (loading) {
                CircularProgressIndicator(Modifier.size(22.dp), strokeWidth = 2.dp, color = PC.Header)
            } else {
                Text(
                    inst.icon?.takeIf { it.isNotBlank() } ?: initials,
                    fontSize = 22.sp, fontWeight = FontWeight.Bold, color = if (current) PC.OnBrand else PC.Header,
                )
            }
        }
    }
}
