package com.projectclub.android.ui.theme

import android.content.Context
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import java.util.Calendar

/**
 * Temas da estação (igual ao site/PC, client/src/utils/appearance.js):
 * em dezembro é Natal — destaque vermelho (só sem tema colorido escolhido),
 * neve e luzinhas (ui/common/ChristmasDecor.kt). Cada coisa se desliga em
 * Configurações → Temas da estação; fica salvo neste aparelho.
 */
object Season {
    private const val FILE = "app_prefs"
    var enabled by mutableStateOf(true)
        private set
    var snow by mutableStateOf(true)
        private set
    var lights by mutableStateOf(true)
        private set

    /** "natal" em dezembro (com os temas da estação ligados); senão null. */
    fun current(now: Calendar = Calendar.getInstance()): String? =
        if (enabled && now.get(Calendar.MONTH) == Calendar.DECEMBER) "natal" else null

    val isNatal: Boolean get() = current() == "natal"

    fun init(context: Context) {
        val p = context.getSharedPreferences(FILE, Context.MODE_PRIVATE)
        enabled = p.getBoolean("seasonal", true)
        snow = p.getBoolean("seasonSnow", true)
        lights = p.getBoolean("seasonLights", true)
    }

    fun set(context: Context, enabled: Boolean = this.enabled, snow: Boolean = this.snow, lights: Boolean = this.lights) {
        this.enabled = enabled; this.snow = snow; this.lights = lights
        context.getSharedPreferences(FILE, Context.MODE_PRIVATE).edit()
            .putBoolean("seasonal", enabled).putBoolean("seasonSnow", snow).putBoolean("seasonLights", lights).apply()
        ThemeStore.refresh()
    }

    /** Contagem regressiva do cartão de Boas festas (igual ao do site). */
    data class Countdown(val big: String, val label: String, val extra: String?)
    fun countdown(now: Calendar = Calendar.getInstance()): Countdown {
        val today = (now.clone() as Calendar).apply { set(Calendar.HOUR_OF_DAY, 0); set(Calendar.MINUTE, 0); set(Calendar.SECOND, 0); set(Calendar.MILLISECOND, 0) }
        fun daysTo(month: Int, day: Int, yearAdd: Int = 0): Int {
            val c = (today.clone() as Calendar).apply { add(Calendar.YEAR, yearAdd); set(Calendar.MONTH, month); set(Calendar.DAY_OF_MONTH, day) }
            return Math.round((c.timeInMillis - today.timeInMillis) / 86_400_000.0).toInt()
        }
        val dn = daysTo(Calendar.DECEMBER, 25)
        val dec = now.get(Calendar.MONTH) == Calendar.DECEMBER
        if (dec && dn > 0) return Countdown("$dn", if (dn == 1) "dia pro Natal" else "dias pro Natal", if (dn == 1) "É amanhã! Já arrumou os presentes?" else null)
        if (dec && dn == 0) return Countdown("🎄", "Feliz Natal!", "Hoje é dia de festa. Boas festas pra você!")
        val da = daysTo(Calendar.JANUARY, 1, 1)
        return Countdown("$da", if (da == 1) "dia pro Ano Novo" else "dias pro Ano Novo", "Natal passou — agora é contagem pro Réveillon!")
    }
}
