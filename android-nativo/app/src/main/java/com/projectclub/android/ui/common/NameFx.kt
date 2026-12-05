package com.projectclub.android.ui.common

import androidx.compose.animation.core.LinearEasing
import androidx.compose.animation.core.RepeatMode
import androidx.compose.animation.core.animateFloat
import androidx.compose.animation.core.infiniteRepeatable
import androidx.compose.animation.core.rememberInfiniteTransition
import androidx.compose.animation.core.tween
import androidx.compose.runtime.Composable
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Shadow
import androidx.compose.ui.graphics.TileMode
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.unit.isSp
import androidx.compose.ui.unit.sp
import com.projectclub.android.data.User

/**
 * Efeitos de texto da Loja (itens TEXTFX, User.profileNameEffect = "FX_<CHAVE>")
 * — o mesmo desenho do site (client/src/utils/nameStyle.js FX_STYLES +
 * styles/name-fx.css): cores em degradê andando pelo nome e brilho em volta.
 */
private class Fx(val colors: List<Color>, val glow: Color?, val vertical: Boolean = false, val ms: Int = 4000, val solid: Color? = null, val offsetShadow: Color? = null)

private val FX = mapOf(
    "FX_AURORA" to Fx(listOf(Color(0xFF4DFFB0), Color(0xFF3FC9FF), Color(0xFF9D6BFF)), Color(0x7350E6C8)),
    "FX_LAVA" to Fx(listOf(Color(0xFFB3120A), Color(0xFFFF4A14), Color(0xFFFFB020)), Color(0x99FF5A14), vertical = true, ms = 2600),
    "FX_GALAXIA" to Fx(listOf(Color(0xFF5B2BFF), Color(0xFFC24DFF), Color(0xFF4FB3FF), Color.White), Color(0x8CA0C8FF), ms = 6000),
    "FX_HOLOGRAFICO" to Fx(listOf(Color(0xFFFF9AD5), Color(0xFF9FF4FF), Color(0xFFFFF59A), Color(0xFFC9A6FF)), Color(0x59000000), ms = 2200),
    "FX_OURO" to Fx(listOf(Color(0xFFB8860B), Color(0xFFF5D576), Color.White, Color(0xFFF5D576), Color(0xFFB8860B)), Color(0x66000000), ms = 3200),
    "FX_ELETRICO" to Fx(emptyList(), Color(0xFF4FD8FF), solid = Color(0xFFBFF4FF)),
    "FX_DOCE" to Fx(listOf(Color(0xFFFF5FA8), Color.White, Color(0xFFFF5FA8), Color.White), Color(0x99961450), ms = 1200),
    "FX_RUBI" to Fx(listOf(Color(0xFF5C0013), Color(0xFFB3002D), Color(0xFFFF3355), Color(0xFFFFD1DA), Color(0xFFFF3355), Color(0xFF5C0013)), Color(0xB3FF1E46), ms = 2800),
    "FX_SAKURA" to Fx(listOf(Color(0xFFFF8FB8), Color(0xFFFFD6E6), Color(0xFFFF6FA3), Color(0xFFFFD6E6)), Color(0x73781E3C), ms = 7000),
    "FX_TACO" to Fx(listOf(Color(0xFFFFD766), Color(0xFFF2A81F), Color(0xFF4CAF2A), Color(0xFFF2A81F), Color(0xFFE53B2C), Color(0xFFFFD766)), Color(0xB36E3C00), ms = 4000),
    "FX_SYNTHWAVE" to Fx(emptyList(), Color(0x8CFF3CC8), solid = Color(0xFFFF4FD8), offsetShadow = Color(0xFF21E6FF)),
    "FX_NATAL" to Fx(listOf(Color(0xFFFF4B4B), Color(0xFFFFD34D), Color(0xFF3EE07A), Color(0xFF5AB8FF), Color(0xFFFF4B4B)), Color(0x99FFDC78), ms = 2400),
)

@Composable
private fun namePhase(ms: Int): Float {
    val t = rememberInfiniteTransition(label = "namefx")
    return t.animateFloat(0f, 1f, infiniteRepeatable(tween(ms, easing = LinearEasing), RepeatMode.Restart), label = "p").value
}

fun isNameFx(effect: String?): Boolean = effect != null && FX.containsKey(effect)

/**
 * Estilo do nome com o efeito (null = não é efeito da Loja; usa o estilo normal).
 * [animate] = no perfil e no mini perfil anda; nas listas fica parado.
 */
@Composable
fun nameFxStyle(effect: String?, animate: Boolean = true, emPx: Float? = null): TextStyle? {
    val fx = effect?.let { FX[it] } ?: return null
    // Parado (listas, chat): nem cria a animação — antes ela rodava escondida
    // a cada quadro em CADA nome com efeito da tela, só pra ser ignorada.
    val p = if (animate) namePhase(fx.ms) else 0f
    if (effect == "FX_NATAL") {
        // Igual ao site (name-fx.css): faixas de 4 cores (cada uma 0,6em) que
        // pulam de cor em cor como pisca-pisca, e o brilho acendendo e apagando.
        val em = emPx ?: with(LocalDensity.current) { 22.sp.toPx() }
        val shift = kotlin.math.floor(p * 4f) * 0.6f * em
        val glowT = if (animate) (1f - kotlin.math.cos(p * 6.283f)) / 2f else 0.4f
        val d = LocalDensity.current.density
        val stops = arrayOf(
            0f to fx.colors[0], 0.25f to fx.colors[0], 0.25f to fx.colors[1], 0.5f to fx.colors[1],
            0.5f to fx.colors[2], 0.75f to fx.colors[2], 0.75f to fx.colors[3], 1f to fx.colors[3],
        )
        return TextStyle(
            brush = Brush.linearGradient(*stops, start = Offset(shift, 0f), end = Offset(shift + 2.4f * em, 0f), tileMode = TileMode.Repeated),
            shadow = Shadow(Color(1f, 0.88f, 0.55f, 0.35f + 0.6f * glowT), Offset.Zero, (2f + 5f * glowT) * d),
        )
    }
    if (fx.solid != null) {
        // Elétrico pisca o brilho; Synthwave balança a sombra ciano.
        val glow = if (fx.offsetShadow == null) (0.55f + 0.45f * kotlin.math.abs(kotlin.math.sin(p * 6.283f * 2))) else 1f
        val dx = if (fx.offsetShadow != null) 4f * kotlin.math.cos(p * 6.283f) else 0f
        return TextStyle(
            color = fx.solid,
            shadow = Shadow(fx.offsetShadow ?: fx.glow!!.copy(alpha = glow), Offset(dx, if (fx.offsetShadow != null) 3f else 0f), if (fx.offsetShadow != null) 0f else 16f),
        )
    }
    // Degradê repetido (espelhado) que anda pelo nome.
    val span = 420f
    val shift = p * span * 2
    val brush = if (fx.vertical) {
        Brush.linearGradient(fx.colors + fx.colors.first(), start = Offset(0f, 120f - shift), end = Offset(0f, 120f - shift + 140f), tileMode = TileMode.Mirror)
    } else {
        Brush.linearGradient(fx.colors + fx.colors.first(), start = Offset(shift, 0f), end = Offset(shift + span, 40f), tileMode = TileMode.Mirror)
    }
    return TextStyle(brush = brush, shadow = fx.glow?.let { Shadow(it, Offset.Zero, 12f) })
}


// ---------- Estilo do nome completo (igual nameStyleProps do site) ----------

private fun hexColor(s: String?): Color? = s?.takeIf { it.startsWith("#") }?.let { runCatching { Color(android.graphics.Color.parseColor(it)) }.getOrNull() }

private val RAINBOW = listOf(0xFFFF5757, 0xFFFFB443, 0xFFFFE75E, 0xFF61E786, 0xFF4C9FFF, 0xFFB26CFF).map { Color(it) }
private val GLITCH = listOf(Color(0xFFFF3B3B), Color(0xFF3BD6FF))

private fun multiColors(raw: String?, defaults: List<Color>): List<Color> = runCatching {
    val arr = org.json.JSONArray(raw ?: return defaults)
    val cs = (0 until arr.length()).mapNotNull { hexColor(arr.optString(it)) }
    if (cs.size == defaults.size) cs else defaults
}.getOrDefault(defaults)

/**
 * O nome de [u] desenhado como no site: fonte (da Loja ou a clássica), efeito
 * de texto da Loja (FX_*) ou estilo clássico (néon, gradiente, arco-íris…)
 * com as cores escolhidas. [animate] = só no perfil/miniperfil/call; nas
 * listas e no chat fica parado (igual ao site).
 */
@Composable
fun nameStyled(base: TextStyle, u: User?, animate: Boolean = true): TextStyle {
    val shopFont = com.projectclub.android.ui.profile.rememberShopFont(u?.profileFont)
    val legacyKey = u?.profileNameFont?.takeIf { it != "NORMAL" && u.profileFont.isNullOrBlank() }
    val legacy = com.projectclub.android.ui.profile.rememberLegacyNameFont(legacyKey)
    val density = LocalDensity.current
    var t = base
    if (shopFont != null) t = t.copy(fontFamily = shopFont)
    else if (legacy != null) {
        t = t.copy(fontFamily = legacy)
        com.projectclub.android.ui.profile.LEGACY_FONT_SCALE[legacyKey]?.let { sc -> if (t.fontSize.isSp) t = t.copy(fontSize = t.fontSize * sc) }
    }
    val em = with(density) { (if (t.fontSize.isSp) t.fontSize else 18.sp).toPx() }
    val px = density.density
    val effect = u?.profileNameEffect ?: "SOLID"
    nameFxStyle(effect, animate, em)?.let { return t.merge(it) }
    val rawColor = u?.profileNameColor
    val custom = rawColor != null && !rawColor.equals("#1877F2", ignoreCase = true)
    val color = hexColor(rawColor) ?: Color(0xFFF2894D)
    val color2 = hexColor(u?.profileNameColor2) ?: Color.White
    val fx: TextStyle? = when (effect) {
        "NEON" -> {
            val glow = if (animate) 0.75f + 0.25f * kotlin.math.sin(namePhase(1800) * 6.283f) else 1f
            TextStyle(color = color, shadow = Shadow(color.copy(alpha = glow), Offset.Zero, 14f * px))
        }
        "GRADIENT" -> TextStyle(brush = Brush.horizontalGradient(listOf(color, color2)))
        "POP" -> TextStyle(color = color2, shadow = Shadow(color, Offset(3f * px, 3f * px), 0f))
        "SKETCH" -> TextStyle(color = color, shadow = Shadow(color.copy(alpha = 0.53f), Offset(px, px), 0f))
        "SHADOW_3D" -> TextStyle(color = color, shadow = Shadow(color2, Offset(3f * px, 3f * px), 1.5f * px))
        "OUTLINE" -> TextStyle(color = color, drawStyle = Stroke(width = 1.5f * px))
        "RAINBOW" -> {
            val cs = multiColors(u?.profileNameColors, RAINBOW)
            val span = 8f * em
            val shift = if (animate) namePhase(3000) * span else 0f
            TextStyle(brush = Brush.linearGradient(cs + cs.first(), start = Offset(shift, 0f), end = Offset(shift + span, 0f), tileMode = TileMode.Repeated))
        }
        "GLITCH" -> {
            val (c1, c2) = multiColors(u?.profileNameColors, GLITCH).let { it[0] to it[1] }
            val p = if (animate) namePhase(900) else 0f
            val first = p < 0.5f
            TextStyle(color = color, shadow = Shadow(if (first) c1 else c2, Offset((if (first) -2f else 2f) * px, 0f), 0f))
        }
        "ICE" -> TextStyle(brush = Brush.verticalGradient(listOf(Color.White, color)), shadow = Shadow(color.copy(alpha = 0.4f), Offset.Zero, 8f * px))
        "FIRE" -> TextStyle(brush = Brush.verticalGradient(listOf(Color(0xFFFFD23F), color)), shadow = Shadow(color.copy(alpha = 0.53f), Offset.Zero, 10f * px))
        "METALLIC" -> TextStyle(brush = Brush.verticalGradient(0f to Color(0xFFF5F5F5), 0.45f to color, 0.55f to Color.White, 1f to color2))
        "GOLD" -> TextStyle(
            brush = Brush.verticalGradient(0f to Color(0xFFFFF6D5), 0.4f to Color(0xFFD4AF37), 0.5f to Color(0xFFFFF6D5), 0.6f to Color(0xFFB8860B), 1f to Color(0xFFF5D576)),
            shadow = Shadow(Color(0x4D000000), Offset(0f, px), 2f * px),
        )
        "SHINE" -> TextStyle(color = color, shadow = Shadow(color.copy(alpha = 0.33f), Offset.Zero, 6f * px))
        "EMBOSS" -> TextStyle(color = color, shadow = Shadow(Color(0x99000000), Offset(-px, -px), px))
        "DOUBLE_STROKE" -> TextStyle(color = color, shadow = Shadow(color2, Offset.Zero, 4f * px))
        else -> if (custom) TextStyle(color = color) else null
    }
    return if (fx != null) t.merge(fx) else t
}
