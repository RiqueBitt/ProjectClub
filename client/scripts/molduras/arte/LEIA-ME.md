# Molduras de perfil: a arte que está no ar

As 63 molduras da Loja usam a **arte do dono** (dez/2026): ele pegou os desenhos por código
desta pasta (`../*.mjs`) e refez no ChatGPT, num estilo mais brilhante. Esta pasta transforma
as imagens que ele mandou nos arquivos do site.

## O que tem aqui

| Arquivo | Pra quê |
|---|---|
| `gerar.py` | Faz tudo: recorta, limpa, anima e grava em `client/public/loja/` e as escalas em `server/scripts/molduras-escala.json` |
| `recorte.py` | Acha cada quadro da prancha, tira o fundo e a foto de exemplo, conserta pixels soltos |
| `brilho.py` | As estrelinhas piscando das molduras animadas (uma por coleção) |
| `ordem.json` | Qual quadro de cada prancha é qual moldura (na ordem em que aparecem) |
| `ajustes.json` | Acertos de uma moldura só (ver abaixo) |
| `fontes/` | Onde ficam as pranchas. **Não vão pro repositório** (16 MB); o dono tem os arquivos |

## Rodar

```
pip install numpy scipy pillow
python3 client/scripts/molduras/arte/gerar.py --saida /tmp/ver --conferir /tmp/ver   # só pra olhar
python3 client/scripts/molduras/arte/gerar.py                                        # grava no site
```

As pranchas entram em `fontes/` com estes nomes: `paradas-1.png` … `paradas-5.png` (as 36 sem
animação, na ordem do `ordem.json`) e `animadas-1.png` … `animadas-3.png` (as 27 que ganham
brilho). Cada prancha é uma página escura com quadros de cantos redondos, uma moldura por quadro
em volta de uma foto de exemplo azul.

Depois de gravar no site: suba `FRAME_ART` em `server/scripts/colecoes-data.js` e rode os seeds
(`seed-colecoes.js` e `seed-nostalgia.js`), como diz o CLAUDE.md.

## O que o recorte conserta sozinho

- fundo do quadro, letreiros e título da prancha: saem;
- brilho em volta do desenho: vira transparência de verdade (fica bom em tema escuro e claro);
- foto de exemplo: sai, e o furo ganha um contorno fino e igual em toda a volta;
- contorno que sumia na borda do quadro (ou fora dele, onde a página é preta): refeito;
- pontinhos soltos, manchas quase transparentes, furinhos de 1 a 3 px e pixels de cor estourada.

## `ajustes.json`

Chave `coleção/arquivo`. Os que já foram usados:

- `"pockets": false`: não abrir os vãos fechados cor de fundo (painel escuro que faz parte do desenho);
- `"pocket_min": N`: só abrir vão fechado com N pixels ou mais;
- `"open": [[x, y]]`: abrir à força o vão que tem esse ponto (fração do quadro, 0 a 1);
- `"thi": N`: a partir de quanto mais claro que o fundo já é "desenho" (padrão 70; menor pra arte escura);
- `"erase": [[x0, y0, x1, y1]]`: apagar um retângulo (fração do quadro);
- `"erase_c": [...]`: apagar restos soltos dentro do retângulo (fração do recorte pronto), sem tocar na peça principal;
- `"skip_corner": [n]`: não limpar o canto n do quadro (0 = cima-esquerda, 1 = cima-direita, 2 e 3 = os de baixo), quando tem arte ali;
- `"bgtol"`, `"speck"`, `"min_comp"`, `"glow_reach"`: quadro com fundo sujo (a Mira).

## Trocar a arte de uma moldura

Mande a prancha nova no lugar da antiga (mesma posição do quadro) e rode
`gerar.py --so coleção/arquivo`. Confira com `--conferir`.
