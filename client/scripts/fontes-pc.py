#!/usr/bin/env python3
"""Fontes próprias do Project Club (visual Fusão): PC Sans e PC Display.

Feitas a partir da Archivo (SIL OFL 1.1), em três passos:
  1. largura e peso fixos (PC Sans na largura normal, pra caber em tudo que o app já tem,
     nos pesos 400 a 900; PC Display larga, pros títulos, nos pesos 700 a 900);
  2. TODOS os cantos arredondados, inclusive as pontas das letras curvas (c, e, s, a…);
  3. os pontos (i, j, ponto final, dois-pontos, !, ?, trema…), que na Archivo são quadrados
     retos, ganham cantos bem redondos e viram o "quadradinho do clube", como o logo PC e
     os ícones da barra lateral.

Cada peso sai em dois arquivos (ver SUBSETS): o do português e o das letras de outros idiomas.
O CSS que usa as fontes é client/src/styles/fusao.css.

Rodar da raiz do repositório:  python3 client/scripts/fontes-pc.py
Precisa de:  pip install fonttools brotli
"""
import math
import sys

from fontTools.pens.areaPen import AreaPen
from fontTools.pens.basePen import decomposeQuadraticSegment
from fontTools.pens.recordingPen import RecordingPen
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont

SRC_DIR = 'node_modules/@fontsource-variable/archivo/files'
# Dois pedaços, como a Archivo do site: o "latin" (português e o básico) e o "latin-ext"
# (letras de outros idiomas: ł, ő, ş, ž…). O navegador só baixa o segundo se aparecer uma delas.
SUBSETS = [('', 'archivo-latin-wdth-normal.woff2'), ('-ext', 'archivo-latin-ext-wdth-normal.woff2')]
SRC = f'{SRC_DIR}/{SUBSETS[0][1]}'
OUT = 'client/public/fonts/pc'
NOTE = ('Copyright 2020 The Archivo Project Authors (https://github.com/Omnibus-Type/Archivo). '
        'Obra derivada 2026 Project Club (largura e peso fixos, cantos arredondados, pontos em quadradinho). '
        'SIL Open Font License 1.1.')


def sub(a, b): return (a[0] - b[0], a[1] - b[1])
def add(a, b): return (a[0] + b[0], a[1] + b[1])
def mul(a, k): return (a[0] * k, a[1] * k)
def norm(a): return math.hypot(a[0], a[1])
def unit(a):
    n = norm(a)
    return (a[0] / n, a[1] / n) if n else (0.0, 0.0)
def rnd(p): return (int(round(p[0])), int(round(p[1])))


def contours_of(glyphset, name):
    """Contornos como listas de segmentos explícitos: ('L', p0, p1) ou ('Q', p0, c, p1)."""
    rec = RecordingPen()
    glyphset[name].draw(rec)
    out, segs, start, cur = [], [], None, None
    for op, args in rec.value:
        if op == 'moveTo':
            segs, start, cur = [], args[0], args[0]
        elif op == 'lineTo':
            if args[0] != cur:
                segs.append(('L', cur, args[0]))
            cur = args[0]
        elif op == 'qCurveTo':
            if args[-1] is None:      # contorno sem ponto "na curva": não mexe
                return None
            for c, p in decomposeQuadraticSegment(args):
                segs.append(('Q', cur, c, p))
                cur = p
        elif op == 'curveTo':
            return None
        elif op in ('closePath', 'endPath'):
            if cur != start:
                segs.append(('L', cur, start))
            if segs:
                out.append(segs)
            segs = []
    return out


def seg_len(s):
    if s[0] == 'L':
        return norm(sub(s[2], s[1]))
    return (norm(sub(s[3], s[1])) + norm(sub(s[2], s[1])) + norm(sub(s[3], s[2]))) / 2


def tan_in(s):   # direção chegando no fim do segmento
    d = sub(s[-1], s[2]) if s[0] == 'Q' else sub(s[2], s[1])
    return unit(d) if norm(d) > 1e-6 else unit(sub(s[-1], s[1]))


def tan_out(s):  # direção saindo do começo do segmento
    d = sub(s[2], s[1])
    return unit(d) if norm(d) > 1e-6 else unit(sub(s[-1], s[1]))


def cut(s, ta, tb):
    """Pedaço do segmento entre os parâmetros ta e tb."""
    if s[0] == 'L':
        d = sub(s[2], s[1])
        return ('L', add(s[1], mul(d, ta)), add(s[1], mul(d, tb)))
    p0, c, p1 = s[1], s[2], s[3]
    def blossom(u, v):
        return add(add(mul(p0, (1 - u) * (1 - v)), mul(c, (1 - u) * v + u * (1 - v))), mul(p1, u * v))
    return ('Q', blossom(ta, ta), blossom(ta, tb), blossom(tb, tb))


def signed_area(segs):
    pen = AreaPen()
    pen.moveTo(segs[0][1])
    for s in segs:
        if s[0] == 'L':
            pen.lineTo(s[2])
        else:
            pen.qCurveTo(s[2], s[3])
    pen.closePath()
    return pen.value


def bbox(segs):
    xs = [p[0] for s in segs for p in s[1:]]
    ys = [p[1] for s in segs for p in s[1:]]
    return min(xs), min(ys), max(xs), max(ys)


# Retângulos pequenos que NÃO são ponto: o hífen (nos pesos 800 e 900 fica quase quadrado) e os
# pedacinhos de traço dos símbolos de moeda (₡ ₦ ₩ ₲, glifos ".BRACKET"); e o acento em forma
# de apóstrofo de ď ľ ť (glifos "…caron").
NOT_DOTS = ('hyphen', 'uni00AD')


def is_square_dot(segs, upm, name='', others=()):
    """Ponto do i, ponto final, dois-pontos, trema… (na Archivo são quadradinhos retos).

    `others`: os outros contornos da mesma letra. Um quadrado DENTRO de outro contorno é um
    buraco (o miolo do "#"), não um ponto."""
    if len(segs) != 4 or any(s[0] != 'L' for s in segs) or name.startswith(NOT_DOTS) or '.BRACKET' in name or name.endswith('caron'):
        return False
    x0, y0, x1, y1 = bbox(segs)
    w, h = x1 - x0, y1 - y0
    if not (0.05 * upm < w < 0.26 * upm and 0.05 * upm < h < 0.26 * upm and 0.5 < w / h < 2.0):
        return False
    center = ((x0 + x1) / 2, (y0 + y1) / 2)
    return not any(inside(center, o) for o in others)


def inside(pt, segs):
    """O ponto está dentro do desenho deste contorno? (curvas viram 8 retinhas)"""
    poly = []
    for s in segs:
        if s[0] == 'L':
            poly.append(s[1])
        else:
            poly.extend(cut(s, t / 8, (t + 1) / 8)[1] for t in range(8))
    x, y = pt
    hit = False
    for i in range(len(poly)):
        (ax, ay), (bx, by) = poly[i], poly[(i + 1) % len(poly)]
        if (ay > y) != (by > y) and x < ax + (y - ay) * (bx - ax) / (by - ay):
            hit = not hit
    return hit


def round_contour(segs, R):
    """Arredonda todo canto de verdade (reta/reta, reta/curva e curva/curva)."""
    n = len(segs)
    if n < 2:
        return segs, 0
    lens = [seg_len(s) for s in segs]
    radius = [0.0] * n       # radius[k]: canto entre segs[k-1] e segs[k]
    for k in range(n):
        a, b = segs[k - 1], segs[k]
        dot = tan_in(a)[0] * tan_out(b)[0] + tan_in(a)[1] * tan_out(b)[1]
        if dot > 0.94 or dot < -0.94:      # emenda lisa, ou ponta fina demais: deixa
            continue
        r = min(R, 0.42 * lens[k - 1], 0.42 * lens[k])
        if r >= 4:
            radius[k] = r
    out, made = [], 0
    for k in range(n):
        s = segs[k]
        ta = radius[k] / lens[k] if lens[k] else 0
        tb = 1 - (radius[(k + 1) % n] / lens[k] if lens[k] else 0)
        if radius[k]:
            prev = segs[k - 1]
            prev_end = cut(prev, 0, 1 - radius[k] / lens[k - 1])[-1]
            out.append(('Q', prev_end, s[1], cut(s, ta, tb)[1]))
            made += 1
        out.append(cut(s, ta, tb))
    return out, made


def draw(contours, glyphset):
    pen = TTGlyphPen(glyphset)
    for segs in contours:
        pts = [rnd(segs[0][1])]
        pen.moveTo(pts[0])
        for i, s in enumerate(segs):
            last = i == len(segs) - 1
            end = pts[0] if last else rnd(s[-1])
            if s[0] == 'L':
                if not last:              # a última reta é o próprio fechamento
                    pen.lineTo(end)
            else:
                pen.qCurveTo(rnd(s[2]), end)
        pen.closePath()
    return pen.glyph()


def make(wdth, wght, R, family, style, filename, src=None):
    font = instantiateVariableFont(TTFont(src or SRC), {'wdth': wdth, 'wght': wght}, updateFontNames=False)
    upm = font['head'].unitsPerEm
    glyf, hmtx, gs = font['glyf'], font['hmtx'], font.getGlyphSet()
    corners = dots = 0
    worst = (0, '')
    for name in font.getGlyphOrder():
        g = glyf[name]
        if g.isComposite() or g.numberOfContours <= 0:
            continue
        contours = contours_of(gs, name)
        if not contours:
            continue
        before = sum(abs(signed_area(c)) for c in contours)
        new = []
        for i, segs in enumerate(contours):
            dot = is_square_dot(segs, upm, name, contours[:i] + contours[i + 1:])
            x0, y0, x1, y1 = bbox(segs)
            if dot:
                # Cantos redondos tiram ~7% da área: cresce 3,5% pra manter o peso do ponto
                # (em volta do centro; o que senta na linha de base cresce só pra cima).
                k, cx = 1.035, (x0 + x1) / 2
                cy = y0 if abs(y0) <= 0.012 * upm else (y0 + y1) / 2
                grow = lambda q: (cx + (q[0] - cx) * k, cy + (q[1] - cy) * k)
                segs = [(s[0],) + tuple(grow(q) for q in s[1:]) for s in segs]
                x0, y0, x1, y1 = bbox(segs)
            # O ponto ganha um canto bem mais redondo que o resto: vira o "quadradinho do clube".
            rounded, made = round_contour(segs, 0.32 * min(x1 - x0, y1 - y0) if dot else R)
            new.append(rounded); corners += made; dots += dot
        after = sum(abs(signed_area(c)) for c in new)
        if before:
            change = abs(after - before) / before
            if change > worst[0]:
                worst = (change, name)
        glyph = draw(new, gs)
        glyf[name] = glyph
        glyph.recalcBounds(glyf)
        hmtx.metrics[name] = (hmtx.metrics[name][0], glyph.xMin)
    for tag in ('fpgm', 'prep', 'cvt ', 'hdmx', 'LTSH', 'VDMX', 'STAT'):
        if tag in font:
            del font[tag]
    full = f'{family} {style}'
    for rec in font['name'].names:
        if rec.nameID in (1, 16): rec.string = family
        elif rec.nameID in (2, 17): rec.string = style
        elif rec.nameID == 3: rec.string = f'{full};ProjectClub;2026'
        elif rec.nameID == 4: rec.string = full
        elif rec.nameID == 6: rec.string = full.replace(' ', '')
        elif rec.nameID == 0: rec.string = NOTE
    font['OS/2'].usWeightClass = wght
    font.flavor = 'woff2'
    path = f'{OUT}/{filename}'
    font.save(path)
    print(f'{path}: {corners} cantos, {dots} pontos; maior mudança de área {worst[0] * 100:.1f}% ({worst[1]})')


if __name__ == '__main__':
    out = sys.argv[1] if len(sys.argv) > 1 else None
    if out:
        OUT = out
    for suffix, source in SUBSETS:
        src = f'{SRC_DIR}/{source}'
        # O app usa os pesos 400 a 900 no texto; sem o 800 e o 900 aqui, o navegador trocaria os dois pelo 700.
        for wght, style in [(400, 'Regular'), (500, 'Medium'), (600, 'SemiBold'), (700, 'Bold'), (800, 'ExtraBold'), (900, 'Black')]:
            make(100, wght, 20, 'PC Sans', style, f'pc-sans{suffix}-{wght}.woff2', src)
        for wght, style in [(700, 'Bold'), (800, 'ExtraBold'), (900, 'Black')]:
            make(116, wght, 38, 'PC Display', style, f'pc-display{suffix}-{wght}.woff2', src)
