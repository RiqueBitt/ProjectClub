package com.projectclub.android.ui.common

import android.content.Context
import android.graphics.Typeface
import androidx.compose.animation.core.LinearEasing
import androidx.compose.animation.core.RepeatMode
import androidx.compose.animation.core.animateFloat
import androidx.compose.animation.core.infiniteRepeatable
import androidx.compose.animation.core.rememberInfiniteTransition
import androidx.compose.animation.core.tween
import androidx.compose.material3.LocalTextStyle
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Shadow
import androidx.compose.ui.graphics.TileMode
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.Font
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.TextUnit
import androidx.compose.ui.unit.isSpecified
import androidx.compose.ui.unit.sp
import com.projectclub.android.LowEnd
import com.projectclub.android.R
import com.projectclub.android.data.User
import com.projectclub.android.ui.profile.rememberShopFont
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import java.io.File

/**
 * Nome estilizado igual ao site (client/src/utils/nameStyle.js):
 * - fonte grátis escolhida no perfil (User.profileNameFont) ou a fonte
 *   comprada na Loja (User.profileFont), que vale no lugar dela;
 * - os 17 efeitos de nome (Néon, Gradiente, Pop, Arco-íris, Glitch, Gelo,
 *   Fogo, Metálico, Dourado, Brilho...) com as cores da pessoa
 *   (profileNameColor, profileNameColor2, profileNameColors);
 * - os efeitos de texto da Loja (FX_*, ui/common/NameFx.kt).
 * Com [animate] os que mexem no site (arco-íris, néon, glitch, brilho,
 * fogo e os FX) também mexem aqui. Em celular fraco tudo fica parado.
 */

private const val DEF_COLOR = "#F2894D"
private val DEFAULTS = mapOf("profileNameFont" to "NORMAL", "profileNameEffect" to "SOLID", "profileNameColor" to "#1877F2", "profileNameColor2" to "#FFFFFF")

/** A pessoa mexeu no estilo do nome? (igual hasCustomNameStyle do site: senão o nome fica com a cor normal da tela). */
fun hasCustomNameStyle(u: User?): Boolean {
    if (u == null) return false
    val v = mapOf("profileNameFont" to u.profileNameFont, "profileNameEffect" to u.profileNameEffect, "profileNameColor" to u.profileNameColor, "profileNameColor2" to u.profileNameColor2)
    return v.any { (k, x) -> !x.isNullOrBlank() && x != DEFAULTS[k] } || !u.profileFont.isNullOrBlank()
}

fun hexColor(hex: String?): Color? = runCatching {
    val h = hex?.trim()?.removePrefix("#") ?: return null
    when (h.length) {
        3 -> Color(android.graphics.Color.parseColor("#" + h.map { "$it$it" }.joinToString("")))
        6, 8 -> Color(android.graphics.Color.parseColor("#$h"))
        else -> null
    }
}.getOrNull()

private val MULTI_DEFAULTS = mapOf(
    "RAINBOW" to listOf("#ff5757", "#ffb443", "#ffe75e", "#61e786", "#4c9fff", "#b26cff"),
    "GLITCH" to listOf("#ff3b3b", "#3bd6ff"),
)
private fun multiColors(u: User, effect: String): List<Color> {
    val def = MULTI_DEFAULTS[effect] ?: return emptyList()
    val raw = u.profileNameColors
    val list = runCatching {
        val a = org.json.JSONArray(raw ?: return@runCatching null)
        (0 until a.length()).map { a.getString(it) }.takeIf { it.size == def.size }
    }.getOrNull() ?: def
    return list.mapNotNull { hexColor(it) }.ifEmpty { def.mapNotNull { hexColor(it) } }
}

// ---------- Fontes do nome (as mesmas 16 do site) ----------
// O site carrega do Google Fonts; aqui o app pede a mesma família pro
// Google Fonts no formato .ttf (o que o Android abre), guarda no aparelho e
// usa dali em diante. Bebas Neue já vem dentro do app.
private val GOOGLE_FAMILY = mapOf(
    "PIXEL" to "Press Start 2P", "CARTOON" to "Bangers", "MEDIEVAL" to "MedievalSharp", "HANDWRITING" to "Permanent Marker",
    "CREEPY" to "Creepster", "FUTURISTIC" to "Orbitron:700", "SIGNATURE" to "Pacifico", "ROUNDED" to "Righteous",
    "CASUAL_SCRIPT" to "Caveat:700", "RETRO_NEON" to "Monoton", "URBAN" to "Bungee", "ELEGANT_SERIF" to "Playfair Display:700",
    "PLAYFUL" to "Fredoka One", "BOLD_SCRIPT" to "Lobster",
)
private val SIZE_SCALE = mapOf("PIXEL" to 0.75f, "CARTOON" to 0.8f, "CREEPY" to 0.8f, "BOLD_CONDENSED" to 0.85f, "ROUNDED" to 0.85f, "RETRO_NEON" to 0.85f, "URBAN" to 0.85f)
private val nameFontCache = java.util.concurrent.ConcurrentHashMap<String, Typeface>()
private val failedFonts = java.util.Collections.newSetFromMap(java.util.concurrent.ConcurrentHashMap<String, Boolean>())

private suspend fun downloadGoogleFont(ctx: Context, key: String, family: String): Typeface? = withContext(Dispatchers.IO) {
    runCatching {
        val dir = File(ctx.filesDir, "name-fonts").apply { mkdirs() }
        val file = File(dir, "$key.ttf")
        if (!file.exists() || file.length() == 0L) {
            val css = java.net.URL("https://fonts.googleapis.com/css?family=" + java.net.URLEncoder.encode(family, "UTF-8").replace("+", "%20").replace("%3A", ":"))
                .openConnection().apply { connectTimeout = 8000; readTimeout = 10000; setRequestProperty("User-Agent", "Mozilla/4.0") }
                .getInputStream().bufferedReader().use { it.readText() }
            val url = Regex("""url\((https://[^)]+\.ttf)\)""").find(css)?.groupValues?.get(1) ?: return@runCatching null
            java.net.URL(url).openConnection().apply { connectTimeout = 8000; readTimeout = 15000 }.getInputStream().use { inp ->
                file.outputStream().use { inp.copyTo(it) }
            }
        }
        Typeface.createFromFile(file)
    }.getOrNull()
}

@Composable
fun rememberNameFont(key: String?): FontFamily? {
    if (key.isNullOrBlank() || key == "NORMAL") return null
    if (key == "BOLD_CONDENSED") return remember { FontFamily(Font(R.font.bebas_neue)) }
    val family = GOOGLE_FAMILY[key] ?: return null
    val ctx = LocalContext.current
    var tf by remember(key) { mutableStateOf(nameFontCache[key]) }
    LaunchedEffect(key) {
        if (tf == null && key !in failedFonts) {
            val t = downloadGoogleFont(ctx.applicationContext, key, family)
            if (t != null) { nameFontCache[key] = t; tf = t } else failedFonts += key
        }
    }
    return tf?.let { remember(it) { FontFamily(it) } }
}

/**
 * Estilo completo do nome de [u] por cima de [base]. Sem estilo próprio,
 * devolve [base] com a cor [fallback] (ou a cor do base).
 */
@Composable
fun userNameStyle(u: User?, base: TextStyle, animate: Boolean = true, fallback: Color? = null): TextStyle {
    val ctx = LocalContext.current
    val anim = animate && !remember { LowEnd.isLowEnd(ctx) }
    val shopFont = rememberShopFont(u?.profileFont)
    val freeFont = rememberNameFont(u?.profileNameFont)
    if (u == null || !hasCustomNameStyle(u)) return if (fallback != null) base.copy(color = fallback) else base
    var t = base
    val font = shopFont ?: freeFont
    if (font != null) t = t.copy(fontFamily = font)
    if (shopFont == null) SIZE_SCALE[u.profileNameFont]?.let { s -> if (t.fontSize.isSpecified) t = t.copy(fontSize = t.fontSize * s) }
    val effect = u.profileNameEffect ?: "SOLID"
    nameFxStyle(effect, anim)?.let { return t.merge(it) }
    val c1 = hexColor(u.profileNameColor) ?: hexColor(DEF_COLOR)!!
    val c2 = hexColor(u.profileNameColor2) ?: Color.White
    // Um relógio só por nome (0..1), usado pelos efeitos que mexem.
    val needsClock = anim && effect in setOf("RAINBOW", "NEON", "GLITCH", "SHINE", "FIRE", "GRADIENT", "METALLIC", "GOLD", "ICE")
    val p = if (needsClock) {
        val tr = rememberInfiniteTransition(label = "nome")
        tr.animateFloat(0f, 1f, infiniteRepeatable(tween(if (effect == "GLITCH") 900 else 3200, easing = LinearEasing), RepeatMode.Restart), label = "p").value
    } else 0f
    val wave = kotlin.math.sin(p * 2 * Math.PI).toFloat()
    fun glow(c: Color, r: Float) = Shadow(c, Offset.Zero, r)
    fun flowing(colors: List<Color>, span: Float = 360f) = Brush.linearGradient(colors, start = Offset(p * span * 2, 0f), end = Offset(p * span * 2 + span, 0f), tileMode = TileMode.Mirror)
    return when (effect) {
        "NEON" -> t.copy(color = c1, shadow = glow(c1, 14f + 8f * wave))
        "GRADIENT" -> t.copy(brush = flowing(listOf(c1, c2)))
        "POP" -> t.copy(color = c2, shadow = Shadow(c1, Offset(4f, 4f), 0f))
        "SKETCH" -> t.copy(color = c1, shadow = Shadow(c1.copy(alpha = 0.55f), Offset(2f, 2f), 0f), letterSpacing = 0.5.sp)
        "SHADOW_3D" -> t.copy(color = c1, shadow = Shadow(c2, Offset(4f, 4f), 2f))
        "OUTLINE" -> t.copy(color = c1, drawStyle = Stroke(width = 3f))
        "RAINBOW" -> t.copy(brush = flowing(multiColors(u, "RAINBOW").let { it + it.first() }, 520f))
        "GLITCH" -> {
            val (g1, g2) = multiColors(u, "GLITCH").let { (it.getOrNull(0) ?: Color.Red) to (it.getOrNull(1) ?: Color.Cyan) }
            val jump = if (anim) (if (p < 0.12f) 3f else if (p in 0.5f..0.58f) -3f else 1.5f) else 2f
            t.copy(color = c1, shadow = Shadow(if (p < 0.5f) g1 else g2, Offset(jump, 0f), 0f))
        }
        "ICE" -> t.copy(brush = Brush.verticalGradient(listOf(Color.White, c1)), shadow = glow(c1.copy(alpha = 0.4f), 16f))
        "FIRE" -> t.copy(brush = Brush.verticalGradient(listOf(Color(0xFFFFD23F), c1), startY = -10f * wave), shadow = glow(c1.copy(alpha = 0.55f), 18f + 6f * wave))
        "METALLIC" -> t.copy(brush = Brush.verticalGradient(listOf(Color(0xFFF5F5F5), c1, Color.White, c2)))
        "GOLD" -> t.copy(brush = Brush.verticalGradient(listOf(Color(0xFFFFF6D5), Color(0xFFD4AF37), Color(0xFFFFF6D5), Color(0xFFB8860B), Color(0xFFF5D576))), shadow = Shadow(Color(0x4D000000), Offset(0f, 2f), 3f))
        "SHINE" -> t.copy(color = c1, shadow = glow(c1.copy(alpha = 0.33f + 0.2f * wave), 10f))
        "EMBOSS" -> t.copy(color = c1, shadow = Shadow(Color(0x99000000), Offset(-1.5f, -1.5f), 1f))
        "DOUBLE_STROKE" -> t.copy(color = c1, shadow = Shadow(c2, Offset(0f, 0f), 4f))
        else -> t.copy(color = c1)
    }
}

/** Nome pronto pra usar em listas, chat, call etc. */
@Composable
fun StyledName(
    u: User?, modifier: Modifier = Modifier, style: TextStyle = LocalTextStyle.current, fallback: Color? = null,
    fontSize: TextUnit = TextUnit.Unspecified, fontWeight: FontWeight? = FontWeight.SemiBold, animate: Boolean = true, maxLines: Int = 1,
) {
    val base = style.copy(fontSize = if (fontSize.isSpecified) fontSize else style.fontSize, fontWeight = fontWeight ?: style.fontWeight)
    Text(u?.name ?: "Usuário", style = userNameStyle(u, base, animate, fallback), maxLines = maxLines, overflow = TextOverflow.Ellipsis, modifier = modifier)
}

