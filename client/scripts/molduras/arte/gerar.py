#!/usr/bin/env python3
"""Gera as 63 molduras de perfil a partir das pranchas de arte do dono.

    python3 client/scripts/molduras/arte/gerar.py                      -> todas, direto em client/public/loja
    python3 client/scripts/molduras/arte/gerar.py --so cosmos/moldura-1,doceria
    python3 client/scripts/molduras/arte/gerar.py --saida /tmp/x       -> grava em outra pasta (pra olhar antes)
    python3 client/scripts/molduras/arte/gerar.py --conferir /tmp/ver  -> também monta folhas de conferência

Precisa de: pip install numpy scipy pillow
As pranchas ficam em arte/fontes/ (paradas-1…5.png e animadas-1…3.png; ver o LEIA-ME).

Sai: <coleção>/<arquivo>.webp (parada: 512 px; animada: 400 px com as estrelinhas) e a escala de
cada moldura em server/scripts/molduras-escala.json (o seed lê de lá).
"""
import argparse
import json
import os
import sys

import numpy as np
from PIL import Image, ImageDraw

AQUI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, AQUI)
import brilho  # noqa: E402
import recorte  # noqa: E402

RAIZ = os.path.abspath(os.path.join(AQUI, '../../../..'))
PUB = os.path.join(RAIZ, 'client/public/loja')
ESCALAS = os.path.join(RAIZ, 'server/scripts/molduras-escala.json')
FOLGA = 1.5          # a foto passa 1,5 px (na arte) por baixo do contorno de dentro
# Tamanho na tela. "Escala justa" = a foto enche o furo certinho; fica entre 1,57 e 1,96 e no
# app isso é grande demais (a moldura passa por cima do nome e do texto do lado). Então a
# moldura é mostrada menor e o aro cobre a beirada da foto, como nas molduras de outros apps:
#   escala = escala justa x ENCOLHE, no máximo TETO,
#   mas nunca tão pequena que a foto apareça por fora do aro (aro fino segura a escala).
ENCOLHE = 0.80
TETO = 1.45


def aro_de_fora(rgba, r0):
    """menor raio (em px da arte) até onde o aro é cheio a partir do furo, olhando em volta toda.
    Buraquinho de 1 px não conta; 3% das direções podem falhar (um vão pequeno do desenho)."""
    a = rgba[..., 3] / 255.0
    n = a.shape[0]; c = n / 2
    fora = []
    for th in np.linspace(0, 2 * np.pi, 360, endpoint=False):
        co, si = np.cos(th), np.sin(th)
        r = r0 + 0.5; vazio = 0
        while r < n / 2 - 1:
            if a[int(c + r * si), int(c + r * co)] < 0.5:
                vazio += 1
                if vazio >= 3: break
            else:
                vazio = 0
            r += 0.5
        fora.append(r - 0.5 * vazio)
    return float(np.percentile(fora, 3))


def forrar(rgba, half, furo, escala, tinta=(10, 8, 16)):
    """Com a moldura menor, a foto passa por baixo do aro. Onde o aro tem um vãozinho (ou brilho
    transparente) nessa faixa, a foto apareceria por ali: forra com tinta de contorno."""
    n = rgba.shape[0]; c = n / 2
    yy, xx = np.mgrid[0:n, 0:n]
    r = np.hypot(xx - c + 0.5, yy - c + 0.5)
    faixa = (r > furo + FOLGA + 1.0) & (r <= half / escala + 1.0)
    a = rgba[..., 3:4] / 255.0
    cor = rgba[..., :3] * a + np.array(tinta, np.float32) * (1 - a)
    out = rgba.copy()
    out[..., :3] = np.where(faixa[..., None], cor, rgba[..., :3])
    out[..., 3] = np.where(faixa, 255.0, rgba[..., 3])
    return out, int((faixa & (rgba[..., 3] < 128)).sum())


def escala_na_tela(rgba, half, furo):
    justa = half / (furo + FOLGA)
    aro = aro_de_fora(rgba, furo + FOLGA)
    minima = half / max(aro - 1.5, furo + FOLGA)          # menor que isso, a foto escapa do aro
    return round(min(justa, max(minima, min(justa * ENCOLHE, TETO))), 3), round(justa, 3), round(minima, 3)


def titulo_e_letreiros(im, rect, linha):
    """quanto dá pra subir acima do quadro sem pegar o título da prancha nem o letreiro do quadro de cima"""
    if linha == 0:
        faixa = im[:rect[1] - 3, :640].max(2) > 150
        ys = np.where(faixa.sum(1) > 0)[0]; xs = np.where(faixa.sum(0) > 0)[0]
        if len(ys) and rect[0] < xs.max() + 8:
            return max(2, rect[1] - ys.max() - 3)
        return 30
    topo = im[rect[1] - 40:rect[1] - 2, rect[0]:rect[0] + 260]
    txt = (topo.max(2) > 95) & ((topo.max(2) - topo.min(2)) < 30)
    ys = np.where(txt.sum(1) >= 3)[0]
    return int(max(1, 38 - ys.max() - 3)) if len(ys) else 11


def recortar_tudo(fontes, ordem, ajustes, so):
    """devolve {chave: (recorte RGBA no tamanho original, dados)}"""
    out = {}
    for tipo, n_pranchas in (('paradas', 5), ('animadas', 3)):
        i = 0
        for p in range(1, n_pranchas + 1):
            caminho = os.path.join(fontes, f'{tipo}-{p}.png')
            if not os.path.exists(caminho):
                sys.exit(f'Falta a prancha {caminho} (ver o LEIA-ME).')
            im = recorte.load(caminho)
            pg0, t0 = recorte.bg_colors(im)
            for rect in recorte.find_tiles(im, pg0, t0):
                col, arq, nome = ordem[tipo][i]; i += 1
                chave = f'{col}/{arq}'
                if so and chave not in so and col not in so:
                    continue
                linha = 0 if rect[1] < 200 else 1
                o = dict(pg0=pg0, t0=t0)
                o.update(ajustes.get(chave, {}))
                o.setdefault('mt', titulo_e_letreiros(im, rect, linha))
                res = recorte.extract(im, rect, linha, o)
                res = recorte.limpar(recorte.to_square(recorte.cleanup(res, o)), o)
                escala, justa, minima = escala_na_tela(res['native'], res['half'], res['Rmax'])
                dados = dict(nome=nome, animada=tipo == 'animadas', lado=int(2 * res['half']),
                             furo=round(res['Rmax'], 2), escala=escala, justa=justa, minima=minima,
                             consertos=res['stats'])
                arte, forrados = forrar(res['native'], res['half'], res['Rmax'], escala)
                if forrados: dados['consertos']['forro'] = forrados
                out[chave] = (recorte.bleed(arte), dados)
                print(f"{chave:44s} {nome:24s} escala {escala:.3f} (justa {justa:.3f}, mínima {minima:.3f})  {res['stats']}", flush=True)
        if i != len(ordem[tipo]) and not so:
            sys.exit(f'As pranchas "{tipo}" têm {i} quadros, mas ordem.json lista {len(ordem[tipo])}.')
    return out


def gravar(recortes, saida):
    for chave, (rgba, d) in recortes.items():
        col, arq = chave.split('/')
        os.makedirs(os.path.join(saida, col), exist_ok=True)
        dst = os.path.join(saida, col, f'{arq}.webp')
        im = Image.fromarray(np.clip(rgba + 0.5, 0, 255).astype(np.uint8), 'RGBA')
        if d['animada']:
            PM, A = brilho.load_native(im, 400)
            quadros, tempos = brilho.animate(PM, A, chave)
            quadros[0].save(dst, save_all=True, append_images=quadros[1:], duration=tempos, loop=0,
                            quality=84, alpha_quality=92, method=6, minimize_size=True, allow_mixed=True)
        else:
            PM, A = brilho.load_native(im, 512)
            brilho.to_image(PM, A).save(dst, quality=90, alpha_quality=96, method=6)
        d['kb'] = os.path.getsize(dst) // 1024


def foto_exemplo(n, r):
    a = np.zeros((n, n, 4), np.float32)
    yy, xx = np.mgrid[0:n, 0:n].astype(np.float32)
    t = yy / n
    a[..., 0] = 250 - 150 * t; a[..., 1] = 170 + 40 * t; a[..., 2] = 60 + 60 * t
    a[..., 3] = np.clip(r - np.hypot(xx - n / 2 + 0.5, yy - n / 2 + 0.5) + 0.5, 0, 1) * 255
    return Image.fromarray(a.astype(np.uint8), 'RGBA')


def conferir(recortes, pasta, por_folha=15, colunas=5, lado=200):
    """folhas com cada moldura em fundo escuro e claro, por cima de uma foto de exemplo no tamanho certo"""
    os.makedirs(pasta, exist_ok=True)
    chaves = list(recortes)
    for s in range(0, len(chaves), por_folha):
        lote = chaves[s:s + por_folha]
        linhas = (len(lote) + colunas - 1) // colunas
        folha = Image.new('RGB', (colunas * (2 * lado + 6), linhas * (lado + 24)), (60, 0, 80))
        for i, chave in enumerate(lote):
            rgba, d = recortes[chave]
            fr = Image.fromarray(np.clip(rgba + 0.5, 0, 255).astype(np.uint8), 'RGBA'); n = fr.size[0]
            x, y = (i % colunas) * (2 * lado + 6), (i // colunas) * (lado + 24)
            for j, fundo in enumerate(((14, 15, 20), (236, 238, 244))):
                base = Image.new('RGBA', (n, n), fundo + (255,))
                base.alpha_composite(foto_exemplo(n, n / 2 / d['escala'])); base.alpha_composite(fr)
                folha.paste(base.convert('RGB').resize((lado, lado), Image.LANCZOS), (x + j * lado, y + 18))
            ImageDraw.Draw(folha).text((x + 4, y + 3), f"{chave} {d['nome']} x{d['escala']}", fill=(255, 255, 255))
        folha.save(os.path.join(pasta, f'conferir-{s // por_folha + 1:02d}.jpg'), quality=90)


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('--fontes', default=os.path.join(AQUI, 'fontes'))
    ap.add_argument('--saida')
    ap.add_argument('--so', help='coleções ou coleção/arquivo, separados por vírgula')
    ap.add_argument('--conferir', help='pasta onde gravar as folhas de conferência')
    a = ap.parse_args()
    ordem = json.load(open(os.path.join(AQUI, 'ordem.json'), encoding='utf-8'))
    ajustes = json.load(open(os.path.join(AQUI, 'ajustes.json'), encoding='utf-8'))
    so = set(a.so.split(',')) if a.so else None
    recortes = recortar_tudo(a.fontes, ordem, ajustes, so)
    if not recortes:
        sys.exit('Nenhuma moldura com esse nome.')
    gravar(recortes, a.saida or PUB)
    if a.conferir:
        conferir(recortes, a.conferir)
    if not a.saida:
        escalas = json.load(open(ESCALAS, encoding='utf-8')) if os.path.exists(ESCALAS) else {}
        escalas.update({k: d['escala'] for k, (_, d) in recortes.items()})
        open(ESCALAS, 'w', encoding='utf-8').write(json.dumps(dict(sorted(escalas.items())), indent=2) + '\n')
    total = sum(d['kb'] for _, d in recortes.values())
    print(f"{len(recortes)} molduras, {total} KB. Escala de {min(d['escala'] for _, d in recortes.values())} a {max(d['escala'] for _, d in recortes.values())}.")


if __name__ == '__main__':
    main()
