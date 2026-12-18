"""Brilho das molduras animadas (uma por coleção): estrelinhas de 4 pontas que piscam uma
depois da outra dando a volta na moldura, nos pontos mais claros do desenho.

Só um pedacinho muda a cada quadro, e o WebP animado guarda só esse pedacinho: o arquivo
fica leve (uns 200 KB) mesmo com a arte toda detalhada.
"""
import numpy as np
from PIL import Image
from scipy import ndimage as ndi

DELAY = 80        # ms por quadro; 8 estrelinhas x 3 quadros
PAUSA = 400       # ms parada entre uma volta e outra


def load_native(im, size):
    """redimensiona o recorte com alfa pré-multiplicado (sem franja)"""
    a = np.asarray(im.convert('RGBA')).astype(np.float32)
    pm = a.copy(); pm[..., :3] *= a[..., 3:4] / 255.0
    ch = [np.asarray(Image.fromarray(pm[..., c]).resize((size, size), Image.LANCZOS)) for c in range(4)]
    pm = np.stack(ch, -1)
    A = np.clip(pm[..., 3] / 255.0, 0, 1)
    PM = np.clip(pm[..., :3], 0, 255 * A[..., None])
    return PM, A


def to_image(PM, A):
    A = np.clip(A, 0, 1)
    rgb = np.where(A[..., None] > 1 / 510, PM / np.maximum(A, 1 / 510)[..., None], 0)
    out = np.concatenate([np.clip(rgb, 0, 255), (A * 255)[..., None]], -1)
    return Image.fromarray((out + 0.5).astype(np.uint8), 'RGBA')


def anchors(PM, A, n, k=7, seed=1):
    """pontos onde as estrelinhas piscam: os lugares mais claros do desenho, bem espalhados"""
    L = (PM @ np.array([0.299, 0.587, 0.114], np.float32))
    Lb = ndi.gaussian_filter(L, 1.3) * (A > 0.9)
    mx = ndi.maximum_filter(Lb, size=11)
    ys, xs = np.where((Lb == mx) & (Lb > 150))
    order = np.argsort(-Lb[ys, xs])
    pts = []
    dmin = 0.17 * n
    for i in order:
        p = (xs[i], ys[i])
        if all((p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2 >= dmin * dmin for q in pts):
            pts.append(p)
        if len(pts) >= k: break
    if len(pts) < 5:                       # desenho escuro: completa com pontos do aro
        yy, xx = np.where(A > 0.9)
        rng = np.random.default_rng(seed)
        for i in rng.permutation(len(yy)):
            p = (xx[i], yy[i])
            if all((p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2 >= dmin * dmin for q in pts):
                pts.append(p)
            if len(pts) >= 6: break
    return pts


def star(n, cx, cy, size):
    """estrelinha de 4 pontas (mais 4 pontinhas na diagonal), intensidade 0..1"""
    yy, xx = np.mgrid[0:n, 0:n].astype(np.float32)
    dx, dy = xx - cx, yy - cy
    ln = 0.070 * n * size; w = 0.0042 * n * (0.8 + 0.4 * size)
    def arm(u, v, length):
        return np.exp(-(np.abs(u) / length) ** 1.15 * 3.2) * np.exp(-(v / w) ** 2)
    s = np.maximum(arm(dx, dy, ln), arm(dy, dx, ln))
    d1, d2 = (dx + dy) / np.sqrt(2), (dx - dy) / np.sqrt(2)
    s = np.maximum(s, 0.55 * np.maximum(arm(d1, d2, ln * 0.45), arm(d2, d1, ln * 0.45)))
    core = np.exp(-(dx * dx + dy * dy) / (2 * (0.011 * n * size) ** 2))
    halo = 0.42 * np.exp(-(dx * dx + dy * dy) / (2 * (0.036 * n * size) ** 2))
    return np.clip(np.maximum(s, core) + halo, 0, 1)


def animate(PM, A, key, k=8):
    """Estrelinhas piscando uma depois da outra, dando a volta na moldura.
    Só uma região pequena muda a cada quadro: o WebP animado guarda só esse pedacinho,
    então o arquivo fica leve (o resto do desenho é gravado uma vez só)."""
    n = A.shape[0]
    seed = sum(ord(c) for c in key)
    rng = np.random.default_rng(seed)
    pts = anchors(PM, A, n, k=k, seed=seed)
    c0 = n / 2
    pts.sort(key=lambda p: np.arctan2(p[1] - c0, p[0] - c0))        # ordem: dando a volta
    sizes = rng.uniform(0.95, 1.4, len(pts))
    stars = [star(n, x, y, s) for (x, y), s in zip(pts, sizes)]
    tints = []
    for (x, y) in pts:
        c = PM[int(y), int(x)] / max(A[int(y), int(x)], 0.2)
        tints.append(0.80 * 255 + 0.20 * np.clip(c, 0, 255))
    ramp = [0.5, 1.0, 0.62]                 # sobe, pico, desce
    frames = [to_image(PM, A)]              # 1º quadro: a moldura limpa (é o que aparece onde não anima)
    for f in range(3 * len(pts)):
        i, sub = divmod(f, 3)
        act = [(i, ramp[sub])]
        if sub == 0: act.append(((i - 1) % len(pts), 0.24))        # rabinho da anterior
        PMf, Af = PM.copy(), A.copy()
        for j, p in act:
            s_ = stars[j] * p
            s_ = np.where(s_ < 0.02, 0, s_)                          # nada de "poeira" longe da estrela
            PMf = PMf + s_[..., None] * tints[j]
            Af = np.clip(Af + s_ * 0.92, 0, 1)
        PMf = np.clip(PMf, 0, 255 * Af[..., None])
        frames.append(to_image(PMf, Af))
    return frames, [PAUSA] + [DELAY] * (len(frames) - 1)
