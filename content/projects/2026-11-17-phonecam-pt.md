---
title: phonecam
slug: phonecam-pt
date: 2026-12-04
language: pt
translates: projects-phonecam
tags: rust, linux, webcam, omarchy, v4l2, gtk4, scrcpy
description: Gerenciador de dispositivo virtual de webcam de alta performance em Rust para o Omarchy Linux, com interface GTK4/Libadwaita, dashboard TUI, ADB via Wi-Fi, IPC local blindado e reconexão automática tolerante a falhas.
extra:
  language: Rust
  repo_url: https://github.com/rodvieirasilva/phonecam
  image: static/projects/phonecam.png
  technologies: ["Rust", "GTK4", "Libadwaita", "V4L2", "scrcpy", "ADB", "TUI", "Omarchy"]
  featured: true
---

**phonecam** é um gerenciador de webcam virtual de alta performance escrito em **Rust** (edição 2024) para [Omarchy Linux](posts-omarchy-4-6-personalizando-cada-tela.html) e Arch Linux. Construído e testado sob pressão antes da defesa do meu [TCC do MBA na USP/Esalq](posts-aquisicao-projetos-ti-startups-restricao-orcamentaria.html), ele transforma qualquer smartphone Android (via USB ou ADB por Wi-Fi) em uma webcam UVC de latência zero (`/dev/video10`) reconhecida nativamente por OBS Studio, Discord, Zoom, Google Meet, Firefox e Chromium/Brave.

## Destaques

- **Duas Interfaces Nativas:** Conta com uma janela desktop **GTK4 / Libadwaita** que sincroniza em tempo real com o tema ativo do Omarchy (`colors.toml`) e um dashboard **TUI em Crossterm** com desconexão instantânea ao pressionar qualquer tecla — ambos operando sobre a mesma máquina de estado via IPC REST local.
- **Execução Sem Root e Helper Restrito:** Um instalador nativo único (`sudo phonecam install`) configura o carregamento automático do `v4l2loopback`, `exclusive_caps=1`, regras `udev` e um helper dedicado em `/usr/local/libexec/phonecam-v4l2-ctl` (aceitando apenas `load`, `unload` ou `chmod`), garantindo execução diária 100% como usuário comum.
- **Instância Única e Encerramento Educado:** Usa exclusão mútua via `flock` no kernel para evitar conflitos no dispositivo e garante a liberação limpa do `/dev/video10` e dos subprocessos (`scrcpy`, `ffmpeg`, `mpv`) em qualquer saída (`SIGINT`, `SIGTERM`, `SIGHUP`, fechamento da janela), sem derrubar aplicativos externos que ainda estejam com o dispositivo aberto.
- **Controles de Câmera e Transformações em Tempo Real:** Seleção bidirecional entre câmera traseira/frontal e lentes, presets de recorte (16:9, 4:3, 1:1, sensor completo), mudança de resolução, espelhamento horizontal, rotação 180° e inversão de cores.
- **ADB Sem Fio e Reconexão Tolerante a Falhas:** Alternância de USB para TCP/IP com um clique, além de quadros de standby na mesma resolução e reconexão em segundo plano sem travar o mutex caso o cabo USB desconecte ou o Wi-Fi oscile.
- **IPC Local Blindado e Código Modular:** Nasce com CORS fechado (`cors_allowed_origins = []`), limite de `64 KB` por requisição, `api_token` aleatório gerado a cada abertura (configurável para `random`, `none` ou segredo fixo com `auth_header` customizado) e DTO restrito para parâmetros de câmera — com todos os arquivos Rust de código e teste abaixo de 300 linhas ([`fb25f5b`](https://github.com/rodvieirasilva/phonecam/commit/fb25f5bd4c6ca6a108309d6cdbcf4edb2c1c794b), [`926945c`](https://github.com/rodvieirasilva/phonecam/commit/926945c82dc7c5051e6e72649cfa1bbf1626a775)).

## Desafios de Engenharia e Lições Aprendidas

Construir um pipeline confiável de câmera virtual no Linux — e provar que ele aguenta caos em CI automatizado sem um celular físico conectado — trouxe lições valiosas de sistemas:

1. **Descoberta WebRTC no Chromium / Brave (`exclusive_caps=1`):**
   Navegadores baseados em Chromium ignoram dispositivos `v4l2loopback` silenciosamente se o módulo do kernel não for carregado com `exclusive_caps=1` ([`767610d`](https://github.com/rodvieirasilva/phonecam/commit/767610d14b8f3a42fbc7a65f8f1ae781e7fa9af6)). Nos testes E2E em navegador headless (`tests/test-browser-e2e.sh`), também passamos `--log-level=0`, `--disable-gpu` e `--disable-dev-shm-usage` para encaminhar os logs de enumeração ao `stderr`, além de validar o vínculo com `/dev/video10` via `fuser`.

2. **Mantendo Chamadas de Vídeo Ativas em Desconexões de Cabo:**
   No `v4l2loopback`, quando um consumidor (OBS, Discord, navegador) mantém `/dev/video10` aberto em uma resolução negociada, uma queda abrupta do stream pode travar a chamada — e qualquer reconexão em resolução diferente é rejeitada. O PhoneCam entra imediatamente em um loop de standby na mesma resolução via `ffmpeg` assim que o `scrcpy` encerra ([`2ae1086`](https://github.com/rodvieirasilva/phonecam/commit/2ae108623cc07c5529590f33ecb97114b1a6301a)), enquanto uma sonda em segundo plano (`probe_device_ready_for_reconnect`) monitora o ADB sem travar o estado e retoma o vídeo ao vivo assim que o aparelho volta — retornando ao standby em falhas transitórias em vez de travar em `Error`.

3. **Validação Real de Stream e Reconexão com Testes E2E Caóticos e OCR:**
   Em vez de confiar apenas em códigos de saída, `test-ocr-e2e.sh` e `test-reconnect-e2e.sh` executam o binário real `phonecam --start` com shims simulados de `adb`/`scrcpy` transmitindo tokens numéricos de alto contraste pré-renderizados (`7419`, `1000`, `2111`…`2555`). Como `exclusive_caps=1` impede uma segunda abertura simultânea de `/dev/video10` (`Device or resource busy`), o consumidor persistente grava quadros continuamente enquanto o **Tesseract OCR** lê snapshots atômicos (`cp snap.png`, [`c42f0bd`](https://github.com/rodvieirasilva/phonecam/commit/c42f0bdbea276706a50e0c3a6de03cb514430ede)) para evitar condições de corrida com `pipefail` — validando transformações (espelho, rotação 90°/180°, negativo) e confirmando o número exato na tela após 5 ciclos completos de desconexão e reconexão ([`bd1fce0`](https://github.com/rodvieirasilva/phonecam/commit/bd1fce091aee68098812f40e934f373fbbdfe1ce)).

4. **Estabilidade e Velocidade no CI Headless:**
   Executar testes completos de loopback, OCR, TUI e GTK4 nos runners Ubuntu do GitHub Actions revelou armadilhas sutis de ambiente: o ImageMagick falhava ao renderizar texto headless (`unable to read font '(null)'`) até incluirmos `fonts-dejavu-core` e busca explícita de fontes TrueType ([`be690d7`](https://github.com/rodvieirasilva/phonecam/commit/be690d709dda551330ec200637d4610de79947a9)); e remover ~300 pacotes redundantes do antigo SDK Qt, combinando `apt` não-interativo com mirrors da Azure, reduziu a instalação de dependências de mais de 12 minutos para menos de 1 minuto em builds `x86_64` e ARM64 (`aarch64-unknown-linux-musl`, [`ef330a8`](https://github.com/rodvieirasilva/phonecam/commit/ef330a82cc9de7844bc002a3956e686ca180e49f)).

5. **Baixo Consumo, IPC Blindado e Checagens Completas:**
   Benchmarks contínuos no CI garantem uso de memória RSS abaixo de `50 MB` (`~23 MB` medidos com `0 KB` de drift) e CPU abaixo de `35%` (`~1,2%`), acompanhados de autenticação por token no IPC ([`c09190e`](https://github.com/rodvieirasilva/phonecam/commit/c09190e675cbe94aaf05a4b3a70f9138a74fb102)), metadados de Git SHA e timestamp UTC em tempo de compilação (`build.rs`), `RELEASE.md`, e checagens de `ShellCheck`, `actionlint`, `cargo-audit`, `cargo-llvm-cov` e `Gitleaks`.

## Artigos Relacionados

- [Criei uma Webcam Virtual em Rust à Prova de Falhas Para Não Cair na Banca do Meu TCC](posts-phonecam-webcam-virtual-rust.html)
- [Aquisição em Projetos de TI: O Processo Decisório em Startups sob Restrição Orçamentária (TCC do MBA)](posts-aquisicao-projetos-ti-startups-restricao-orcamentaria.html)
