package com.projectclub.android

import android.os.Build

object Config {
    /** Servidor do Project Club (mesmo do site e do app atual). */
    val baseUrl: String = BuildConfig.BASE_URL.trimEnd('/')

    /**
     * User-Agent fixo do app. O servidor guarda o aparelho de cada sessão por
     * ele (lista de sessões mostra "App no Android") e usa pra recuperar a
     * sessão quando o aparelho volta com o cookie anterior — por isso não
     * pode mudar entre aberturas.
     */
    val userAgent: String =
        "ProjectClub/${BuildConfig.VERSION_NAME} (Linux; Android ${Build.VERSION.RELEASE}; ${Build.MODEL}) Nativo"

    /** URLs de mídia vêm relativas ("/media/..."); externas ficam como estão. */
    fun media(url: String?): String? = when {
        url.isNullOrBlank() -> null
        url.startsWith("//") -> "https:$url"
        url.startsWith("/") -> baseUrl + url
        else -> url
    }

    /**
     * Miniatura do tamanho que aparece (dez/2026): arquivo enviado
     * ("/media/...") aceita ?w=<pixels> e o servidor devolve reduzido em WebP
     * (server/src/services/mediaCache.js). [px] já em pixels da tela.
     */
    fun thumb(url: String?, px: Int): String? {
        val full = media(url) ?: return null
        if (px <= 0 || '?' in full || !full.startsWith("$baseUrl/media/")) return full
        return "$full?w=$px"
    }
}
