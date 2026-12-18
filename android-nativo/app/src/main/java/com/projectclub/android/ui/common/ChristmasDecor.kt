package com.projectclub.android.ui.common

import android.provider.Settings
import androidx.compose.animation.core.withInfiniteAnimationFrameMillis
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.WindowInsets
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.statusBars
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.windowInsetsPadding
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Switch
import androidx.compose.material3.SwitchDefaults
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableFloatStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.projectclub.android.LowEnd
import com.projectclub.android.ui.theme.PC
import com.projectclub.android.ui.theme.Season
import kotlin.math.PI
import kotlin.math.abs
import kotlin.math.sin
import kotlin.random.Random

// Enfeites de Natal do app (iguais aos do site/PC — client/src/components/
// ChristmasDecor.jsx): neve leve por cima de tudo e um varal de luzinhas no
// topo. Nada aqui pega toque. Celular fraco ou "remover animações" ligado:
// sem neve e luzes paradas.

private class Flake(val x: Float, val y: Float, val r: Float, val speed: Float, val phase: Float, val drift: Float, val a: Float)

private val BULBS = listOf(Color(0xFFFF4B4B), Color(0xFFFFD34D), Color(0xFF3EE07A), Color(0xFF5AB8FF))

/** Neve + luzinhas, só no Natal. Fica na raiz, por cima do app. */
@Composable
fun SeasonDecor() {
    if (Season.current() != "natal") return
    val ctx = LocalContext.current
    val still = remember {
        val scale = runCatching { Settings.Global.getFloat(ctx.contentResolver, Settings.Global.ANIMATOR_DURATION_SCALE, 1f) }.getOrDefault(1f)
        LowEnd.isLowEnd(ctx) || scale == 0f
    }
    // Relógio da animação (~30 quadros/s): lido só no desenho, então não
    // recompõe nada — e no fundo (app fechado) o Android nem pede quadros.
    var t by remember { mutableFloatStateOf(0f) }
    if (!still && (Season.snow || Season.lights)) {
        LaunchedEffect(Unit) {
            var last = 0L
            while (true) {
                withInfiniteAnimationFrameMillis { ms ->
                    if (last == 0L) last = ms
                    if (ms - last >= 33) { t += (ms - last) / 1000f; last = ms }
                }
            }
        }
    }
    Box(Modifier.fillMaxSize()) {
        if (Season.snow && !still) Snow { t }
        if (Season.lights) Lights(Modifier.align(Alignment.TopCenter).windowInsetsPadding(WindowInsets.statusBars), if (still) { { 0f } } else { { t } })
    }
}

@Composable
private fun Snow(time: () -> Float) {
    // Mais leve (dez/2026): menos flocos e menores.
    val flakes = remember {
        val r = Random(7)
        List(34) { Flake(r.nextFloat(), r.nextFloat(), 0.7f + r.nextFloat() * 1.6f, 0.04f + r.nextFloat() * 0.07f, r.nextFloat() * 6.28f, 4f + r.nextFloat() * 12f, 0.35f + r.nextFloat() * 0.5f) }
    }
    Canvas(Modifier.fillMaxSize()) {
        val tt = time()
        flakes.forEach { f ->
            val y = ((f.y + tt * f.speed) % 1.08f) - 0.04f
            val x = f.x * size.width + sin(f.phase + tt * 0.9f) * f.drift.dp.toPx()
            drawCircle(Color.White.copy(alpha = f.a), radius = f.r.dp.toPx(), center = Offset(x, y * size.height))
        }
    }
}

@Composable
private fun Lights(modifier: Modifier, time: () -> Float) {
    Canvas(modifier.fillMaxWidth().height(16.dp)) {
        val gap = 34.dp.toPx()
        val n = (size.width / gap).toInt().coerceAtLeast(3)
        val wireY = 3.dp.toPx()
        // Fio em "ondinhas" entre as lâmpadas.
        val wire = Path().apply {
            moveTo(0f, wireY)
            for (i in 0..n) {
                val x0 = i * gap; val x1 = x0 + gap
                quadraticBezierTo(x0 + gap / 2, wireY + 6.dp.toPx(), x1, wireY)
            }
        }
        drawPath(wire, Color(0xFF3A6B47), style = Stroke(1.5.dp.toPx()))
        val tt = time()
        for (i in 0 until n) {
            val c = BULBS[i % BULBS.size]
            val cx = (i + 0.5f) * gap
            val cy = wireY + 6.dp.toPx()
            // Pisca devagar, cada lâmpada num tempo.
            val on = 0.45f + 0.55f * abs(sin((tt * 2.3f + (i % 3) * 1.1f).toDouble() * PI / 2).toFloat())
            drawCircle(c.copy(alpha = 0.28f * on), radius = 7.dp.toPx(), center = Offset(cx, cy + 2.dp.toPx()))
            drawRoundRect(Color(0xFF4B5A4F), topLeft = Offset(cx - 2.dp.toPx(), cy - 3.dp.toPx()), size = Size(4.dp.toPx(), 3.dp.toPx()))
            drawOval(c.copy(alpha = 0.5f + 0.5f * on), topLeft = Offset(cx - 3.5.dp.toPx(), cy - 0.5.dp.toPx()), size = Size(7.dp.toPx(), 10.dp.toPx()))
        }
    }
}

/** Configurações → Temas da estação: cartão de Boas festas e as chaves. */
@Composable
fun SeasonSettings() {
    val ctx = LocalContext.current
    val natalMonth = java.util.Calendar.getInstance().get(java.util.Calendar.MONTH) == java.util.Calendar.DECEMBER
    Column(Modifier.padding(horizontal = 12.dp, vertical = 8.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
        if (natalMonth && Season.enabled) {
            val cd = Season.countdown()
            Row(
                Modifier.fillMaxWidth().clip(RoundedCornerShape(14.dp))
                    .background(Brush.linearGradient(listOf(Color(0x40E23D3D), Color(0x302EAA5C))))
                    .padding(12.dp),
                verticalAlignment = Alignment.CenterVertically,
            ) {
                Text(cd.big, color = Color(0xFFFF6B6B), fontSize = 32.sp, fontWeight = FontWeight.Black)
                Spacer(Modifier.width(12.dp))
                Column {
                    Text("Boas festas! · ${cd.label}", color = PC.Header, fontWeight = FontWeight.Bold)
                    cd.extra?.let { Text(it, color = PC.Muted, style = MaterialTheme.typography.bodySmall) }
                }
            }
        }
        SeasonToggle("Temas da estação", "Natal em dezembro: destaque vermelho e enfeites (igual ao site e ao PC).", Season.enabled) { Season.set(ctx, enabled = it) }
        if (Season.enabled) {
            SeasonToggle("Neve caindo", "Flocos leves por cima do app.", Season.snow) { Season.set(ctx, snow = it) }
            SeasonToggle("Luzinhas", "Varal piscando no topo da tela.", Season.lights) { Season.set(ctx, lights = it) }
        }
    }
}

@Composable
private fun SeasonToggle(title: String, sub: String, checked: Boolean, onChange: (Boolean) -> Unit) {
    Row(Modifier.fillMaxWidth(), verticalAlignment = Alignment.CenterVertically) {
        Column(Modifier.weight(1f)) {
            Text(title, color = PC.Text, fontWeight = FontWeight.SemiBold)
            Text(sub, color = PC.Muted, style = MaterialTheme.typography.bodySmall)
        }
        Switch(checked, onChange, colors = SwitchDefaults.colors(checkedTrackColor = PC.Brand, uncheckedTrackColor = PC.Surface3, uncheckedBorderColor = PC.LineStrong))
    }
}
