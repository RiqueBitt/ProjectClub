"""Recorta as molduras de perfil das pranchas de arte do dono.

A arte das molduras é do dono (feita no ChatGPT em cima dos desenhos por código de
client/scripts/molduras/*.mjs). Ela chega em pranchas: vários quadros escuros de cantos
redondos numa página mais escura, cada quadro com uma moldura em volta de uma foto de exemplo.

Por quadro, este arquivo:
  1. acha a borda do quadro e as duas cores de fundo (quadro e página);
  2. separa "corpo" (cor forte ou contorno escuro) de "fundo e brilho" (o que encosta no fundo);
  3. transforma o brilho em cor com transparência (a conta inversa de pintar por cima do fundo);
  4. tira a foto de exemplo (o furo), mede o furo e refaz um contorno fino e igual em volta dele;
  5. limpa pixels soltos: pontinhos, manchas, furinhos e pixels de cor estourada.

Quem chama é o gerar.py. Ajustes de uma moldura só ficam em ajustes.json.
"""
import numpy as np
from PIL import Image
from scipy import ndimage as ndi


def load(path):
    return np.asarray(Image.open(path).convert('RGB')).astype(np.float32)


def bg_colors(im):
    """cor da pagina (cantos) e cor do quadro (moda das cores um pouco mais claras que a pagina)"""
    h, w, _ = im.shape
    pg = np.median(np.concatenate([im[2:10, 2:10].reshape(-1, 3), im[h-10:h-2, w-10:w-2].reshape(-1, 3)]), axis=0)
    q = im.astype(np.int32)
    lum = q.sum(2) / 3
    sel = q[(lum > pg.mean() + 6) & (lum < pg.mean() + 40)]
    key = (sel[:, 0] << 16) | (sel[:, 1] << 8) | sel[:, 2]
    vals, cnt = np.unique(key, return_counts=True)
    v = vals[cnt.argmax()]
    t = np.array([(v >> 16) & 255, (v >> 8) & 255, v & 255], dtype=np.float32)
    return pg, t

def runs(mask, minlen):
    out = []; start = None
    for i, v in enumerate(mask):
        if v and start is None: start = i
        if not v and start is not None:
            if i - start >= minlen: out.append((start, i))
            start = None
    if start is not None and len(mask) - start >= minlen: out.append((start, len(mask)))
    return out

def find_tiles(im, pg, t):
    near_pg = np.abs(im - pg).max(2) <= 4
    bands = runs(near_pg.mean(1) < 0.62, 150)
    tiles = []
    for (y0, y1) in bands:
        cols = runs(near_pg[y0:y1].mean(0) < 0.62, 150)
        for (x0, x1) in cols:
            rr = runs(near_pg[y0:y1, x0 + 20:x1 - 20].mean(1) < 0.62, 150)
            tiles.append((x0, y0 + rr[0][0], x1, y0 + rr[-1][1]))
    return tiles


LUMW = np.array([0.299, 0.587, 0.114], dtype=np.float32)


def lum(a):
    return a @ LUMW


def disk(r):
    n = int(np.ceil(r))
    y, x = np.mgrid[-n:n + 1, -n:n + 1]
    return (x * x + y * y) <= r * r + 0.01


def smooth(x, a, b):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def rrect_sd(h, w, x0, y0, x1, y1, r):
    """distância com sinal até a borda do retângulo de cantos redondos (positivo = dentro)"""
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    cx, cy = (x0 + x1) / 2, (y0 + y1) / 2
    hx, hy = (x1 - x0) / 2 - r, (y1 - y0) / 2 - r
    dx, dy = np.abs(xx + 0.5 - cx) - hx, np.abs(yy + 0.5 - cy) - hy
    out = np.hypot(np.maximum(dx, 0), np.maximum(dy, 0)) + np.minimum(np.maximum(dx, dy), 0) - r
    return -out


def fit_circle(xs, ys):
    A = np.c_[2 * xs, 2 * ys, np.ones_like(xs)]
    b = xs ** 2 + ys ** 2
    (cx, cy, c), *_ = np.linalg.lstsq(A, b, rcond=None)
    return cx, cy, np.sqrt(c + cx * cx + cy * cy)


def extract(im, rect, row, opts=None):
    opts = opts or {}
    H, W, _ = im.shape
    x0, y0, x1, y1 = rect
    mt = opts.get('mt', 30 if row == 0 else 11)
    mx = opts.get('mx', 6)
    mb = opts.get('mb', 3)
    X0, Y0, X1, Y1 = max(0, x0 - mx), max(0, y0 - mt), min(W, x1 + mx), min(H, y1 + mb)
    P = im[Y0:Y1, X0:X1].copy()
    h, w, _ = P.shape
    L = lum(P)

    # --- cores de fundo deste quadro ---
    pg0, t0 = opts['pg0'], opts['t0']
    inner = P[(y0 - Y0) + 6:(y1 - Y0) - 6, (x0 - X0) + 6:(x1 - X0) - 6]
    cand = inner[np.abs(inner - t0).max(2) <= 9].astype(np.int32)
    if len(cand) > 200:
        T = np.array([np.bincount(cand[:, c], minlength=256).argmax() for c in range(3)], np.float32)
    else:
        T = t0
    outm = np.ones((h, w), bool)
    outm[(y0 - Y0) - 3:(y1 - Y0) + 3, (x0 - X0) - 3:(x1 - X0) + 3] = False
    cand = P[outm & (np.abs(P - pg0).max(2) <= 7)]
    PG = np.median(cand, axis=0) if len(cand) > 100 else pg0
    lumT, lumPG = float(lum(T)), float(lum(PG))

    # --- borda exata do quadro: a linha reta onde a página (escura) vira quadro (mais claro) ---
    rx0, ry0, rx1, ry1 = x0 - X0, y0 - Y0, x1 - X0, y1 - Y0
    step = opts.get('step', 3.5)
    def edge_pos(axis, guess, lo, hi, sign):
        best_p, best_s = guess, -1
        for p in range(max(1, guess - 16), min((h if axis == 0 else w) - 1, guess + 17)):
            if axis == 0:
                a_, b_ = L[p - 1, lo:hi], L[p, lo:hi]
            else:
                a_, b_ = L[lo:hi, p - 1], L[lo:hi, p]
            d_ = (b_ - a_) * sign
            dark_side = a_ if sign > 0 else b_
            sc = ((d_ > step) & (dark_side < lumPG + 6)).sum()
            if sc > best_s: best_p, best_s = p, sc
        return best_p
    ty0 = edge_pos(0, ry0, rx0 + 24, rx1 - 24, +1)
    ty1 = edge_pos(0, ry1, rx0 + 24, rx1 - 24, -1)
    tx0 = edge_pos(1, rx0, ry0 + 24, ry1 - 24, +1)
    tx1 = edge_pos(1, rx1, ry0 + 24, ry1 - 24, -1)
    # raio do canto: em cada canto, quantos pixels a borda "entra" nas primeiras linhas
    mid = (lumPG + lumT) / 2
    ests = []
    for (cxs, cys, dxs, dys) in [(tx0, ty0, 1, 1), (tx1 - 1, ty0, -1, 1), (tx0, ty1 - 1, 1, -1), (tx1 - 1, ty1 - 1, -1, -1)]:
        for k in (1, 2, 3):
            yk = cys + dys * k
            line = L[yk, cxs:cxs + dxs * 40:dxs]
            ok_ = np.where(line > mid)[0]
            if len(ok_) == 0 or ok_[0] > 26: continue
            off = ok_[0]
            # precisa seguir sendo "quadro" depois (senão é arte, não é canto)
            if (line[off:off + 8] > mid).mean() < 0.9 or (np.abs(P[yk, cxs + dxs * (off + 3)] - T).max() > 14): continue
            rs = np.arange(5.0, 26.0, 0.25)
            pred = rs - np.sqrt(np.maximum(2 * rs * (k + 0.5) - (k + 0.5) ** 2, 0))
            ests.append(rs[np.abs(pred - off).argmin()])
    rad = opts.get('rad', float(np.median(ests)) if len(ests) >= 3 else 11.0)
    sd = rrect_sd(h, w, tx0, ty0, tx1, ty1, rad)
    inside = sd >= 0
    band = (sd >= -opts.get('band', 2.4)) & (sd <= opts.get('band_in', 3.2))
    yyc, xxc = np.mgrid[0:h, 0:w]
    cheb = np.minimum.reduce([np.maximum(np.abs(xxc - cx_), np.abs(yyc - cy_))
                              for (cx_, cy_) in [(tx0, ty0), (tx1, ty0), (tx0, ty1), (tx1, ty1)]])
    corner_zone = (cheb < 36) & (sd < 9)

    # fundo do quadro, ponto a ponto: mediana por bloquinhos dos pixels "de fundo", alisada.
    # (algumas pranchas têm o quadro com névoa/degradê; uma cor só deixaria sujeira)
    candT = inside & (np.abs(P - T).max(2) <= opts.get('bgtol', 12))
    bs = 12
    gh, gw = (h + bs - 1) // bs, (w + bs - 1) // bs
    grid = np.zeros((gh, gw, 3), np.float32); gwt = np.zeros((gh, gw), np.float32)
    for gy in range(gh):
        for gx in range(gw):
            m_ = candT[gy * bs:(gy + 1) * bs, gx * bs:(gx + 1) * bs]
            if m_.sum() >= 30:
                grid[gy, gx] = np.median(P[gy * bs:(gy + 1) * bs, gx * bs:(gx + 1) * bs][m_], axis=0)
                gwt[gy, gx] = 1
    if gwt.sum() >= 4:
        num = np.stack([ndi.gaussian_filter(grid[..., c] * gwt, 1.6) for c in range(3)], -1)
        den = ndi.gaussian_filter(gwt, 1.6)
        num2 = np.stack([ndi.gaussian_filter(grid[..., c] * gwt, 5) for c in range(3)], -1)
        den2 = ndi.gaussian_filter(gwt, 5)
        gfill = np.where(den[..., None] > 0.08, num / np.maximum(den, 1e-4)[..., None],
                         np.where(den2[..., None] > 0.01, num2 / np.maximum(den2, 1e-4)[..., None], T))
        Tloc = np.stack([ndi.zoom(gfill[..., c], (h / gh, w / gw), order=1, mode='nearest', grid_mode=True)[:h, :w] for c in range(3)], -1)
    else:
        Tloc = np.broadcast_to(T, (h, w, 3)).copy()
    B = np.where(inside[..., None], Tloc, PG).astype(np.float32)
    lumB = np.where(inside, lum(Tloc), lumPG)
    blk = opts.get('blk', 4.0)

    D = P - B
    e = D.max(2)                                   # quanto está mais claro que o fundo
    dk = lumB - L                                  # quanto está mais escuro que o fundo
    a_min = np.clip((D / (255.0 - B)).max(2), 0, 1)

    span = np.maximum(lumB - blk, 1e-3)
    dark_ok = span >= 8                            # dá pra ver contorno preto contra este fundo?

    THI = opts.get('thi', 70.0)
    DK = opts.get('dk', 6.0)
    body = (e > THI) | (dark_ok & (dk > DK))
    lab_b, nb = ndi.label(body)
    if nb:
        idxb = np.arange(1, nb + 1)
        ar = ndi.sum(body, lab_b, index=idxb)
        br = ndi.maximum(e, lab_b, index=idxb)
        drop = np.zeros(nb + 1, bool); drop[1:] = (ar < opts.get('speck', 22)) & (br < THI)
        body &= ~drop[lab_b]
    near_body = ndi.distance_transform_edt(~body) <= 3.0
    a_dark = np.where(dark_ok & near_body, smooth(dk, 2.2, DK - 0.5), 0)

    # fundo "com certeza": cor igual à do fundo (dentro do ruído)
    bglike = (e < 7) & (np.abs(dk) < 3.2)
    # na faixa da borda do quadro: qualquer cor entre a da página e a do quadro é fundo
    v = T - PG
    tt = np.clip(((P - PG) @ v) / max(float(v @ v), 1e-3), -0.15, 1.15)
    dist_seg = np.abs(P - (PG + tt[..., None] * v)).max(2)
    edge_bg = band & ((dist_seg <= 6) | ((np.abs(P - T).max(2) <= 16) & (L < lumT + 14)))
    sat = P.max(2) - P.min(2)
    skipc = opts.get('skip_corner', [])
    cz_rim = np.zeros_like(corner_zone)
    for ci, (cx_, cy_) in enumerate([(tx0, ty0), (tx1, ty0), (tx0, ty1), (tx1, ty1)]):
        if ci in skipc: continue
        cz_rim |= (np.maximum(np.abs(xxc - cx_), np.abs(yyc - cy_)) < 36) & (sd < 7) & (sd > -5)
    edge_bg |= corner_zone & (L < lumT + 16) & (sat < 30)
    edge_bg |= cz_rim & (L < lumT + 48) & (sat < 34)
    # friso da borda do quadro (algumas pranchas têm uma linha mais clara por dentro da borda):
    # em cada linha paralela à borda, o que é igual à "cor típica dali" (mediana de 21 px ao longo
    # da borda) e essa cor é escura e sem cor forte -> é o friso/fundo, não é arte
    def rim_rows(Pr_, lo, hi):
        seg = Pr_[lo:hi]
        if len(seg) < 30: return np.zeros(len(Pr_), bool)
        med = np.stack([ndi.median_filter(seg[:, c], size=21, mode='nearest') for c in range(3)], -1)
        okm = (np.abs(seg - med).max(1) <= opts.get('rimtol', 9)) & ((med.max(1) - med.min(1)) < 34) & (med @ LUMW < lumT + 48)
        out_ = np.zeros(len(Pr_), bool); out_[lo:hi] = okm
        return out_
    cr = int(rad + 5)
    for q in range(-4, 7):
        for yy_ in (ty0 + q, ty1 - 1 - q):
            if 0 <= yy_ < h: edge_bg[yy_] |= rim_rows(P[yy_], tx0 + cr, tx1 - cr)
        for xx_ in (tx0 + q, tx1 - 1 - q):
            if 0 <= xx_ < w: edge_bg[:, xx_] |= rim_rows(P[:, xx_], ty0 + cr, ty1 - cr)
    bglike |= edge_bg
    body &= ~edge_bg

    st8 = np.ones((3, 3), bool)
    lab, n = ndi.label(bglike)
    area = ndi.sum(bglike, lab, index=np.arange(1, n + 1)) if n else np.array([])
    outer = np.zeros(n + 1, bool)
    outer[np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))] = True
    outer[0] = False
    seeds_out = outer[lab]
    reached = ndi.binary_propagation(seeds_out, mask=~body, structure=st8)
    # bolsões de fundo fechados dentro da arte (vão entre enfeite e aro): abertos por padrão
    pk = np.zeros(n + 1, bool)
    if n:
        pk[1:] = (area >= opts.get('pocket_min', 60)) & ~outer[1:]
    pockets = pk[lab] & ~reached
    if opts.get('pockets', True) is False:
        pockets[:] = False
    if pockets.any():
        grow = ndi.binary_dilation(pockets, structure=st8, iterations=3, mask=~body)
        reached |= grow
    # pontos abertos à mão (fração do quadro): vão que é fundo mas tem sombra, etc.
    forced = np.zeros_like(body)
    for (fx, fy) in opts.get('open', []):
        px, py = int(tx0 + fx * (tx1 - tx0)), int(ty0 + fy * (ty1 - ty0))
        seedm = np.zeros_like(body); seedm[py - 1:py + 2, px - 1:px + 2] = True
        soft = e <= opts.get('open_thi', 45.0)          # tudo que não é cor forte (fundo, sombra, contorno)
        reg = ndi.binary_propagation(seedm & soft, mask=soft, structure=st8)
        strong = ndi.binary_dilation(~soft, structure=disk(opts.get('ow', 3.0)))
        forced |= reg & ~strong                        # o contorno (3 px) em volta da cor forte fica
        body |= reg & strong

    a_br = a_min + (1 - a_min) * smooth(e, 25.0, THI)
    a_br = np.where(e < 6.5, 0, a_br * smooth(e, 5.0, 12.0))
    A = np.where(reached, np.maximum(a_br, a_dark), 1.0).astype(np.float32)
    A[edge_bg] = 0
    A[seeds_out | pockets] = 0
    A[forced] = 0
    F = P.copy()
    m = reached & (A > 0.004)
    F[m] = np.clip(B[m] + D[m] / A[m][:, None], 0, 255)
    seeds = seeds_out | pockets
    fade_edge = smooth(np.abs(sd), 1.5, opts.get('fade', 11.0))
    glowish = reached & (A < 0.9) & (ndi.distance_transform_edt(~body) > 2.5)
    A = np.where(glowish, A * fade_edge, A).astype(np.float32)

    # --- contorno refeito: na borda do quadro (onde a arte foi cortada ou o contorno some na linha
    #     da borda) e fora dele quando a página é preta demais pra enxergar o contorno ---
    solid = (A > 0.9)
    lab, n = ndi.label(solid)
    if n:
        idx = np.arange(1, n + 1)
        area = ndi.sum(solid, lab, index=idx)
        ins = ndi.sum(solid & (sd > 3), lab, index=idx)
        ok = np.zeros(n + 1, bool); ok[1:] = (area >= 40) | (ins > 0)
        big = ok[lab]
        ow = opts.get('ow', 3.0)
        dist = ndi.distance_transform_edt(~big)
        zone = ((sd < 3.0) if not bool(dark_ok[~inside].any()) else (np.abs(sd) < 3.0)) | corner_zone
        ring = (np.clip(ow + 0.5 - dist, 0, 1) * zone * (~big)).astype(np.float32)
        An = ring + A * (1 - ring)
        blackc = np.array(opts.get('ink', (7, 5, 12)), np.float32)
        num = blackc * ring[..., None] + F * (A * (1 - ring))[..., None]
        F = np.where(An[..., None] > 1e-3, num / np.maximum(An, 1e-3)[..., None], F)
        A = An.astype(np.float32)

    # furinhos de 1-2 px no meio do corpo/contorno: fecha
    sol = A > 0.8
    closed = ndi.binary_closing(sol, structure=disk(1.5)) & ~sol & ~seeds
    A = np.where(closed, np.maximum(A, 0.97), A)

    # --- furo da foto ---
    ccx, ccy = (tx0 + tx1) / 2, (ty0 + ty1) / 2
    tw = (tx1 - tx0)
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    r0 = np.hypot(xx - ccx, yy - ccy)
    Pr, Pg_, Pb = P[..., 0], P[..., 1], P[..., 2]
    avatar = (L > 60) & (Pb > 170) & (Pb >= Pr - 12) & (Pb >= Pg_ - 12) & (r0 < 0.40 * tw)
    lab, n = ndi.label(avatar)
    cl = lab[int(ccy), int(ccx)]
    if cl == 0:
        near = lab[int(ccy) - 20:int(ccy) + 20, int(ccx) - 20:int(ccx) + 20]
        cl = np.bincount(near[near > 0]).argmax()
    hole = ndi.binary_fill_holes(lab == cl)
    edge = hole & ~ndi.binary_erosion(hole)
    ey, ex = np.where(edge)
    ex = ex.astype(np.float64); ey = ey.astype(np.float64)
    rng = np.random.default_rng(7)
    bestc = (ex.mean(), ey.mean(), 100.0, -1)
    for _ in range(600):
        i = rng.choice(len(ex), 3, replace=False)
        try:
            c = fit_circle(ex[i], ey[i])
        except Exception:
            continue
        if not np.isfinite(c[2]) or c[2] < 0.2 * tw or c[2] > 0.45 * tw: continue
        inl = (np.abs(np.hypot(ex - c[0], ey - c[1]) - c[2]) < 1.3).sum()
        if inl > bestc[3]: bestc = (c[0], c[1], c[2], inl)
    cx, cy, R = bestc[:3]
    for _ in range(3):
        sel = np.abs(np.hypot(ex - cx, ey - cy) - R) < 1.6
        if sel.sum() >= 12: cx, cy, R = fit_circle(ex[sel], ey[sel])
    rc = np.hypot(xx - cx, yy - cy)
    hole &= rc <= R * opts.get('hole_cap', 1.13)
    Rmax = float(rc[hole].max()) if hole.any() else float(R)
    # restos da foto (azul/violeta do degradê) presos entre o furo e um enfeite: saem também
    hy, hx = np.where(hole & ~(P.min(2) > 200))
    if len(hy) > 500:
        rowcol = np.zeros((h, 3), np.float32); have = np.zeros(h, bool)
        for y_ in range(hy.min(), hy.max() + 1):
            sel_ = hy == y_
            if sel_.sum() >= 6:
                rowcol[y_] = np.median(P[y_, hx[sel_]], axis=0); have[y_] = True
        if have.sum() > 20:
            ys_ = np.where(have)[0]
            for c in range(3):
                rowcol[:, c] = np.interp(np.arange(h), ys_, rowcol[ys_, c])
            like = (np.abs(P - rowcol[:, None, :]).max(2) < opts.get('avatol', 18)) & (rc < R * 1.2) & ~hole
            lab_e, ne = ndi.label(like)
            if ne:
                idx_e = np.arange(1, ne + 1)
                near_h = ndi.binary_dilation(hole, structure=disk(4))
                touch = ndi.sum(near_h, lab_e, index=idx_e) > 0
                ar_e = ndi.sum(like, lab_e, index=idx_e)
                rm = np.zeros(ne + 1, bool); rm[1:] = touch & (ar_e < opts.get('avamax', 260))
                hole |= rm[lab_e]
    closed_h = ndi.binary_closing(hole, structure=disk(2.5)) & ~hole & (np.abs(rc - R) < 4.5)
    lab_c, nc = ndi.label(closed_h)
    if nc:
        ar_c = ndi.sum(closed_h, lab_c, index=np.arange(1, nc + 1))
        okc = np.zeros(nc + 1, bool); okc[1:] = ar_c < opts.get('dash', 14)
        hole |= okc[lab_c]
    grow = opts.get('hole_grow', 1.6)
    dist_h = ndi.distance_transform_edt(~hole)
    hm = np.clip(grow + 0.5 - dist_h, 0, 1).astype(np.float32)      # 1 dentro do furo, cai em 1px
    A = A * (1 - hm)

    iw = opts.get('inner_w', 2.0)
    if iw > 0:
        art_near = ndi.binary_dilation(A > 0.5, structure=disk(3.0))
        dist_h2 = ndi.distance_transform_edt(~hole)
        ringi = (np.clip(iw + grow + 0.5 - dist_h2, 0, 1) * (~hole) * art_near).astype(np.float32)
        ringi = np.minimum(ringi, 1 - hm)                 # não entra no furo
        inkc = np.array(opts.get('ink', (10, 8, 16)), np.float32)
        An = ringi + A * (1 - ringi)
        num = inkc * ringi[..., None] + F * (A * (1 - ringi))[..., None]
        F = np.where(An[..., None] > 1e-3, num / np.maximum(An, 1e-3)[..., None], F)
        A = An.astype(np.float32)
    # vão fino entre o furo e o corpo da moldura: quando o contorno de dentro da arte tem a cor do
    # fundo, ele sai junto com o fundo e sobra um risco transparente em volta do furo (a foto
    # apareceria por ali). Fecha com tinta de contorno, só pertinho do furo.
    cheio = (A > 0.5) | hole | (hm > 0.5)
    fechado = ndi.binary_closing(cheio, structure=disk(opts.get('gap_r', 4.0)))
    vao = fechado & ~cheio & (ndi.distance_transform_edt(~hole) <= opts.get('gap_reach', 10.0))
    if vao.any():
        tinta = np.array(opts.get('ink', (10, 8, 16)), np.float32)
        F = np.where(vao[..., None], tinta, F)
        A = np.where(vao, 1.0, A).astype(np.float32)
    for (fx0, fy0, fx1, fy1) in opts.get('erase', []):
        ex0, ex1 = int(tx0 + fx0 * (tx1 - tx0)), int(tx0 + fx1 * (tx1 - tx0))
        ey0, ey1 = int(ty0 + fy0 * (ty1 - ty0)), int(ty0 + fy1 * (ty1 - ty0))
        A[max(0, ey0):max(0, ey1), max(0, ex0):max(0, ex1)] = 0
    mc = opts.get('min_comp', 0)
    if mc:
        sol_ = A > 0.25
        lab_m, nm = ndi.label(ndi.binary_dilation(sol_, structure=disk(1.5)))
        if nm:
            ar_m = ndi.sum(sol_, lab_m, index=np.arange(1, nm + 1))
            small = np.zeros(nm + 1, bool); small[1:] = ar_m < mc
            A = np.where(small[lab_m], 0, A)
            A = np.where((A < 0.25) & (ndi.distance_transform_edt(~(sol_ & ~small[lab_m])) > opts.get('glow_reach', 14)), 0, A)
    return dict(P=P, F=F, A=A, cx=float(cx), cy=float(cy), R=float(R), Rmax=Rmax, hole=hole, sd=sd, T=T, PG=PG, rad=rad,
                tile=(int(tx0), int(ty0), int(tx1), int(ty1)), origin=(int(X0), int(Y0)), reached=reached, body=body)


def cleanup(res, opts=None):
    """tira letreiros/restos de fora do quadro e pontinhos soltos de ruído"""
    opts = opts or {}
    A, sd = res['A'], res['sd']
    solid = A > 0.35
    near = ndi.binary_dilation(solid, structure=disk(3))
    lab, n = ndi.label(near)
    if n:
        idx = np.arange(1, n + 1)
        ins = ndi.sum(solid & (sd > 1.5), lab, index=idx)
        keep = np.zeros(n + 1, bool); keep[1:] = ins >= 6
        kept = keep[lab]
        # fora do quadro só fica o que está grudado em arte que começa dentro dele
        distk = ndi.distance_transform_edt(~kept)
        far = (sd < 1.5) & (distk > 9)
        A = np.where(far, 0, A)
        A = np.where((sd < 1.5) & near & ~kept, 0, A)
    # brilho que bate na borda da área recortada: some aos poucos em vez de cortar reto
    h, w = A.shape
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    dborder = np.minimum.reduce([xx, yy, w - 1 - xx, h - 1 - yy])
    fade = np.clip(dborder / 5.0, 0, 1)
    A = np.where(A < 0.9, A * fade, A)
    res['A'] = A.astype(np.float32)
    return res


def to_square(res, size=512, pad=2):
    A, F = res['A'], res['F']
    cx, cy, R = res['cx'], res['cy'], res['R']
    ys, xs = np.where(A > 0.06)
    half = max(np.abs(xs - cx).max(), np.abs(ys - cy).max()) + pad
    half = float(np.ceil(half))
    n = int(2 * half)
    canvas = np.zeros((n, n, 4), np.float32)
    ox, oy = int(round(cx - half)), int(round(cy - half))
    h, w = A.shape
    sx0, sy0 = max(0, ox), max(0, oy)
    sx1, sy1 = min(w, ox + n), min(h, oy + n)
    canvas[sy0 - oy:sy1 - oy, sx0 - ox:sx1 - ox, :3] = F[sy0:sy1, sx0:sx1]
    canvas[sy0 - oy:sy1 - oy, sx0 - ox:sx1 - ox, 3] = A[sy0:sy1, sx0:sx1] * 255
    res['native'] = canvas
    res['half'] = half
    return res


def limpar(res, opts=None):
    """conserto de pixels soltos no recorte pronto. Devolve o recorte e a contagem do que mexeu."""
    opts = opts or {}
    c = res['native']; n = c.shape[0]
    A = c[..., 3] / 255.0; F = c[..., :3]
    st = {}
    if opts.get('erase_c'):
        # apaga restos soltos dentro dos retângulos, sem tocar na peça principal (a maior)
        lab0, k0 = ndi.label(A > 0.5)
        main = np.zeros_like(A, bool)
        if k0:
            ar0 = ndi.sum(A > 0.5, lab0, index=np.arange(1, k0 + 1))
            main = ndi.binary_dilation(lab0 == (1 + int(ar0.argmax())), structure=disk(3))
        for (fx0, fy0, fx1, fy1) in opts['erase_c']:
            x0, x1, y0, y1 = int(fx0 * n), int(fx1 * n), int(fy0 * n), int(fy1 * n)
            box = np.zeros_like(main); box[y0:y1, x0:x1] = True
            kill = box & ~main
            st['apagado_mao'] = st.get('apagado_mao', 0) + int((A[kill] > 0.05).sum())
            A = np.where(kill, 0, A)
    solid = A > 0.5
    # 1) pontinhos opacos minúsculos e isolados (ruído da geração)
    lab, k = ndi.label(solid)
    if k:
        idx = np.arange(1, k + 1)
        ar = ndi.sum(solid, lab, index=idx)
        tiny = np.zeros(k + 1, bool); tiny[1:] = ar <= opts.get('tiny', 4)
        if tiny.any():
            others = solid & ~tiny[lab]
            far = ndi.distance_transform_edt(~others) > 9
            kill = tiny[lab] & far
            st['pontinhos'] = int(kill.sum()); A = np.where(kill, 0, A)
    # 2) manchinhas quase transparentes soltas, longe de qualquer desenho
    faint = (A > 0.02) & (A <= 0.5)
    lab, k = ndi.label(faint | solid)
    if k:
        idx = np.arange(1, k + 1)
        has_solid = ndi.sum(solid, lab, index=idx) > 0
        mx = ndi.maximum(A, lab, index=idx)
        ar = ndi.sum(faint, lab, index=idx)
        rm = np.zeros(k + 1, bool); rm[1:] = (~has_solid) & ((mx < 0.22) | (ar < 6))
        kill = rm[lab]
        st['manchas'] = int(kill.sum()); A = np.where(kill, 0, A)
    # 3) furinhos de 1-3 px dentro do desenho (pixel transparente cercado de desenho)
    holes = ndi.binary_fill_holes(A > 0.5) & ~(A > 0.5)
    lab, k = ndi.label(holes)
    if k:
        ar = ndi.sum(holes, lab, index=np.arange(1, k + 1))
        small = np.zeros(k + 1, bool); small[1:] = ar <= opts.get('pin', 3)
        fill = small[lab]
        if fill.any():
            # cor: média dos vizinhos opacos
            w_ = ndi.uniform_filter((A > 0.5).astype(np.float32), 5)
            col = np.stack([ndi.uniform_filter(F[..., ch] * (A > 0.5), 5) for ch in range(3)], -1) / np.maximum(w_, 1e-3)[..., None]
            F = np.where(fill[..., None], col, F); A = np.where(fill, 1.0, A)
            st['furinhos'] = int(fill.sum())
    # 4) pixel de cor "estourada" no meio de área lisa (bem diferente dos 8 vizinhos, que concordam entre si)
    inner = ndi.binary_erosion(A > 0.95, structure=np.ones((3, 3), bool))
    med = np.stack([ndi.median_filter(F[..., ch], size=3) for ch in range(3)], -1)
    lo = np.stack([ndi.minimum_filter(F[..., ch], footprint=np.array([[1,1,1],[1,0,1],[1,1,1]], bool)) for ch in range(3)], -1)
    hi = np.stack([ndi.maximum_filter(F[..., ch], footprint=np.array([[1,1,1],[1,0,1],[1,1,1]], bool)) for ch in range(3)], -1)
    spread = (hi - lo).max(2)
    out_ = np.maximum(F - hi, lo - F).max(2)             # quanto passa da faixa dos vizinhos
    hot = inner & (spread < 26) & (out_ > 34)
    st['estourados'] = int(hot.sum())
    F = np.where(hot[..., None], med, F)
    # 5) brilho (parte transparente) alisado de leve: tira o granulado
    glow = (A > 0.01) & (A < 0.6) & (ndi.distance_transform_edt(~(A > 0.85)) > 1.5)
    if glow.any():
        pm = F * A[..., None]
        pmb = np.stack([ndi.gaussian_filter(pm[..., ch], 0.9) for ch in range(3)], -1)
        Ab = ndi.gaussian_filter(A, 0.9)
        F = np.where(glow[..., None], pmb / np.maximum(Ab, 1e-3)[..., None], F)
        A = np.where(glow, Ab, A)
        st['brilho_alisado'] = int(glow.sum())
    c = np.concatenate([np.clip(F, 0, 255), (np.clip(A, 0, 1) * 255)[..., None]], -1).astype(np.float32)
    res['native'] = c; res['stats'] = st
    return res


def bleed(rgba, it=6):
    """espalha a cor da borda pra dentro da área transparente (evita franja escura ao redimensionar)"""
    rgb = rgba[..., :3].copy(); a = rgba[..., 3] / 255.0
    known = a > 0.5
    for _ in range(it):
        w = ndi.uniform_filter(known.astype(np.float32), 3)
        s = np.stack([ndi.uniform_filter(rgb[..., c] * known, 3) for c in range(3)], -1)
        new = (~known) & (w > 0.05)
        rgb[new] = s[new] / w[new][:, None]
        known = known | new
    out = rgba.copy()
    lowa = a < 0.5
    out[..., :3] = np.where((lowa & (a < 0.02))[..., None], rgb, rgba[..., :3])
    return out


def save_rgba(arr, path, size=None):
    im = Image.fromarray(np.clip(arr + 0.5, 0, 255).astype(np.uint8), 'RGBA')
    if size:
        # redimensiona com alfa pré-multiplicado (sem franja)
        a = np.asarray(im).astype(np.float32)
        pm = a.copy(); pm[..., :3] *= a[..., 3:4] / 255.0
        chans = [Image.fromarray(pm[..., c]).resize((size, size), Image.LANCZOS) for c in range(4)]
        pm = np.stack([np.asarray(c) for c in chans], -1)
        al = np.clip(pm[..., 3:4], 0, 255)
        rgb = np.where(al > 0.5, pm[..., :3] / np.maximum(al, 0.5) * 255.0, 0)
        im = Image.fromarray(np.clip(np.concatenate([rgb, al], -1) + 0.5, 0, 255).astype(np.uint8), 'RGBA')
    im.save(path)
    return im
