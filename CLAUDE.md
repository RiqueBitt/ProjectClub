# Project Club — guia pra quem (pessoa ou Claude) for mexer no projeto

Responda sempre em **português do Brasil**. Dono: RiqueBitt.

> Este repositório é **público**. Nunca coloque senhas, segredos, tokens ou
> chaves aqui (nem em commit, nem em comentário). Os segredos ficam nas
> variáveis de ambiente da Shard Cloud e no `.env` do servidor de mídia (VPS da Hostinger).

## Onde roda cada coisa

| Parte | Onde | Pasta |
|---|---|---|
| Site + API (Node/Express/Prisma) | Shard Cloud, app **ProjectClub** (`f9ba88be-b4b5-4c12-aa4a-699e94d41570`), https://projectclub.shardweb.app | `server/`, `client/` |
| Servidor em Rust (na frente do Node) | dentro do mesmo app: fica na porta do app, responde as rotas já portadas e repassa o resto pro Node (porta interna 3001). Ver "Rust na frente do Node" abaixo | `rust/`, `scripts/rustGateway.js` |
| Banco | MySQL e Redis da Shard Cloud (`DATABASE_URL`, `REDIS_URL` nas variáveis do app) | `server/prisma/` |
| Servidor de voz/vídeo/tela (mediasoup + TURN) | VPS da **Hostinger** `srv2072093` (179.197.228.137), código em `/opt/projectclub/media-server`. `wss://179-197-228-137.sslip.io` (saúde: `https://179-197-228-137.sslip.io/health`) | `media-server/` |
| VPS `projectclub-voz` (`7830da54-…`, 38.92.41.54) | IA Pingu (Ollama) e vigia de deploy — **pode estar desligada** | `scripts/deploy-watch.sh` |
| App do PC | Electron | `desktop/` |
| App Android | Kotlin/Compose nativo | `android-nativo/` |

## Publicar uma mudança

1. Commit e push em `main` (commits como `RiqueBitt <193559700+RiqueBitt@users.noreply.github.com>`, o e-mail privado do GitHub).
2. O CI (`.github/workflows/test.yml` e `deploy.yml`) testa, compila o `client/dist`
   e publica tudo pronto no branch `deploy`.
3. O `deploy.yml` chama `POST /api/system/deploy` e o app se atualiza sozinho.
   Se não atualizar, rode dentro do container (console da Shard Cloud):
   `cd /app && curl -fsSL https://raw.githubusercontent.com/RiqueBitt/ProjectClub/<sha-do-deploy>/scripts/self-update.sh | sh -s <sha-do-deploy>`
   e reinicie o app.
4. Confira: `curl https://projectclub.shardweb.app/api/system/deployed` mostra o SHA no ar.

Quem está com o site ou o app do PC aberto na hora continua na tela antiga até recarregar: os dois mostram o aviso
"Nova versão do Project Club disponível" (`client/src/components/UpdateAvailableBanner.jsx`). O app do PC abre o
site ao vivo, então mudança só do site não precisa de instalador novo.

## Apps (Windows, Linux, Android)

Mudou `desktop/**`, `android-nativo/**` ou `client/src/**` na `main`? O `build-apps.yml` gera os apps e publica
numa release nova (`vX.Y.Z`).

- A versão sai de `.github/scripts/next-version.js`: parte da **maior** versão que já existe, nunca repete número.
  (Antes repetia, os builds caíam dentro de uma release antiga e os downloads ficavam parados numa versão velha.)
- A release nasce **sem** ser a "mais recente". O job `finalize` troca isso no fim, com tudo publicado, e confere os
  links. Só aí os links `.../releases/latest/download/...` do site e a atualização automática passam pra ela.
- O que está no ar: `curl -sL https://github.com/RiqueBitt/ProjectClub/releases/latest/download/latest.yml`.
- Windows: instalador pequeno (`ProjectClub-Setup-Windows.exe`, tipo "nsis-web") com telas em português. Ele baixa
  o app (`.7z`) da release da própria versão e instala em `%LOCALAPPDATA%\Programs\Project Club`, sem pedir
  administrador. Configuração: `desktop/package.json` (`win`, `nsis`, `nsisWeb`) e `desktop/build/installer.nsh`.
- A release da versão é criada uma vez só, no começo (job `compute-version`); os builds só sobem os arquivos nela.
  (Antes cada build criava a sua ao mesmo tempo e a v1.52.0 saiu repetida: nenhuma virou a "mais recente".)
- Presença no Discord ("Jogando Project Club"): `desktop/discordPresence.js`. Mostra o que a pessoa está fazendo
  (pela página aberta no app), a call em que está (nome, quantas pessoas, mudo/surdo, tempo) ou o jogo aberto (nome e
  capa da Steam), com o nível da conta (o site manda por `electronAPI.discordInfo`). A arte grande muda conforme o que
  está fazendo (`client/public/discord/arte-*.png`, gerada por `desktop/scripts/discord-icones.mjs`), o logo fica no
  círculo pequeno, e tem os botões
  "Abrir o Project Club" e "Baixar o app". Usa o Application ID público do app "Project Club" no Discord Developer
  (nome e ícone grande se trocam lá). Não precisa de segredo.
- Mexeu no instalador? O workflow "Instalador do Windows (teste)" roda no Pull Request e instala de verdade num
  Windows limpo, inclusive por cima da versão antiga (`desktop/scripts/check-installer.js`).

O Club Penguin (Praça e Mini-Jogos) foi **removido** em nov/2026 — só as emojis `:cp_*:`
ficaram (`client/public/emoji-sets/clubpenguin`, `server/src/services/cpEmotes.js`).
As tabelas dele no banco (`Plaza*`, `WaddlePenguin`…) ficaram (o `db push` roda sem
`--accept-data-loss`); a mídia antiga no disco é apagada no boot (`server/src/services/cpCleanup.js`).

Ícones de cargo prontos: `client/public/role-icons/*.svg`, em traço no estilo da barra lateral (desenhos do
Tabler Icons, MIT), cada um já na cor do cargo. O cargo usa o caminho como ícone (ex.: `/role-icons/fundador.svg`).
Mudou a cor do cargo? O ícone não acompanha sozinho: troque a cor dentro do arquivo. O ícone do cargo aparece só na
frente do nome do cargo (título do grupo na lista de membros e no perfil), não do lado do nome da pessoa.

Loja (`client/src/pages/LojaPage.jsx`, `styles/loja.css`): desde dez/2026 é também a Economia, numa página só no desenho
que o dono mandou. Em cima o cartão da carteira e o baú diário (`components/shop/LojaTop.jsx`); embaixo o menu de
categorias e a vitrine com cards lisos (prévia, selo, nome, tipo, preço). `/economia` leva pra `/loja`; na barra de ícones
fica só a Loja. Saíram de vez: as raridades da Loja (a coluna `rarity` ficou no banco), o Passe do clube (as rotas de
temporada ficaram no servidor, sem tela) e a Loja dos criadores (no servidor ficaram só as leituras do que já foi
comprado: figurinhas e emojis). Coleções com 2 itens ou menos foram desativadas uma vez no boot
(`services/shopCollectionsPrune.js`); a staff pode ligar de novo.

Cartões da carteira (Loja, "Mostrar cartão" no chat): são itens da Loja (`ShopItem` kind `CARD`, key
`card:<ESTILO>`), criados no boot por `server/src/services/walletCard.js`. Preço em moedas/gemas, estoque e
"Dar a alguém" ficam no **Painel da staff → Loja → Cartões**. O Clássico é de todo mundo; Dourado e Arco-íris são
liberados pela assinatura. A regra de quem pode usar está nos dois: Node (`walletCard.js`) e Rust
(`rust/pc-server/src/routes/economy.rs`). Cada cartão tem arte e arrumação próprias: `client/src/components/WalletCardArt.jsx`
(desenhos em SVG) e as seções de cada estilo em `client/src/styles/wallet-card.css`.

Fontes da Loja (coleção **Fonte Mania**, antes "Pixels Galore"): os arquivos vêm do workflow
`pixel-fonts.yml` (`.github/scripts/fonte-mania.mjs`) pra `client/public/fonts/pixels-galore/`;
o servidor cria os itens no boot (`server/src/services/pixelsGalore.js`). Fonte nova = adicionar
nas duas listas e conferir a licença (uso comercial).

Banners desenhados por código (dez/2026): os 26 da Loja (`client/public/loja/<slug>/banner.webp`), os 3 do carrossel da
Central (`client/public/banners/central/`: Assinatura, e os de reserva de Evento e Novidade quando a staff não põe imagem)
e os 11 dos apps (`client/public/apps/<app>/banner.jpg`) saem de `client/scripts/banners/` (`kit.mjs` são as ferramentas de
desenho; `loja-a…d.mjs`, `central.mjs` e `apps.mjs` são as cenas). Gerar: `cd client && node scripts/banners/gerar.mjs`
(`--so <nome>` faz só um; `--prancha arquivo.jpg` monta uma foto com todos pra aprovar). Na Loja o logo da coleção entra
no meio do banner e na Central o texto entra à esquerda: o desenho principal fica à direita e o meio fica calmo. Nada de
personagem, marca ou capa conhecida nos desenhos.

Molduras de perfil (dez/2026): as 63 (58 das coleções, 3 da Nostalgia e as 2 de quem apoia) usam a **arte do dono**: ele
refez no ChatGPT, num estilo mais brilhante, os desenhos por código de `client/scripts/molduras/*.mjs` (que ficaram só
como base) e mandou em 8 pranchas. `client/scripts/molduras/arte/gerar.py` (Python: `pip install numpy scipy pillow`)
recorta cada moldura da prancha, tira o fundo e a foto de exemplo, conserta pixels soltos e grava em
`client/public/loja/<coleção>/moldura-*.webp` (paradas: 512 px; uma por coleção é **animada**: 400 px, com estrelinhas
piscando em volta, e o 1º quadro é a moldura limpa). As pranchas não ficam no repositório (16 MB; o dono tem): entram em
`arte/fontes/` na hora de gerar. Acerto de uma moldura só: `arte/ajustes.json` (o `arte/LEIA-ME.md` explica).
Cada moldura tem a sua escala, que o gerador mede e anota em `server/scripts/molduras-escala.json` (o seed grava; o teste
aceita de 1.2 a 1.6). Não é a escala "justa" (foto enchendo o furo: dava 1.57 a 1.96 e a moldura ficava gigante no app):
é 80% dela, no máximo 1.45, e o aro cobre a beirada da foto; aro fino segura a escala pra foto não aparecer por fora. O `banners/gerar.mjs` não mexe mais em
moldura (`--molduras-base --saida <pasta>` desenha a base antiga, só pra olhar). Trocou a arte de um arquivo que já existia? Suba
`FRAME_ART` (ou `BANNER_ART`) em `server/scripts/colecoes-data.js` e rode `node scripts/seed-colecoes.js` e `seed-nostalgia.js`: o `/loja` fica 30 dias
guardado no navegador e o `?v=` no endereço é o que faz todo mundo ver a nova.
As molduras estão **desligadas** no app: saíram em nov/2026, voltaram em 06/12/2026 com a arte nova e o dono mandou
desligar de novo no mesmo dia (não gostou de como ficaram). A foto não desenha moldura (`client/src/components/UserAvatar.jsx`;
Android `ui/common/Common.kt`) e a Loja não lista (`client/src/pages/LojaPage.jsx`, Provador em `components/shop/ShopTryOn.jsx`;
Android `ui/store/StoreScreen.kt`). Nada foi apagado: os arquivos, os itens no banco e a moldura que cada conta tinha
equipada continuam guardados. Religar = desfazer o desligamento nesses 5 arquivos (só com o dono pedindo).

Vitrine de aparelhos da página inicial (`client/src/pages/LandingPage.jsx`, `.lc-stage`): o monitor, o
notebook e o celular são molduras em CSS e as telas são **do app de verdade**
(`client/public/apps/projectclub/shots/vitrine-*.jpg`): no monitor e no celular, prints que o dono tirou
(app do PC e app de Android); no notebook, a tela de call montada com a comunidade real e as pessoas que
o dono escolheu. Pra trocar qualquer uma: `client/scripts/vitrine-fotos.mjs` (o começo do arquivo explica).
Os dados reais usados na foto da call ficam **fora do repositório** (são perfis de pessoas).

Visual do app (Configurações → Aparência → Visual → Estilo): **Clássico** (o padrão) ou **Fusão** (dez/2026: o
Clássico e o antigo Minimalista num só; o Minimalista saiu e quem usava ele vê a Fusão). Por dentro a Fusão é o
valor `visual: 'novo'` da conta (não mudou nada no Node nem no Rust). Ela liga `<html data-visual="club" data-fusao>`
e carrega `client/src/styles/club.css` (a base) e, por cima, `client/src/styles/fusao.css` (`utils/appearance.js`).
- Cada seção pinta o app com a sua cor: a barra de ícones marca a seção aberta no `<html>` (`data-fz-sec`,
  `components/ClubRail.jsx`) e o CSS troca `--fz-sec`. Em cima da cor o texto é sempre escuro (`--fz-on`).
- Tema: "Padrão" (id `preto`, as cores estão no `fusao.css`), Grafite, Meia-noite e Claro (cores do `club.css`).
  Cor de destaque: "Por seção" (id `azul`) ou uma cor só no app todo. Tema colorido ligado manda nos dois.
- Fontes próprias em `client/public/fonts/pc/` (PC Sans e PC Display, feitas da Archivo, licença OFL; ver o
  LEIA-ME de lá). Gerar de novo: `python3 client/scripts/fontes-pc.py`.
- Mexeu numa regra do `club.css`? Confira se o `fusao.css` não tem uma por cima (o seletor dele é mais forte).

Instâncias (Pública, Amigos, Empresarial…, `server/src/services/instances.js`): no PC são a **barra de servidores** na
`components/ClubRail.jsx` (rosto redondo que vira quadradinho, pílula na borda, bolinha de mensagem nova; estilos em
`styles/server-rail.css`, com regras próprias pra Fusão). No celular (≤600px) a barra vira uma coluna só com os servidores
dentro da gaveta de canais, e o nome da instância aparece no título da gaveta (`.sidebar-header-instance`); o seletor
pequeno ("Pública ▾", `components/InstanceSwitcher.jsx`) continua no topo. Toda troca passa por `useInstanceSwitch()`
(trava contra duplo clique, aviso se der erro, e no celular a gaveta não fecha: `keepMobileDrawerForNextNav` na store,
lido em `pages/MainApp.jsx`). No Android é `ui/home/InstanceRail.kt` (dentro da `ChannelsTab.kt`). Ícone de instância sempre
com `<StyledEmoji>` (emoji "cru" vira quadradinho no Linux).

Central (`client/src/pages/InicioPage.jsx`, `styles/home.css`): a página fica dentro de `.hub-frame` (`AnunciosEventosPage.jsx`), que limita a altura
pra o `.home` rolar por dentro; essa regra mora no `home.css` (já sumiu uma vez junto com o `hub-tabs.css` e a roda do mouse parou de rolar).
Enxuta desde dez/2026. Em cima o carrossel; logo
abaixo uma faixa de resumo com três azulejos (seu nível, quem está online ou em chamada, próximo evento); depois
Novidades, o presente da temporada, os Desafios (fechados numa linha; abrem ao clicar) e os vídeos (3, com "Ver mais").
Na lateral só Eventos (lista dos próximos; o calendário do mês abre no botão) e Atualizações (uma linha cada; o texto
abre ao clicar). Bloco novo na Central? Prefira uma linha que abre a mais um cartão sempre aberto. Na barra de ícones
da Fusão a Central vem em primeiro (`components/ClubRail.jsx`).

Ícones da interface: `client/src/components/UiIcon.jsx` + `client/src/utils/uiIcons.js` (desenhos do Tabler Icons,
MIT). Botão, menu ou aviso novo usa `<UiIcon name="…" />`, não emoji. Emoji fica só onde é conteúdo (status,
reações, seletor de emoji, textos de festa) e no Pingu (🐧). Os três botões da janela do app do PC (minimizar,
maximizar, fechar) são desenhos próprios em `client/src/components/TitleBar.jsx` (valem no Windows e no Linux).

Foto de perfil: nunca vai cor atrás de foto de verdade — foto sem fundo fica transparente (`avatarBackdrop` em
`client/src/components/UserAvatar.jsx`). A cor do perfil fica só no pinguim desenhado e na inicial de quem não tem foto.

Temas de emoji (Configurações → Aparência → Estilo de emoji): cada tema tem uma **folha** com todos os emojis do
seletor numa imagem só (`client/src/assets/emoji-atlas/<tema>-atlas.webp` + `.json`, gerada por
`client/scripts/emoji-atlas.mjs` a partir dos mesmos pacotes npm do CDN). O app baixa a folha logo ao abrir e
desenha o emoji direto dela (`StyledEmoji.jsx`, `utils/emojiStyle.js`); emoji fora da folha (tons de pele,
raros) ou grande (> 40px) usa a imagem avulsa do CDN. Trocar o tema avisa na hora os outros aparelhos da
mesma conta (evento de socket `self:prefs`).

Página escondida `/2000` (`client/src/pages/Retro2000Page.jsx`, `styles/retro2000.css`): a página de download e o
Blog no jeito de um portal dos anos 2000 (também `/2000/blog` e `/2000/blog/<artigo>`). Nenhum link do site leva
até ela e ela pede pra não ser indexada. O conteúdo é o de verdade: arquivos de download, apps, conversa e perguntas
vêm de `pages/public/landingContent.js` e `DownloadChooser.jsx` (os mesmos da página inicial), os artigos de
`pages/blog/posts.jsx` e os números de `/api/platform/pulse`. Os ícones são os emoticons do MSN que já estão no projeto.

## Rust na frente do Node

A reescrita em Rust vai entrando aos poucos (plano e o que já foi portado: `rust/PLANO.md`).
O CI compila o binário (`rust/bin/pc-server`, só no branch `deploy`) e o `scripts/deploy.js` sobe
o Node numa porta interna e o Rust na porta do app. Rota portada → o Rust responde (a resposta
sai com `x-served-by: rust`); o resto → Node.

- Está no ar? `curl https://projectclub.shardweb.app/api/system/rust` (no Node puro dá 404).
- **Mudou uma rota que já está em Rust? Tem que mudar nos dois** (Node em `server/src`, Rust em
  `rust/pc-server/src/routes`) — senão o site continua com o comportamento antigo. As rotas
  portadas estão em `rust/pc-server/src/lib.rs`.
- Desligar uma parte sem publicar nada: variável `PC_RUST_SKIP` com os começos de caminho que
  devem ir direto pro Node (ex.: `/api/economy,/api/friends`) e reiniciar o app.
- Desligar tudo: variável `PC_RUST=0` (ou um arquivo vazio `/app/.pc-rust-off`) e reiniciar o app.
- Proteções automáticas: leitura (GET) que der erro interno no Rust é respondida pelo Node; se o
  Rust cair 3 vezes em 2 minutos, o app volta sozinho pro Node puro até a próxima publicação.
- Testes do Rust: `cd rust && ./verificar.sh` (precisa de MySQL e Redis locais; o CI roda igual).

## Testes

- Servidor: `cd server && node --test test/<arquivo>.test.js` (precisa de `npm ci` na raiz).
- Android: o CI "Android nativo" compila o APK.

## Voz (servidor de mídia)

As chaves ficam no **Painel da staff → Servidor de voz** (criptografadas no
Redis e com cópia no banco). Valores:

- URL: `wss://179-197-228-137.sslip.io/ws` (com o `/ws` no fim — sem ele a call não conecta)
- Segredo: o `MEDIA_SERVER_SECRET` de `/opt/projectclub/media-server/.env` na VPS da Hostinger
  (hPanel → VPS → **Console web**: `grep SECRET /opt/projectclub/media-server/.env`)
- TURN: `turn:179-197-228-137.sslip.io:3478?transport=udp,turn:179-197-228-137.sslip.io:3478?transport=tcp,turns:turn-179-197-228-137.sslip.io:443?transport=tcp`
- Segredo do TURN: o `TURN_SECRET` do mesmo `.env`

Mudou algo em `media-server/`? Na VPS da Hostinger (Console web):
`cd /opt/projectclub && git pull && cd media-server && docker compose up -d --build`.

Lista de quem está em cada call (barra lateral, "tempo da call"): o servidor é a fonte da verdade
(`server/src/sockets/index.js` + `services/voiceRoomStore.js`, regras em `services/voiceRoster.js`) e o app se
conserta sozinho (`client/src/voice/rosterHeal.js`). Mexeu em entrar/sair/lista? Rode
`cd server && node --test test/voice-fantasma.test.js test/voice-fantasma-socket.test.js` — o segundo sobe o
código real dos sockets com clientes de verdade e pega "saí e continuo aparecendo na call".

## Regras do dono

- Nada de imagem gerada por IA: só arquivos originais do Club Penguin (CP Archives) ou arte do próprio dono.
  Exceção que o dono abriu (dez/2026): as molduras de perfil, que ele mesmo fez no ChatGPT. Vale só pra elas e só
  pra arte que ele manda; o Claude continua sem gerar imagem por IA pro projeto.
- Coisas grandes ou arriscadas: em branch separado até o dono liberar.
