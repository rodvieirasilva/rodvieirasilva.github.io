---
language: pt
stream: posts
title: "Criei uma Webcam Virtual em Rust à Prova de Falhas Para Não Cair na Banca do Meu TCC"
slug: phonecam-webcam-virtual-rust
date: 2026-12-13
translates: posts-phonecam-virtual-webcam-rust
extra:
  image: static/posts/covers/posts-phonecam-webcam-virtual-rust.png
  mermaid: true
tags: rust, linux, android, scrcpy, v4l2loopback, gtk4, omarchy, testing
description: Dias antes de apresentar meu TCC do MBA na USP/Esalq no Linux, construí o PhoneCam em Rust — com quadros de standby, reconexão automática e testes E2E caóticos que puxam o cabo cinco vezes e validam os pixels com OCR e Chromium headless.
---

Dias antes de defender meu [TCC do MBA na USP/Esalq](posts-aquisicao-projetos-ti-startups-restricao-orcamentaria.html), eu tinha um pesadelo bem específico: estar apresentando os slides no Linux e ver a webcam lavada do notebook — ou um script improvisado de `scrcpy` — congelar no meio de uma frase na frente da banca. Meu celular Android tinha uma câmera muito superior, e na minha mesa havia um cabo USB-C exatamente onde uma cotovelada podia derrubar tudo no pior segundo possível.

Então construí o **[phonecam](projects-phonecam-pt.html)**: um gerenciador nativo de webcam virtual em Rust para [Omarchy Linux](posts-omarchy-4-6-personalizando-cada-tela.html) que expõe qualquer Android como `/dev/video10` via `scrcpy` e `v4l2loopback`, sobrevive a desconexões bruscas de cabo com quadros de standby e reconexão automática, e comprova a própria resiliência no CI com testes E2E caóticos que leem os pixels de volta usando Tesseract OCR e um navegador headless de verdade. O código está aberto em [rodvieirasilva/phonecam](https://github.com/rodvieirasilva/phonecam).

## De onde isso veio

Durante muito tempo usei o celular como webcam no Linux do jeito artesanal: pluga o cabo, caça no histórico do shell as flags exatas de câmera do `scrcpy`, torce para o módulo `v4l2loopback` estar carregado com as opções certas e tenta adivinhar qual dos vinte `/dev/video*` é o virtual. Numa reunião informal isso até passa. Na hora H, quebra assim que um processo esquecido prende o dispositivo, o navegador se recusa a listar a câmera ou um esbarrão no cabo arranca o `/dev/video10` debaixo do Google Meet.

Com a banca do meu [TCC do MBA](posts-aquisicao-projetos-ti-startups-restricao-orcamentaria.html) batendo à porta — um estudo sobre aquisição de infraestrutura em nuvem sob restrição orçamentária que acabou fechando com **nota 10/10** — "provavelmente funciona se ninguém encostar no cabo" não era uma opção.

Eu já tinha um molde sólido de utilitários nativos em Linux na minha estação [setup-asus](projects-setup-asus-pt.html) vindo do [SoundThis](posts-soundthis-streaming-de-audio-rust.html) ([página do projeto](projects-soundthis-pt.html)): núcleo enxuto em Rust, janela desktop integrada ao tema ativo do Omarchy, instalação única sem pedir senha no uso diário e os checklists de engenharia do [ai-utils](projects-ai-utils-pt.html) ([artigo sobre os checklists](posts-ai-utils-checklists-de-engenharia.html)). O PhoneCam nasceu como o irmão de vídeo dessa mesma receita.

## De Qt Quick para GTK4 — e a armadilha do `exclusive_caps`

O primeiro commit em 16 de novembro ([`47f41e9`](https://github.com/rodvieirasilva/phonecam/commit/47f41e9b9647adcfb65a9cbeb7cc2fb3e75eb7eb)) e a [`v0.1.0`](https://github.com/rodvieirasilva/phonecam/releases/tag/v0.1.0) ([`2a0683e`](https://github.com/rodvieirasilva/phonecam/commit/2a0683e9dd8864b88bdc95f746a80e7f92b9ed9d)) começaram em Rust + Qt Quick. Na manhã seguinte arranquei o Qt fora e migrei para **GTK4 / Libadwaita** nativo ([`88f9d18`](https://github.com/rodvieirasilva/phonecam/commit/88f9d18217805902a1ca8e4996940581ac8768cf)). O ganho foi imediato: binário nativo sem o peso de runtime QML, sincronização ao vivo com a cor de destaque em `~/.local/state/omarchy/current/theme/colors.toml` e um dashboard **TUI em Crossterm** ([`f595b66`](https://github.com/rodvieirasilva/phonecam/commit/f595b66a72a7ec34e9b9bc30646ca0e048a35109)) dirigindo exatamente a mesma máquina de estado via IPC HTTP REST local.

![Dashboard de terminal Crossterm do PhoneCam transmitindo ao vivo para /dev/video10](static/posts/phonecam-virtual-webcam-rust/tui.png)

Logo depois caí na armadilha clássica de câmera virtual no Linux — e pisei nela duas vezes.

Em 17 de novembro, tentando agradar o PipeWire, mudei o `v4l2loopback` para `exclusive_caps=0` ([`620a98c`](https://github.com/rodvieirasilva/phonecam/commit/620a98cc94053757205d3ba23414a5c1c3b36535)). Tudo parecia lindo em apps desktop até abrir o navegador. **Chromium e Brave ignoram dispositivos `v4l2loopback` em silêncio se `exclusive_caps=1` não estiver ativo**, porque sem ele o kernel anuncia o nó como saída e captura ao mesmo tempo. No dia seguinte, o commit [`767610d`](https://github.com/rodvieirasilva/phonecam/commit/767610d14b8f3a42fbc7a65f8f1ae781e7fa9af6) voltou imediatamente para `exclusive_caps=1` — e esse susto foi o motivo exato de eu incluir um teste E2E com navegador headless via WebRTC já na [`v0.2.1`](https://github.com/rodvieirasilva/phonecam/releases/tag/v0.2.1) ([`96933fd`](https://github.com/rodvieirasilva/phonecam/commit/96933fd0e7f9147fd450bf592282ed04238b140a)).

Outros dois detalhes "entediantes" de sistemas pesaram tanto quanto o vídeo antes da apresentação:

- **Root uma vez, zero senha no uso diário:** `sudo phonecam install` ([`293126c`](https://github.com/rodvieirasilva/phonecam/commit/293126c1e4bb24212ef0d1da9bb87cc83f62f4e2)) grava `/etc/modules-load.d/v4l2loopback.conf`, `/etc/modprobe.d/v4l2loopback.conf` (`exclusive_caps=1`), `/etc/udev/rules.d/99-v4l2loopback.rules` e um helper restrito para que o streaming diário rode 100% como usuário comum, sem jamais abrir janela de senha no meio de uma chamada.
- **Instância única e encerramento limpo:** Um `flock` no kernel em `$XDG_RUNTIME_DIR/phonecam.lock` ([`c86298c`](https://github.com/rodvieirasilva/phonecam/commit/c86298c4428e7992003ded62c78314204f2e2692)) impede que uma segunda abertura brigue pelo `/dev/video10` ou pela porta de IPC (em vez disso, foca a janela já aberta no Hyprland e sai com código 1). Em qualquer saída — `SIGINT`, `SIGTERM`, `SIGHUP`, fechar a janela GTK4 ou apertar qualquer tecla na TUI — os subprocessos são encerrados sem deixar nós duplicados para trás.

## Projetando para a hora em que o cabo solta

Uma webcam virtual que só funciona enquanto o cabo fica imóvel é um protótipo frágil. No `v4l2loopback`, o modo de falha é cruel: depois que Meet, Zoom, OBS ou Brave abre `/dev/video10` em uma resolução negociada (como `1280x720`), a morte súbita do `scrcpy` deixa o consumidor travado ou recebendo EOF — e se o processo voltar escrevendo em outra resolução, o kernel recusa o stream.

Para sobreviver a um esbarrão no USB ou a uma oscilação de Wi-Fi no meio da apresentação, coloquei um ciclo de standby e recuperação direto no `StreamManager` ([`2ae1086`](https://github.com/rodvieirasilva/phonecam/commit/2ae108623cc07c5529590f33ecb97114b1a6301a)):

```mermaid
flowchart LR
  Phone["Android<br/>USB ou Wi-Fi"] -->|"quadros scrcpy"| Dev["/dev/video10<br/>v4l2loopback"]
  Standby["ffmpeg standby<br/>mesma resolução"] -. "queda de cabo" .-> Dev
  Dev --> Apps["Meet / Zoom / OBS<br/>segue conectado"]
  Health["check_and_recover<br/>sonda ADB + Wi-Fi"] -. "celular volta" .-> Phone
```

1. **Quadro de standby imediato:** Assim que o monitor de saúde percebe que o `scrcpy` saiu inesperadamente em estado `Running`, o PhoneCam limpa o filho morto, entra em `StandbyWaitingReconnect` e sobe na hora um gerador de quadros pretos em `ffmpeg` na **exata resolução e taxa de quadros negociadas** (`color=c=black:s=<res>:r=<fps>`) alimentando `/dev/video10`. Para o navegador, a câmera nunca desconectou — apenas escureceu por alguns segundos.
2. **Recuperação autônoma em segundo plano:** Durante o standby, `probe_device_ready_for_reconnect()` sonda o ADB (e tenta reconectar ao IP de Wi-Fi salvo, quando configurado) **sem** segurar o mutex do `StreamManager`. Assim que o aparelho responde, o PhoneCam encerra o standby, aguarda `150ms` para o `v4l2loopback` estabilizar e relança o `scrcpy`. Se a subida falhar de forma transitória enquanto a depuração USB ainda renegocia, ele volta limpo para standby e tenta de novo, em vez de travar em `Error`.
3. **Plano B sem fio:** Um clique em **Enable USB TCP/IP** alterna o aparelho conectado no USB para a porta `5555`, permitindo puxar o cabo de propósito se você quiser liberdade na mesa sem refazer a configuração.

## Testes E2E caóticos: provando resiliência sem celular no CI

Havia uma armadilha em que eu me recusei a cair: escrever testes unitários que mockam `Command::new("scrcpy")`, conferem `exit_code == 0` e chamam o sistema de resiliente.

> **Conferir `pgrep scrcpy` não prova nada. Se você quer confiar numa webcam virtual numa defesa de TCC ao vivo, precisa puxar o cabo dela no CI e ler os pixels de volta.**

Os runners do GitHub Actions não têm um Samsung Galaxy plugado na porta USB. Mas têm `v4l2loopback-dkms`, `ffmpeg`, `ImageMagick`, `Tesseract`, `Xvfb` e Chromium/Brave headless. Em vez de confiar em códigos de saída, transformei a suíte de testes num pequeno laboratório de caos que sobe o **binário real do `phonecam`** contra shims de `adb` e `scrcpy` injetados no `PATH`, escrevendo quadros de vídeo reais em `/dev/video10`.

```mermaid
sequenceDiagram
  participant Test as Harness de Caos
  participant PC as phonecam --start
  participant V4L as /dev/video10
  participant App as Leitor Persistente
  participant OCR as Tesseract OCR
  Test->>PC: inicia (token 1000)
  PC->>V4L: quadros ao vivo
  V4L->>App: fluxo contínuo
  Test->>PC: puxa cabo simulado (5s+)
  PC->>V4L: quadros pretos de standby
  Note over App: continua vivo, zero EOF
  Test->>PC: reconecta (2111..2555)
  PC->>V4L: retoma vídeo ao vivo
  App->>OCR: snap.png atômico
  OCR-->>Test: número exato do ciclo lido
```

### A suíte caótica em cinco camadas

| Suíte | Script / Alvo | O caos ou contrato que comprova |
| :--- | :--- | :--- |
| **5 ciclos de queda + OCR** | `tests/test-reconnect-e2e.sh` | Puxa o cabo simulado 5 vezes (`>=5s` de standby por ciclo) enquanto um consumidor `ffmpeg` persistente segura `/dev/video10`; garante zero quedas do consumidor e confirma os tokens `1000`, `2111`…`2555` via Tesseract OCR ([`bd1fce0`](https://github.com/rodvieirasilva/phonecam/commit/bd1fce091aee68098812f40e934f373fbbdfe1ce)) |
| **OCR das transformações** | `tests/test-ocr-e2e.sh` | Transmite o token `7419` em modo normal, `--mirror`, `--rotation 90`, `--rotation 180` e `--invert`; aplica a transformação matemática inversa (`-flop`, `-rotate -90`, `-rotate 180`, `-negate`) e valida que o Tesseract ainda lê `7419` ([`2922a48`](https://github.com/rodvieirasilva/phonecam/commit/2922a4894e02981f266722af11630473ffa92cd4)) |
| **Captura WebRTC headless** | `tests/test-browser-e2e.sh` | Sobe Brave/Chromium headless em `tests/webcam-test.html?autorun=1`, valida `PhoneCam Virtual Camera` em `enumerateDevices()` e confirma via `fuser /dev/video10` que o motor WebRTC realmente abriu o dispositivo ([`96933fd`](https://github.com/rodvieirasilva/phonecam/commit/96933fd0e7f9147fd450bf592282ed04238b140a)) |
| **TUI em PTY e saída por tecla** | `tests/test-tui-e2e.sh` | Dirige `phonecam --tui` por um `pty` real em Python, valida o painel renderizado, envia uma tecla e garante o encerramento limpo |
| **Orçamento de recursos e teardown** | `tests/test-perf-e2e.sh` | Testa o bloqueio de segunda instância via `flock`, amostra `/proc/<pid>/status` 5 vezes (`~23 MB` de RSS frente ao teto de `50 MB`, `0 KB` de drift, `~1,2%` de CPU frente a `35%`), envia `SIGTERM` e garante zero processos órfãos antes de relançar ([`c86298c`](https://github.com/rodvieirasilva/phonecam/commit/c86298c4428e7992003ded62c78314204f2e2692)) |

Construir testes caóticos também expôs bugs reais do *próprio ambiente* — o tipo de armadilha que só aparece em runners headless no Linux:

- **O conflito de leitores com `exclusive_caps=1` e a corrida com `pipefail`:** Como `exclusive_caps=1` impede um segundo leitor de abrir `/dev/video10` (`Device or resource busy`), o consumidor persistente grava quadros no disco enquanto o loop de OCR faz a leitura. Nas primeiras rodadas no CI, o teste falhava de forma intermitente quando o Tesseract lia um PNG no meio da escrita sob `set -euo pipefail`. Copiar um snapshot atômico (`cp -f "$READER_FRAME" snap.png`) e proteger o subshell do OCR resolveu o problema de vez ([`c42f0bd`](https://github.com/rodvieirasilva/phonecam/commit/c42f0bdbea276706a50e0c3a6de03cb514430ede)).
- **O crash de fonte do ImageMagick headless:** Em runners Ubuntu limpos, o ImageMagick falhava ao desenhar nossos tokens numéricos de alto contraste com `unable to read font '(null)'` até instalarmos `fonts-dejavu-core` e adicionarmos descoberta explícita de fontes TrueType ([`be690d7`](https://github.com/rodvieirasilva/phonecam/commit/be690d709dda551330ec200637d4610de79947a9), entregue na [`v0.2.2`](https://github.com/rodvieirasilva/phonecam/releases/tag/v0.2.2)).
- **Setup do CI caindo de 12+ minutos para menos de 1 minuto:** Remover ~300 pacotes sobressalentes do antigo Qt após a migração para GTK4 e apontar o `apt` não-interativo para mirrors da Azure acelerou drasticamente tanto os builds `x86_64` quanto `aarch64-unknown-linux-musl` ([`ef330a8`](https://github.com/rodvieirasilva/phonecam/commit/ef330a82cc9de7844bc002a3956e686ca180e49f)).

## Blindagem interna depois da banca

A apresentação do TCC em si passou sem um único soluço de câmera — imagem nítida, zero quedas, **10/10** na banca. Passada a pressão do prazo, submeti o PhoneCam a uma rodada independente de revisão e endurecimento de segurança em quatro commits ([`8a1fe81`](https://github.com/rodvieirasilva/phonecam/commit/8a1fe81e6b7deefd654f3d0a7eb84b1820a175f6), [`c09190e`](https://github.com/rodvieirasilva/phonecam/commit/c09190e675cbe94aaf05a4b3a70f9138a74fb102), [`fb25f5b`](https://github.com/rodvieirasilva/phonecam/commit/fb25f5bd4c6ca6a108309d6cdbcf4edb2c1c794b), [`926945c`](https://github.com/rodvieirasilva/phonecam/commit/926945c82dc7c5051e6e72649cfa1bbf1626a775)):

- **IPC REST local travado por padrão:** Mesmo escutando em `127.0.0.1:41789`, uma aba de navegador pode tentar falar com um servidor HTTP local. A API agora nasce com CORS fechado (`cors_allowed_origins = []`), limite de `64 KB` por requisição, `api_token` aleatório gerado a cada inicialização (configurável para `random`, `none` ou segredo fixo com `auth_header` customizável) e um DTO `StartStreamPayload` enxuto para que chamadas HTTP só alterem opções de câmera/stream — jamais `video_nr`, `log_file`, `bind_host` ou `port`.
- **Fronteira de privilégio mais estreita e teardown educado:** Troquei regras amplas de `modprobe`/`rmmod`/`chmod` no sudoers por um helper dedicado em `/usr/local/libexec/phonecam-v4l2-ctl` que aceita apenas `{load|unload|chmod}`, e ajustei `detach_loopback_device()` para apenas registrar aviso em vez de dar `kill` em consumidores externos (OBS, Discord, navegadores) que ainda estejam usando `/dev/video10`.
- **Módulos abaixo de 300 linhas e checagens completas no CI:** Dividi todo arquivo de código e teste Rust para ficar abaixo de 300 linhas, injetei SHA de Git e timestamp UTC em tempo de compilação via `build.rs`, documentei o fluxo de release/rollback em `RELEASE.md` e liguei `ShellCheck`, `actionlint`, `cargo-audit`, `cargo-llvm-cov` e `Gitleaks` ([`83b5881`](https://github.com/rodvieirasilva/phonecam/commit/83b58810b6ad182f64952821e1a3dc7d6ff72b6f)) no pipeline.

## O que eu aprendi

- **Um prazo real deixa claro o que resiliência significa de verdade.** A régua nunca foi "sobe o `scrcpy`"; a régua era "o Meet continua vivo se alguém esbarrar no cabo USB no meio de uma frase".
- **Teste os pixels e o consumidor real, não a lista de processos.** Conferir tokens por OCR após cinco desconexões forçadas e validar `fuser /dev/video10` no Chromium headless pegou bugs reais de módulo de kernel e condição de corrida (`exclusive_caps=1`, snapshots com `pipefail`) que testes unitários jamais veriam.
- **Privilégio pertence à instalação, nunca ao caminho quente.** Um helper restrito instalado uma vez vence anos de atrito com senha de sudo.
- **Testes caóticos viram armadura para refatorar sem medo.** Quebrar o repositório inteiro em arquivos abaixo de 300 linhas e endurecer autenticação/CORS no IPC foi tranquilo porque a suíte E2E continuou validando quadros reais, travas reais e ciclos completos de reconexão a cada push.

## Próximos passos

O principal item na fila agora é cortar uma nova tag de release levando toda a rodada de segurança e modularização (`v0.3.0`), além de experimentar um teste de longa duração em hardware real num Android reserva do meu [homelab](projects-homelab-motog8power-pt.html) para exercitar transições reais entre USB e ADB via Wi-Fi fora dos mocks.

## Páginas Relacionadas

- Página do projeto: [phonecam](projects-phonecam-pt.html) ([repositório no GitHub](https://github.com/rodvieirasilva/phonecam))
- A apresentação que motivou o projeto: [Aquisição em Projetos de TI: O Processo Decisório em Startups sob Restrição Orçamentária (TCC do MBA)](posts-aquisicao-projetos-ti-startups-restricao-orcamentaria.html)
- O desktop para o qual ele foi feito: [Personalizando Cada Tela no Omarchy 4.6](posts-omarchy-4-6-personalizando-cada-tela.html) · [setup-asus](projects-setup-asus-pt.html)
- O projeto irmão de áudio em Rust: [SoundThis](projects-soundthis-pt.html) ([artigo](posts-soundthis-streaming-de-audio-rust.html))
- Os checklists de engenharia por trás da blindagem: [ai-utils](projects-ai-utils-pt.html) ([artigo](posts-ai-utils-checklists-de-engenharia.html))
- Trajetória e formação: [Meu Currículo](resume-pt.html)
