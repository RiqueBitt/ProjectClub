package com.projectclub.android.ui.store

import android.content.Intent
import android.net.Uri
import androidx.compose.animation.animateContentSize
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.outlined.ArrowBack
import androidx.compose.material.icons.filled.Check
import androidx.compose.material.icons.outlined.Bolt
import androidx.compose.material.icons.outlined.Casino
import androidx.compose.material.icons.outlined.EmojiEvents
import androidx.compose.material.icons.outlined.ExpandMore
import androidx.compose.material.icons.outlined.Home
import androidx.compose.material.icons.outlined.LocalOffer
import androidx.compose.material.icons.outlined.Palette
import androidx.compose.material.icons.outlined.Storefront
import androidx.compose.material.icons.outlined.StickyNote2
import androidx.compose.material.icons.outlined.WorkspacePremium
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.rotate
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.projectclub.android.data.Repository
import com.projectclub.android.ui.common.GhostButton
import com.projectclub.android.ui.common.PcTopBar
import com.projectclub.android.ui.common.PillButton
import com.projectclub.android.ui.nav.AppNav
import com.projectclub.android.ui.theme.PC
import kotlinx.serialization.Serializable

/*
 * Assinatura no app, igual à página /assinatura do site (pages/AssinaturaPage.jsx
 * e utils/subscriptionPlans.js): abertura (vira "Área VIP" pra quem assina),
 * os dois planos, o que cada vantagem faz, a tabela comparando e as perguntas.
 * O pagamento é por Pix no LivePix (abre no navegador). Mudou os planos no
 * site? Mude aqui também.
 */

@Serializable private data class SupInfo(val tier: String? = null)
@Serializable private data class SupShop(val supporter: SupInfo? = null)

private data class Plan(val id: String, val name: String, val price: String, val url: String, val tagline: String, val note: String?, val best: Boolean, val perks: List<String>)

private val PLANS = listOf(
    Plan(
        "SUBSCRIBER", "Assinante", "13,50", "https://livepix.gg/projectclubr/assinante", "O básico pra apoiar e se destacar.", null, false,
        listOf(
            "10% de desconto em todos os itens da Loja", "5% de bônus de XP", "Acesso ao passe do clube", "Acesso à loja exclusiva",
            "Pacote de 5 figurinhas personalizadas", "Insígnia exclusiva de Assinante", "Decoração exclusiva de Assinante",
            "Destaque na lista de membros", "Customização de chamada", "Personalização de cartão", "Pingente", "Placa de identificação",
            "Armário com 6 visuais de perfil",
        ),
    ),
    Plan(
        "SUPER", "Super Assinante", "20,50", "https://livepix.gg/projectclubr/super-assinante", "Tudo do Assinante, em dobro.",
        "Todas as vantagens de Assinante +", true,
        listOf(
            "20% de desconto em todos os itens da Loja", "15% de bônus de XP", "Pacote de 15 figurinhas personalizadas",
            "Insígnia exclusiva de Super Assinante", "Decoração exclusiva de Super Assinante", "BLACKOUT +", "Servidor particular",
        ),
    ),
)

private val HIGHLIGHTS: List<Triple<ImageVector, String, String>> = listOf(
    Triple(Icons.Outlined.LocalOffer, "Desconto em toda a Loja", "10% ou 20% de desconto em todos os itens, aplicado sozinho na hora de comprar."),
    Triple(Icons.Outlined.Bolt, "Suba de nível mais rápido", "Bônus de XP em tudo que dá XP: mensagens, calls, missões e eventos."),
    Triple(Icons.Outlined.EmojiEvents, "Passe do clube", "A temporada do passe com recompensas a cada nível, só para quem assina."),
    Triple(Icons.Outlined.Storefront, "Loja exclusiva", "Itens que não são vendidos: ficam liberados enquanto você assina."),
    Triple(Icons.Outlined.StickyNote2, "Figurinhas personalizadas", "Suas próprias figurinhas para usar no chat: 5 ou 15, conforme o plano."),
    Triple(Icons.Outlined.Palette, "Customização de chamada", "O seu quadradinho na call com banner ou imagem sua, moldura, cor ao falar e mais."),
    Triple(Icons.Outlined.Home, "Servidor particular", "Um espaço só seu e dos seus amigos dentro do Project Club, exclusivo do Super Assinante."),
    Triple(Icons.Outlined.Casino, "BLACKOUT +", "Vantagens extras no RPG do clube para quem é Super Assinante."),
    Triple(Icons.Outlined.WorkspacePremium, "Insígnia, decoração e destaque", "Insígnia e decoração de avatar exclusivas e destaque na lista de membros."),
)

// [vantagem, grátis, assinante, super]: "✓" = sim, "" = não.
private val COMPARE = listOf(
    listOf("Personalização básica do perfil", "✓", "✓", "✓"),
    listOf("Desconto na Loja", "", "10%", "20%"),
    listOf("Bônus de XP", "", "+5%", "+15%"),
    listOf("Passe do clube", "", "✓", "✓"),
    listOf("Loja exclusiva", "", "✓", "✓"),
    listOf("Figurinhas personalizadas", "", "5", "15"),
    listOf("Insígnia exclusiva", "", "Assinante", "Super"),
    listOf("Decoração de avatar exclusiva", "", "Assinante", "Super"),
    listOf("Destaque na lista de membros", "", "✓", "✓"),
    listOf("Customização de chamada", "", "✓", "✓"),
    listOf("Personalização de cartão", "", "✓", "✓"),
    listOf("Pingente", "", "✓", "✓"),
    listOf("Placa de identificação", "", "✓", "✓"),
    listOf("Armário (6 visuais de perfil)", "", "✓", "✓"),
    listOf("Servidor particular", "", "", "✓"),
    listOf("BLACKOUT +", "", "", "✓"),
    listOf("Preço", "R$ 0", "R$ 13,50", "R$ 20,50"),
)

private val FAQ = listOf(
    "Como eu assino?" to "Toque em \"Assinar\" no plano que quiser. O pagamento é por Pix, pelo LivePix. Depois de pagar, a equipe libera as vantagens na sua conta.",
    "Quanto tempo vale?" to "Um mês por pagamento. Para continuar, é só pagar de novo no mês seguinte (o botão vira \"Renovar\"). Não tem cobrança automática.",
    "Posso trocar de plano?" to "Pode. Pague o outro plano e avise a equipe: as vantagens passam a ser as do plano novo.",
    "Gemas servem para assinar?" to "Não. Gemas são a moeda da plataforma e servem para a Loja. A assinatura é paga só por Pix.",
    "O que continua grátis?" to "Toda a personalização básica: cores, fontes padrão, banner, bio, status e o resto do perfil. A assinatura é um extra para quem quer apoiar.",
)

private val Gold = Color(0xFFF5C451)
private val GoldDeep = Color(0xFFB8860B)
private val Purple = Color(0xFFB26CFF)

@Composable
fun AssinaturaScreen(repo: Repository, nav: AppNav) {
    val ctx = LocalContext.current
    var tier by remember { mutableStateOf("NONE") }
    LaunchedEffect(Unit) { runCatching { repo.api.get<SupShop>("/api/decorations/shop") }.onSuccess { tier = it.supporter?.tier ?: "NONE" } }
    val me by repo.me.collectAsState()
    val subscribed = tier != "NONE"
    fun openPlan(p: Plan) = runCatching { ctx.startActivity(Intent(Intent.ACTION_VIEW, Uri.parse(p.url)).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)) }
    var faqOpen by remember { mutableIntStateOf(0) }

    Column(Modifier.fillMaxSize().background(PC.Bg)) {
        PcTopBar("Assinatura", Icons.Outlined.WorkspacePremium, navigation = { IconButton(onClick = nav::back) { Icon(Icons.AutoMirrored.Outlined.ArrowBack, "Voltar", tint = PC.Text) } })
        LazyColumn(Modifier.fillMaxSize(), contentPadding = PaddingValues(16.dp), verticalArrangement = Arrangement.spacedBy(16.dp)) {
            // Abertura
            item(key = "hero") {
                Column(
                    Modifier.fillMaxWidth().clip(RoundedCornerShape(24.dp))
                        .background(Brush.linearGradient(listOf(Color(0xFF2A1E05), Color(0xFF14100A), Color(0xFF0B0B0C))))
                        .border(1.dp, Gold.copy(alpha = 0.35f), RoundedCornerShape(24.dp)).padding(22.dp),
                    horizontalAlignment = Alignment.CenterHorizontally,
                ) {
                    Box(Modifier.size(64.dp).clip(CircleShape).background(Gold.copy(alpha = 0.15f)), contentAlignment = Alignment.Center) {
                        Icon(Icons.Outlined.WorkspacePremium, null, tint = Gold, modifier = Modifier.size(36.dp))
                    }
                    Spacer(Modifier.height(12.dp))
                    if (subscribed) Text("ÁREA VIP", color = Gold, fontWeight = FontWeight.Black, letterSpacing = 3.sp, style = MaterialTheme.typography.labelMedium)
                    Text(
                        if (subscribed) "Bem-vindo à Área VIP" else "Desbloqueie mais com a Assinatura",
                        color = Color.White, fontWeight = FontWeight.Black, fontSize = 24.sp, textAlign = TextAlign.Center,
                    )
                    Spacer(Modifier.height(6.dp))
                    Text(
                        if (subscribed) "Suas vantagens estão ativas: desconto na Loja, mais XP, o passe do clube, a loja exclusiva e tudo do seu plano."
                        else "Apoie o Project Club e ganhe desconto na Loja, mais XP, o passe do clube, a loja exclusiva e um visual que ninguém mais tem.",
                        color = Color.White.copy(alpha = 0.72f), textAlign = TextAlign.Center, style = MaterialTheme.typography.bodyMedium,
                    )
                    if (subscribed) {
                        Spacer(Modifier.height(10.dp))
                        val nm = me?.displayName?.let { ", $it" } ?: ""
                        Text("Você é ${if (tier == "SUPER") "Super Assinante" else "Assinante"}$nm. Obrigado por apoiar!", color = Gold, fontWeight = FontWeight.SemiBold, textAlign = TextAlign.Center)
                    }
                    Spacer(Modifier.height(16.dp))
                    GhostButton("Ir para a Loja", { nav.store() }, icon = Icons.Outlined.Storefront)
                }
            }
            // Planos
            PLANS.forEach { p ->
                item(key = "plan-" + p.id) {
                    val mine = tier == p.id
                    val accent = if (p.best) Gold else Purple
                    Column(
                        Modifier.fillMaxWidth().clip(RoundedCornerShape(22.dp)).background(PC.Surface)
                            .border(if (mine || p.best) 2.dp else 1.dp, if (mine || p.best) accent else PC.Line, RoundedCornerShape(22.dp)).padding(18.dp),
                    ) {
                        Row(verticalAlignment = Alignment.CenterVertically) {
                            Box(Modifier.size(40.dp).clip(CircleShape).background(accent.copy(alpha = 0.16f)), contentAlignment = Alignment.Center) {
                                Icon(Icons.Outlined.WorkspacePremium, null, tint = accent, modifier = Modifier.size(22.dp))
                            }
                            Spacer(Modifier.width(12.dp))
                            Column(Modifier.weight(1f)) {
                                Text(p.name, color = PC.Header, fontWeight = FontWeight.Black, fontSize = 20.sp)
                                Text(p.tagline, color = PC.Muted, style = MaterialTheme.typography.bodySmall)
                            }
                            if (mine) Tag("Seu plano", accent) else if (p.best) Tag("Mais vantagens", accent)
                        }
                        Spacer(Modifier.height(12.dp))
                        Row(verticalAlignment = Alignment.Bottom) {
                            Text("R$ ${p.price}", color = PC.Header, fontWeight = FontWeight.Black, fontSize = 30.sp)
                            Text("/mês", color = PC.Muted, modifier = Modifier.padding(start = 4.dp, bottom = 5.dp))
                        }
                        p.note?.let { Text(it, color = accent, fontWeight = FontWeight.SemiBold, style = MaterialTheme.typography.bodySmall, modifier = Modifier.padding(top = 4.dp)) }
                        Spacer(Modifier.height(10.dp))
                        p.perks.forEach { perk ->
                            Row(Modifier.padding(vertical = 3.dp), verticalAlignment = Alignment.Top) {
                                Icon(Icons.Filled.Check, null, tint = accent, modifier = Modifier.size(17.dp).padding(top = 2.dp))
                                Spacer(Modifier.width(8.dp))
                                Text(perk, color = PC.Text, style = MaterialTheme.typography.bodyMedium)
                            }
                        }
                        Spacer(Modifier.height(14.dp))
                        PillButton("${if (mine) "Renovar" else "Assinar"} ${p.name}", { openPlan(p) }, Modifier.fillMaxWidth(), color = if (p.best) GoldDeep else Purple.copy(alpha = 0.85f))
                    }
                }
            }
            // O que você ganha
            item(key = "hl-title") { SectionTitle("O que você ganha") }
            HIGHLIGHTS.forEach { (icon, title, text) ->
                item(key = "hl-$title") {
                    Row(
                        Modifier.fillMaxWidth().clip(RoundedCornerShape(18.dp)).background(PC.Surface).border(1.dp, PC.Line, RoundedCornerShape(18.dp)).padding(14.dp),
                        verticalAlignment = Alignment.CenterVertically,
                    ) {
                        Box(Modifier.size(42.dp).clip(RoundedCornerShape(12.dp)).background(Gold.copy(alpha = 0.12f)), contentAlignment = Alignment.Center) {
                            Icon(icon, null, tint = Gold, modifier = Modifier.size(22.dp))
                        }
                        Spacer(Modifier.width(12.dp))
                        Column {
                            Text(title, color = PC.Header, fontWeight = FontWeight.Bold)
                            Text(text, color = PC.Muted, style = MaterialTheme.typography.bodySmall)
                        }
                    }
                }
            }
            // Compare os planos
            item(key = "cmp-title") { SectionTitle("Compare os planos") }
            item(key = "cmp") {
                val cols = listOf(Pair("Grátis", "NONE"), Pair("Assinante", "SUBSCRIBER"), Pair("Super", "SUPER"))
                Column(Modifier.fillMaxWidth().clip(RoundedCornerShape(18.dp)).background(PC.Surface).border(1.dp, PC.Line, RoundedCornerShape(18.dp)).horizontalScroll(rememberScrollState())) {
                    Row(Modifier.padding(horizontal = 12.dp, vertical = 10.dp)) {
                        Text("Vantagem", color = PC.Muted, fontWeight = FontWeight.Bold, modifier = Modifier.width(170.dp), style = MaterialTheme.typography.labelMedium)
                        cols.forEach { (label, id) ->
                            Text(label, color = if (tier == id) Gold else PC.Header, fontWeight = FontWeight.Bold, textAlign = TextAlign.Center, modifier = Modifier.width(84.dp), style = MaterialTheme.typography.labelMedium)
                        }
                    }
                    COMPARE.forEachIndexed { i, r ->
                        Row(Modifier.background(if (i % 2 == 0) Color.White.copy(alpha = 0.03f) else Color.Transparent).padding(horizontal = 12.dp, vertical = 9.dp), verticalAlignment = Alignment.CenterVertically) {
                            Text(r[0], color = PC.Text, modifier = Modifier.width(170.dp), style = MaterialTheme.typography.bodySmall)
                            (1..3).forEach { c ->
                                val v = r[c]
                                Box(Modifier.width(84.dp), contentAlignment = Alignment.Center) {
                                    when (v) {
                                        "✓" -> Icon(Icons.Filled.Check, "Sim", tint = PC.Green, modifier = Modifier.size(18.dp))
                                        "" -> Text("—", color = PC.Muted)
                                        else -> Text(v, color = PC.Header, fontWeight = FontWeight.SemiBold, style = MaterialTheme.typography.bodySmall, textAlign = TextAlign.Center)
                                    }
                                }
                            }
                        }
                    }
                }
            }
            // Perguntas
            item(key = "faq-title") { SectionTitle("Perguntas frequentes") }
            FAQ.forEachIndexed { i, (q, a) ->
                item(key = "faq-$i") {
                    val open = faqOpen == i
                    Column(
                        Modifier.fillMaxWidth().clip(RoundedCornerShape(16.dp)).background(PC.Surface).border(1.dp, PC.Line, RoundedCornerShape(16.dp))
                            .clickable { faqOpen = if (open) -1 else i }.padding(14.dp).animateContentSize(),
                    ) {
                        Row(verticalAlignment = Alignment.CenterVertically) {
                            Text(q, color = PC.Header, fontWeight = FontWeight.SemiBold, modifier = Modifier.weight(1f))
                            Icon(Icons.Outlined.ExpandMore, null, tint = PC.Muted, modifier = Modifier.rotate(if (open) 180f else 0f))
                        }
                        if (open) Text(a, color = PC.Muted, style = MaterialTheme.typography.bodyMedium, modifier = Modifier.padding(top = 8.dp))
                    }
                }
            }
            item(key = "final") {
                Column(Modifier.fillMaxWidth().padding(vertical = 8.dp).navigationBarsPadding(), horizontalAlignment = Alignment.CenterHorizontally) {
                    Text("Pronto para apoiar?", color = PC.Header, fontWeight = FontWeight.Black, fontSize = 20.sp)
                    Text("Escolha um plano: o pagamento é por Pix e as vantagens chegam na sua conta.", color = PC.Muted, textAlign = TextAlign.Center, style = MaterialTheme.typography.bodySmall)
                }
            }
        }
    }
}

@Composable
private fun SectionTitle(text: String) = Text(text, color = PC.Header, fontWeight = FontWeight.Black, fontSize = 20.sp, modifier = Modifier.padding(top = 6.dp))

@Composable
private fun Tag(text: String, color: Color) = Text(
    text, color = color, fontWeight = FontWeight.Bold, style = MaterialTheme.typography.labelSmall,
    modifier = Modifier.clip(CircleShape).background(color.copy(alpha = 0.15f)).padding(horizontal = 10.dp, vertical = 4.dp),
)
