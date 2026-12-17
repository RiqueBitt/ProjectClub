#!/usr/bin/env python3
"""Ícone do app Android escolhido pelo fundador (Central → logo → Trocar marca).

O build-apps.yml baixa a imagem de /api/branding/android-icon e roda isto antes
do Gradle: troca o ícone "Padrão" do app (ic_launcher, ic_launcher_round e o
desenho da frente do ícone adaptável) em todas as densidades. Os outros ícones
que a pessoa escolhe no app (Gótico, Neon...) ficam como estão.

Uso: android_brand_icon.py <imagem> <pasta res do app>
"""
import os
import sys

from PIL import Image, ImageDraw

LEGACY = {'mdpi': 48, 'hdpi': 72, 'xhdpi': 96, 'xxhdpi': 144, 'xxxhdpi': 192}
BACKGROUND = (10, 10, 12, 255)  # @color/ic_launcher_background (#0a0a0c)


def square(img):
    """Corta no meio pra ficar quadrada (a pessoa pode mandar uma retangular)."""
    w, h = img.size
    s = min(w, h)
    return img.crop(((w - s) // 2, (h - s) // 2, (w - s) // 2 + s, (h - s) // 2 + s))


def on_background(img, size):
    base = Image.new('RGBA', (size, size), BACKGROUND)
    base.alpha_composite(img.resize((size, size), Image.LANCZOS))
    return base


def round_mask(img):
    size = img.size[0]
    scale = 4
    mask = Image.new('L', (size * scale, size * scale), 0)
    ImageDraw.Draw(mask).ellipse((0, 0, size * scale - 1, size * scale - 1), fill=255)
    out = img.copy()
    out.putalpha(mask.resize((size, size), Image.LANCZOS))
    return out


def main():
    src, res = sys.argv[1], sys.argv[2]
    img = square(Image.open(src).convert('RGBA'))
    if img.size[0] < 48:
        sys.exit('Imagem pequena demais para ícone.')
    for density, size in LEGACY.items():
        folder = os.path.join(res, f'mipmap-{density}')
        os.makedirs(folder, exist_ok=True)
        flat = on_background(img, size)
        flat.save(os.path.join(folder, 'ic_launcher.png'))
        round_mask(flat).save(os.path.join(folder, 'ic_launcher_round.png'))
        # Ícone adaptável: a frente tem 108dp; a imagem enche tudo (fundo
        # incluso) e o Android recorta a forma (círculo, gota...) por cima.
        fg = size * 108 // 48
        on_background(img, fg).save(os.path.join(folder, 'ic_launcher_foreground.png'))
    print(f'Ícone do Android trocado ({img.size[0]}px de origem).')


if __name__ == '__main__':
    main()
