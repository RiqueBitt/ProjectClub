THIRD-PARTY NOTICES — Project Club Voice (media-server + voice SDK)

mediasoup / mediasoup-client — https://github.com/versatica/mediasoup — ISC
mediasoup-demo — https://github.com/versatica/mediasoup-demo — ISC (padrões de encodings de tela, opções de Opus, enableRtx, setPreferredLayers/setPriority/requestKeyFrame)
LiveKit client-sdk-js — https://github.com/livekit/client-sdk-js — Apache-2.0 (presets de tela e bitrates; adaptive stream; degradationPreference)
LiveKit client-sdk-android — https://github.com/livekit/client-sdk-android — Apache-2.0 (abordagem de áudio interno)
lib-jitsi-meet — https://github.com/jitsi/lib-jitsi-meet — Apache-2.0 (contentHint/degradationPreference por fps)
@jitsi/rnnoise-wasm — Apache-2.0; RNNoise — https://github.com/xiph/rnnoise — BSD-3-Clause
web-noise-suppressor — https://github.com/sapphi-red/web-noise-suppressor — MIT (máquina de estados do noise gate)
coturn — BSD-3-Clause; Caddy — Apache-2.0; caddy-l4 — https://github.com/mholt/caddy-l4 — Apache-2.0 (TURN na 443, opcional); Electron — MIT
venmic — https://github.com/Vencord/venmic — MPL-2.0 (usado sem modificações)
uiohook-napi — https://github.com/SnosMe/uiohook-napi — MIT; inclui libuiohook — https://github.com/kwhat/libuiohook — LGPL-3.0-or-later (app de PC, apertar-pra-falar global; binário N-API sem modificações, arquivo .node separado em app.asar.unpacked e substituível; código-fonte nos links acima)
Mumble (BSD-3-Clause), Galene (MIT) — referências
Inspiração (ideias, sem código copiado): Vesktop/Equibop (GPL-3.0), Element Call, Spacebar, Revolt vortex (AGPL-3.0), Janus (GPL-3.0), eduMEET (MIT).

Tabler Icons — https://github.com/tabler/tabler-icons — MIT (ícones das insígnias e conquistas, site e app Android; ícones de cargo em `client/public/role-icons`; ícones de interface em `client/src/utils/uiIcons.js`)
Archivo (Omnibus-Type) — https://github.com/Omnibus-Type/Archivo — SIL Open Font License 1.1 (base das fontes PC Sans e PC Display do visual Fusão, em `client/public/fonts/pc`, com a licença em `OFL.txt` na mesma pasta)

## OpenVPN Community (app de Windows — VPN)

O instalador do Project Club para Windows inclui, como programa separado, o
OpenVPN Community 2.6 (https://openvpn.net), da OpenVPN Inc., sob a licença
GNU GPL versão 2. Ele é instalado só quando alguém usa a VPN pela primeira vez.
Código-fonte: https://github.com/OpenVPN/openvpn e
https://github.com/OpenVPN/openvpn-build. Os servidores da VPN são do projeto
VPN Gate (https://www.vpngate.net), da Universidade de Tsukuba.

## Praça — Club Penguin (Waddle Forever)

A Praça do Project Club é o Club Penguin rodando em cima do **Waddle Forever**
(https://github.com/nhaar/Waddle-Forever), de nhaar e colaboradores, sob a
licença MIT (cópia em `server/waddle/LICENSE`). O código do servidor (login,
mundo, salas, itens, puffles, iglus, carimbos, mini-jogos, festas, geração de
catálogos) está incorporado em `server/waddle/src`, com adaptações do Project
Club (pinguins no MySQL, mídia em cache + bucket, WebSockets no mesmo
servidor do site). O Waddle Forever, por sua vez, se baseia nos emuladores
Houdini (https://github.com/solero/houdini, MIT) e Mammoth
(https://github.com/wizguin/mammoth, MIT) e no cliente CPA
(https://github.com/Club-Penguin-Avalanche/CPA-Client).

O jogo em Flash roda no navegador pelo **Ruffle** (https://ruffle.rs — MIT ou
Apache-2.0, cópia em `client/public/ruffle/`). Club Penguin é marca da Disney;
os arquivos do jogo (SWFs) são o arquivo histórico distribuído pelo Waddle
Forever e não fazem parte deste repositório.
