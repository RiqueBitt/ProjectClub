package com.projectclub.android.ui.profile

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.offset
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.outlined.Chat
import androidx.compose.material.icons.outlined.Person
import androidx.compose.material.icons.outlined.PersonAdd
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.ModalBottomSheet
import androidx.compose.material3.Text
import androidx.compose.material3.rememberModalBottomSheetState
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import coil.compose.AsyncImage
import com.projectclub.android.Config
import com.projectclub.android.data.ProfileData
import com.projectclub.android.data.ProfileSummary
import com.projectclub.android.data.Repository
import com.projectclub.android.ui.common.Avatar
import com.projectclub.android.ui.common.GhostButton
import com.projectclub.android.ui.common.PillButton
import com.projectclub.android.ui.store.rememberAnimatedImageLoader
import com.projectclub.android.ui.theme.PC
import kotlinx.coroutines.launch
import kotlinx.serialization.json.buildJsonObject
import kotlinx.serialization.json.put

/** Abre o miniperfil de alguém (qualquer tela: avatar, nome, membro…). */
val LocalOpenUser = androidx.compose.runtime.staticCompositionLocalOf<(String) -> Unit> { {} }

/**
 * Miniperfil (igual ao do site, em folha que sobe de baixo): banner, avatar
 * com moldura, status, bio, insígnias e atalhos pra mensagem / amizade /
 * perfil completo. O efeito de perfil toca por cima.
 */
@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun MiniProfileSheet(
    repo: Repository, userId: String,
    onDismiss: () -> Unit, onFullProfile: (String) -> Unit, onMessage: (String) -> Unit,
) {
    val sheet = rememberModalBottomSheetState(skipPartiallyExpanded = true)
    val me by repo.me.collectAsState()
    val presence by repo.presence.collectAsState()
    val friends by repo.friends.collectAsState()
    val scope = rememberCoroutineScope()
    var profile by remember(userId) { mutableStateOf<ProfileData?>(null) }
    var failed by remember(userId) { mutableStateOf(false) }
    var info by remember { mutableStateOf<String?>(null) }
    LaunchedEffect(userId) {
        runCatching { repo.api.get<ProfileSummary>("/api/users/$userId/summary").profile }
            .onSuccess { profile = it; failed = it == null }.onFailure { failed = true }
    }
    val cached = repo.user(userId)
    val u = profile?.user?.toUser() ?: cached
    val isMe = userId == me?.id
    val friendship = friends.firstOrNull { it.user.id == userId }
    val loader = rememberAnimatedImageLoader()
    // Estilo de perfil e fonte do nome da Loja (null = visual padrão).
    val st = profileStyleOf(u?.profileStyle)
    val shopFont = rememberShopFont(u?.profileFont)
    val panelShape = RoundedCornerShape(st?.corner ?: 16.dp)

    ModalBottomSheet(onDismissRequest = onDismiss, sheetState = sheet, containerColor = st?.base ?: PC.Surface, dragHandle = null) {
        Box(Modifier.fillMaxWidth().then(if (st != null) Modifier.background(st.bg) else Modifier)) {
            Column(Modifier.fillMaxWidth().navigationBarsPadding()) {
                st?.let { StyleTitleBar(it) }
                // Banner (imagem, ou a cor do perfil)
                Box(Modifier.fillMaxWidth().height(118.dp).background(bannerBrush(u?.profileColor))) {
                    Config.media(u?.bannerUrl)?.let {
                        AsyncImage(it, null, imageLoader = loader, contentScale = ContentScale.Crop, modifier = Modifier.matchParentSize())
                    }
                    Box(Modifier.align(Alignment.TopCenter).padding(top = 8.dp).size(width = 40.dp, height = 4.dp).clip(CircleShape).background(Color(0x99FFFFFF)))
                }
                Box(Modifier.fillMaxWidth().padding(horizontal = 18.dp)) {
                    Box(Modifier.offset(y = (-44).dp).size(96.dp).clip(CircleShape).background(st?.base ?: PC.Surface), contentAlignment = Alignment.Center) {
                        Avatar(u, 82.dp, presence[userId] ?: if (isMe) "ONLINE" else "OFFLINE")
                    }
                }
                Column(Modifier.padding(start = 18.dp, end = 18.dp, top = 0.dp).offset(y = (-34).dp)) {
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        Text(u?.name ?: "…", style = com.projectclub.android.ui.common.nameStyled(nameTextStyle(MaterialTheme.typography.headlineSmall.copy(color = PC.Header), st, shopFont), u), fontWeight = FontWeight.Bold, maxLines = 1, overflow = TextOverflow.Ellipsis, modifier = Modifier.weight(1f, fill = false))
                        profile?.user?.tagEmoji?.let { Spacer(Modifier.width(6.dp)); Text(it) }
                    }
                    Text(listOfNotNull(u?.username?.let { "@$it" }, u?.pronouns?.takeIf { it.isNotBlank() }).joinToString(" · "), color = st?.muted ?: PC.Muted, style = MaterialTheme.typography.bodyMedium, fontFamily = st?.bodyFont)
                    u?.customStatus?.takeIf { it.isNotBlank() }?.let {
                        Spacer(Modifier.height(10.dp))
                        com.projectclub.android.ui.common.EmojiText(
                            listOfNotNull(u.customStatusEmoji, it).joinToString(" "), color = st?.text ?: PC.Text, fontFamily = st?.bodyFont,
                            modifier = Modifier.clip(RoundedCornerShape(st?.corner ?: 12.dp)).background(st?.panel ?: PC.Surface2)
                                .then(if (st != null) Modifier.border(1.dp, st.panelBorder, RoundedCornerShape(st.corner)) else Modifier)
                                .padding(horizontal = 12.dp, vertical = 8.dp),
                        )
                    }
                    Spacer(Modifier.height(12.dp))
                    Column(Modifier.fillMaxWidth().clip(panelShape).background(st?.panel ?: PC.Surface2).border(if (st?.key == "anime") 2.dp else 1.dp, st?.panelBorder ?: PC.Line, panelShape).padding(14.dp)) {
                        if (profile == null && !failed) {
                            CircularProgressIndicator(Modifier.size(22.dp).align(Alignment.CenterHorizontally), strokeWidth = 2.dp, color = PC.Brand)
                        } else {
                            val bio = u?.bio?.takeIf { it.isNotBlank() }
                            Text(if (st?.key == "anime") "✦ SOBRE MIM" else "SOBRE MIM", color = st?.header ?: PC.Muted, style = MaterialTheme.typography.labelSmall, fontFamily = st?.bodyFont)
                            Spacer(Modifier.height(4.dp))
                            com.projectclub.android.ui.common.EmojiText(bio ?: if (profile?.profileRestricted == true) "Perfil privado." else "Sem bio ainda.", color = if (bio != null) st?.text ?: PC.Text else st?.muted ?: PC.Muted, fontFamily = st?.bodyFont, maxLines = 6)
                            val badges = profile?.badges.orEmpty()
                            if (badges.isNotEmpty()) {
                                Spacer(Modifier.height(12.dp))
                                Text("INSÍGNIAS", color = st?.header ?: PC.Muted, style = MaterialTheme.typography.labelSmall, fontFamily = st?.bodyFont)
                                Spacer(Modifier.height(6.dp))
                                Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                                    badges.take(8).forEach { b ->
                                        // Mesmo desenho do site (BadgeIcon.jsx): ícone de traço colorido; imagem só se a staff enviou uma própria.
                                        val spec = com.projectclub.android.ui.common.StrokeIcons.badge(b.key, b.iconUrl, b.rarity, b.ageYears)
                                        if (spec != null) { com.projectclub.android.ui.common.StrokeIconTile(spec.first, spec.second, 30.dp); return@forEach }
                                        Box(Modifier.size(30.dp).clip(RoundedCornerShape(st?.corner?.coerceAtMost(8.dp) ?: 8.dp)).background(st?.base ?: PC.Surface3), contentAlignment = Alignment.Center) {
                                            val img = Config.media(b.iconUrl)
                                            if (img != null) AsyncImage(img, b.name, imageLoader = loader, modifier = Modifier.size(22.dp))
                                            else if (b.icon != null) Text(b.icon) else com.projectclub.android.ui.common.ArtIcon(com.projectclub.android.ui.common.PcArt.Medal, PC.Muted, Modifier.size(22.dp))
                                        }
                                    }
                                }
                            }
                            profile?.user?.accountLevel?.let { lvl ->
                                Spacer(Modifier.height(10.dp))
                                Text("Nível $lvl", color = st?.accent ?: PC.Brand, style = MaterialTheme.typography.labelLarge, fontWeight = FontWeight.Bold)
                            }
                        }
                    }
                    info?.let { Spacer(Modifier.height(8.dp)); Text(it, color = st?.accent ?: PC.Green, style = MaterialTheme.typography.bodySmall) }
                    Spacer(Modifier.height(14.dp))
                    if (!isMe) {
                        Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                            if (st != null) StyledButton(st, "Mensagem", { onMessage(userId) }, Modifier.weight(1f), icon = Icons.AutoMirrored.Outlined.Chat)
                            else PillButton("Mensagem", { onMessage(userId) }, Modifier.weight(1f), icon = Icons.AutoMirrored.Outlined.Chat)
                            if (friendship == null && u?.username != null) {
                                val add: () -> Unit = {
                                    scope.launch {
                                        runCatching { repo.api.postIgnore("/api/friends/request", buildJsonObject { put("username", u.username) }); repo.loadFriends() }
                                            .onSuccess { info = "Pedido de amizade enviado." }.onFailure { info = it.message }
                                    }
                                }
                                if (st != null) StyledButton(st, "Adicionar", add, Modifier.weight(1f), icon = Icons.Outlined.PersonAdd)
                                else GhostButton("Adicionar", add, Modifier.weight(1f), icon = Icons.Outlined.PersonAdd)
                            }
                        }
                        Spacer(Modifier.height(10.dp))
                    }
                    if (st != null) StyledButton(st, "Ver perfil completo", { onFullProfile(userId) }, Modifier.fillMaxWidth(), icon = Icons.Outlined.Person)
                    else GhostButton("Ver perfil completo", { onFullProfile(userId) }, Modifier.fillMaxWidth(), icon = Icons.Outlined.Person)
                    Spacer(Modifier.height(4.dp))
                }
            }
            st?.let { StyleOverlay(it, Modifier.matchParentSize().padding(top = 176.dp)) }
            // Efeitos de perfil saíram da Loja (no lugar: efeito de texto no nome).
        }
    }
}

private fun bannerBrush(hex: String?): Brush {
    val c = runCatching { Color(android.graphics.Color.parseColor(hex)) }.getOrNull() ?: PC.Brand
    return Brush.linearGradient(listOf(c, c.copy(alpha = 0.55f)))
}
