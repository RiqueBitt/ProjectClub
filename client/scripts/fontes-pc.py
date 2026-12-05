import math
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont
from fontTools.ttLib.tables._g_l_y_f import GlyphCoordinates

SRC = 'node_modules/@fontsource-variable/archivo/files/archivo-latin-wdth-normal.woff2'
OFL_NOTE = ('Copyright 2020 The Archivo Project Authors (https://github.com/Omnibus-Type/Archivo). '
            'Obra derivada (cantos arredondados, largura e peso fixos) 2026 Project Club. SIL Open Font License 1.1.')

def round_glyph(g, glyf, R):
    if g.isComposite() or g.numberOfContours <= 0: return False
    coords, ends, flags = g.getCoordinates(glyf)
    coords = list(coords); flags = list(flags)
    new_c, new_f, new_e = [], [], []
    start = 0; changed = False
    for end in ends:
        pts = coords[start:end + 1]; fl = [f & 1 for f in flags[start:end + 1]]
        n = len(pts); out = []
        for i in range(n):
            p = pts[i]
            if not fl[i] or n < 3:
                out.append((p, 0)); continue
            a, b = pts[i - 1], pts[(i + 1) % n]
            if not (fl[i - 1] and fl[(i + 1) % n]):
                out.append((p, 1)); continue
            v1 = (a[0] - p[0], a[1] - p[1]); v2 = (b[0] - p[0], b[1] - p[1])
            l1, l2 = math.hypot(*v1), math.hypot(*v2)
            if l1 < 1 or l2 < 1: out.append((p, 1)); continue
            cos = (v1[0] * v2[0] + v1[1] * v2[1]) / (l1 * l2)
            if cos > 0.94 or cos < -0.94:  # quase reto: não é canto
                out.append((p, 1)); continue
            r = min(R, l1 * 0.42, l2 * 0.42)
            if r < 3: out.append((p, 1)); continue
            p1 = (round(p[0] + v1[0] / l1 * r), round(p[1] + v1[1] / l1 * r))
            p2 = (round(p[0] + v2[0] / l2 * r), round(p[1] + v2[1] / l2 * r))
            out += [(p1, 1), (p, 0), (p2, 1)]; changed = True
        for q, f in out:
            new_c.append(q); new_f.append(f)
        new_e.append(len(new_c) - 1)
        start = end + 1
    if changed:
        g.coordinates = GlyphCoordinates(new_c)
        g.flags = bytearray(new_f)
        g.endPtsOfContours = new_e
        g.program = type(g.program)() if hasattr(g, 'program') else g.program
        g.recalcBounds(glyf)
    return changed

def make(wdth, wght, R, family, style, outname):
    f = instantiateVariableFont(TTFont(SRC), {'wdth': wdth, 'wght': wght}, updateFontNames=False)
    glyf = f['glyf']; n = 0
    for name in f.getGlyphOrder():
        g = glyf[name]
        if round_glyph(g, glyf, R): n += 1
    # dica de hinting antiga não vale mais
    for t in ('fpgm', 'prep', 'cvt ', 'hdmx', 'LTSH', 'VDMX'):
        if t in f: del f[t]
    for name in f.getGlyphOrder():
        g = glyf[name]
        if hasattr(g, 'program'): g.program.fromBytecode(b'')
    full = f'{family} {style}'
    for rec in f['name'].names:
        if rec.nameID in (1, 16): rec.string = family
        elif rec.nameID in (2, 17): rec.string = style
        elif rec.nameID == 3: rec.string = f'{full};ProjectClub;2026'
        elif rec.nameID == 4: rec.string = full
        elif rec.nameID == 6: rec.string = full.replace(' ', '')
        elif rec.nameID == 0: rec.string = OFL_NOTE
    if 'STAT' in f: del f['STAT']
    f['OS/2'].usWeightClass = wght
    f.flavor = 'woff2'; f.save(outname)
    print(outname, n, 'letras arredondadas')

for wght, st in [(400, 'Regular'), (500, 'Medium'), (600, 'SemiBold'), (700, 'Bold')]:
    make(106, wght, 22, 'PC Sans', st, f'client/public/fonts/pc/pc-sans-{wght}.woff2')
for wght, st in [(700, 'Bold'), (800, 'ExtraBold'), (900, 'Black')]:
    make(116, wght, 40, 'PC Display', st, f'client/public/fonts/pc/pc-display-{wght}.woff2')
