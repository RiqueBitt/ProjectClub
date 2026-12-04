package com.projectclub.android.ui.settings

import android.content.ClipData
import android.content.ClipboardManager
import android.content.Context
import android.content.Intent
import android.graphics.BitmapFactory
import android.net.Uri
import android.util.Base64
import android.widget.Toast
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.text.selection.SelectionContainer
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.Key
import androidx.compose.material.icons.outlined.Lock
import androidx.compose.material.icons.outlined.Pin
import androidx.compose.material.icons.outlined.Shield
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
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
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.asImageBitmap
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.input.PasswordVisualTransformation
import androidx.compose.ui.unit.dp
import com.projectclub.android.data.Repository
import com.projectclub.android.ui.common.Chip
import com.projectclub.android.ui.common.GhostButton
import com.projectclub.android.ui.common.PcCard
import com.projectclub.android.ui.common.PcField
import com.projectclub.android.ui.theme.PC
import kotlinx.coroutines.launch
import kotlinx.serialization.Serializable
import kotlinx.serialization.json.JsonElement
import kotlinx.serialization.json.buildJsonObject
import kotlinx.serialization.json.put

/*
 * Verificação em duas etapas (2FA) no app, igual ao TwoFactorBlock do site
 * (Configurações → Segurança): ligar com a senha + QR/código do autenticador,
 * códigos de recuperação (mostrados uma vez), gerar novos e desligar.
 * Rotas: /api/auth/2fa/setup, /confirm, /disable e /recovery-codes.
 */

@Serializable private data class Setup2FA(val secret: String = "", val qrDataUrl: String? = null)
@Serializable private data class Codes2FA(val recoveryCodes: List<String> = emptyList())
@Serializable private data class Remaining2FA(val remaining: Int? = null)

@Composable
internal fun TwoFactorCard(repo: Repository) {
    val ctx = LocalContext.current
    val scope = rememberCoroutineScope()
    val me by repo.me.collectAsState()
    val enabled = me?.twoFactorEnabled == true
    var remaining by remember { mutableStateOf<Int?>(null) }
    var mode by remember { mutableStateOf<String?>(null) } // setup-password | setup | disable | regenerate
    var setup by remember { mutableStateOf<Setup2FA?>(null) }
    var codes by remember { mutableStateOf<List<String>?>(null) }
    var password by remember { mutableStateOf("") }
    var code by remember { mutableStateOf("") }
    var recovery by remember { mutableStateOf("") }
    var useRecovery by remember { mutableStateOf(false) }
    var busy by remember { mutableStateOf(false) }
    var err by remember { mutableStateOf<String?>(null) }

    LaunchedEffect(enabled) {
        remaining = if (enabled) runCatching { repo.api.get<Remaining2FA>("/api/auth/2fa/recovery-codes").remaining }.getOrNull() else null
    }
    fun close() { mode = null; password = ""; code = ""; recovery = ""; useRecovery = false; err = null; busy = false }
    fun setEnabled(on: Boolean) { me?.let { repo.updateMe(it.copy(twoFactorEnabled = on)) } }
    fun run(block: suspend () -> Unit) {
        busy = true; err = null
        scope.launch { try { block() } catch (e: Exception) { err = e.message ?: "Não deu certo agora." } finally { busy = false } }
    }

    PcCard(padding = androidx.compose.foundation.layout.PaddingValues(14.dp)) {
        Row(verticalAlignment = Alignment.CenterVertically) {
            Text("Verificação em duas etapas", color = PC.Header, style = MaterialTheme.typography.labelLarge, modifier = Modifier.weight(1f))
            Chip(if (enabled) "Ativada" else "Desativada", if (enabled) PC.Green else PC.Muted, dot = enabled)
        }
        Text(
            if (enabled) "Ao entrar, além da senha, pedimos um código do seu app autenticador."
            else "Proteja a conta: além da senha, pedimos um código do app autenticador (Google Authenticator, Authy, 2FAS…).",
            color = PC.Muted, style = MaterialTheme.typography.bodySmall, modifier = Modifier.padding(top = 4.dp),
        )
        if (enabled && remaining != null) Text(
            "Códigos de recuperação restantes: $remaining" + if ((remaining ?: 0) <= 2) " — gere novos antes que acabem." else "",
            color = if ((remaining ?: 0) <= 2) PC.Yellow else PC.Muted, style = MaterialTheme.typography.bodySmall, modifier = Modifier.padding(top = 4.dp),
        )
        Row(Modifier.padding(top = 10.dp), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            if (enabled) {
                GhostButton("Novos códigos", { mode = "regenerate" }, icon = Icons.Outlined.Key)
                GhostButton("Desativar", { mode = "disable" }, color = PC.Red)
            } else GhostButton("Ativar", { mode = "setup-password" }, icon = Icons.Outlined.Shield, color = PC.Green)
        }
    }

    val pwField = @Composable { PcField(password, { password = it }, "Senha atual", icon = Icons.Outlined.Lock, visualTransformation = PasswordVisualTransformation(), keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Password)) }
    val codeField = @Composable { PcField(code, { code = it.filter(Char::isDigit).take(6) }, "Código de 6 dígitos", icon = Icons.Outlined.Pin, keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.NumberPassword)) }
    val errText = @Composable { err?.let { Text(it, color = PC.Red, style = MaterialTheme.typography.bodySmall) } }

    when (mode) {
        "setup-password" -> Dlg("Ativar verificação em duas etapas", "Continuar", password.isNotBlank() && !busy, { close() }, {
            run { setup = repo.api.post<Setup2FA>("/api/auth/2fa/setup", buildJsonObject { put("password", password) }); password = ""; mode = "setup" }
        }) {
            Text("Confirme sua senha pra começar.", color = PC.Muted, style = MaterialTheme.typography.bodySmall)
            pwField(); errText()
        }
        "setup" -> setup?.let { s ->
            Dlg("Ligue no seu autenticador", "Ativar", code.length == 6 && !busy, { close(); setup = null }, {
                run {
                    val r = repo.api.post<Codes2FA>("/api/auth/2fa/confirm", buildJsonObject { put("code", code) })
                    setEnabled(true); setup = null; close(); codes = r.recoveryCodes; remaining = r.recoveryCodes.size
                }
            }) {
                Text("1. Leia o QR no app autenticador — ou toque em \"Abrir no autenticador\" se ele estiver neste celular.", color = PC.Muted, style = MaterialTheme.typography.bodySmall)
                val bmp = remember(s.qrDataUrl) {
                    runCatching { Base64.decode(s.qrDataUrl!!.substringAfter("base64,"), Base64.DEFAULT).let { BitmapFactory.decodeByteArray(it, 0, it.size) } }.getOrNull()
                }
                bmp?.let { Box(Modifier.fillMaxWidth(), contentAlignment = Alignment.Center) { Image(it.asImageBitmap(), "QR do autenticador", Modifier.size(190.dp).clip(RoundedCornerShape(12.dp)).background(Color.White).padding(6.dp)) } }
                GhostButton("Abrir no autenticador", {
                    val label = Uri.encode("Project Club:" + (me?.email ?: me?.username ?: "conta"))
                    val uri = Uri.parse("otpauth://totp/$label?secret=${s.secret}&issuer=Project%20Club")
                    runCatching { ctx.startActivity(Intent(Intent.ACTION_VIEW, uri).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)) }
                        .onFailure { Toast.makeText(ctx, "Nenhum app autenticador instalado. Use a chave abaixo.", Toast.LENGTH_LONG).show() }
                }, icon = Icons.Outlined.Key)
                Text("Chave (se for digitar):", color = PC.Muted, style = MaterialTheme.typography.labelSmall)
                SelectionContainer { Text(s.secret.chunked(4).joinToString(" "), color = PC.Header, fontFamily = FontFamily.Monospace) }
                TextButton(onClick = { copy(ctx, s.secret, "Chave copiada.") }) { Text("Copiar chave", color = PC.Brand) }
                Text("2. Digite o código que aparece no app.", color = PC.Muted, style = MaterialTheme.typography.bodySmall)
                codeField(); errText()
            }
        }
        "disable" -> Dlg("Desativar a verificação?", "Desativar", password.isNotBlank() && (if (useRecovery) recovery.isNotBlank() else code.length == 6) && !busy, { close() }, {
            run {
                repo.api.post<JsonElement>("/api/auth/2fa/disable", buildJsonObject {
                    put("password", password); if (useRecovery) put("recoveryCode", recovery.trim()) else put("code", code)
                })
                setEnabled(false); codes = null; close()
            }
        }, danger = true) {
            pwField()
            if (useRecovery) PcField(recovery, { recovery = it.take(14) }, "Código de recuperação", icon = Icons.Outlined.Key)
            else codeField()
            TextButton(onClick = { useRecovery = !useRecovery }) {
                Text(if (useRecovery) "Usar o código do app" else "Perdi o celular: usar um código de recuperação", color = PC.Brand)
            }
            errText()
        }
        "regenerate" -> Dlg("Gerar novos códigos", "Gerar", password.isNotBlank() && !busy, { close() }, {
            run { val r = repo.api.post<Codes2FA>("/api/auth/2fa/recovery-codes", buildJsonObject { put("password", password) }); close(); codes = r.recoveryCodes; remaining = r.recoveryCodes.size }
        }) {
            Text("Os códigos antigos param de funcionar.", color = PC.Muted, style = MaterialTheme.typography.bodySmall)
            pwField(); errText()
        }
    }

    codes?.let { list ->
        AlertDialog(
            onDismissRequest = {}, containerColor = PC.Surface2,
            title = { Text("Seus códigos de recuperação") },
            text = {
                Column(Modifier.verticalScroll(rememberScrollState()), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    Text(
                        "Se perder o celular com o autenticador, entre com um destes no lugar do código de 6 dígitos. Cada um funciona uma vez só e eles não vão aparecer de novo: guarde num lugar seguro.",
                        color = PC.Muted, style = MaterialTheme.typography.bodySmall,
                    )
                    SelectionContainer {
                        Column(Modifier.fillMaxWidth().clip(RoundedCornerShape(12.dp)).background(PC.Surface3).padding(12.dp)) {
                            list.forEachIndexed { i, c -> Text("${i + 1}. $c", color = PC.Header, fontFamily = FontFamily.Monospace) }
                        }
                    }
                }
            },
            confirmButton = { TextButton(onClick = { codes = null }) { Text("Já guardei", color = PC.Brand, fontWeight = FontWeight.Bold) } },
            dismissButton = { TextButton(onClick = { copy(ctx, list.joinToString("\n"), "Códigos copiados.") }) { Text("Copiar", color = PC.Text) } },
        )
    }
}

private fun copy(ctx: Context, text: String, msg: String) {
    (ctx.getSystemService(Context.CLIPBOARD_SERVICE) as ClipboardManager).setPrimaryClip(ClipData.newPlainText("2fa", text))
    if (android.os.Build.VERSION.SDK_INT < 33) Toast.makeText(ctx, msg, Toast.LENGTH_SHORT).show()
}

@Composable
private fun Dlg(title: String, ok: String, enabled: Boolean, onDismiss: () -> Unit, onOk: () -> Unit, danger: Boolean = false, content: @Composable () -> Unit) {
    AlertDialog(
        onDismissRequest = onDismiss, containerColor = PC.Surface2,
        title = { Text(title) },
        text = { Column(Modifier.verticalScroll(rememberScrollState()), verticalArrangement = Arrangement.spacedBy(10.dp)) { content() } },
        confirmButton = { TextButton(enabled = enabled, onClick = onOk) { Text(ok, color = if (danger) PC.Red else PC.Brand, fontWeight = FontWeight.Bold) } },
        dismissButton = { TextButton(onClick = onDismiss) { Text("Cancelar", color = PC.Text) } },
    )
}
