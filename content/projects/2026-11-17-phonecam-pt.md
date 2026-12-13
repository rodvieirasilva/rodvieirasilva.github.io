---
title: phonecam
slug: phonecam-pt
date: 2026-12-04
language: pt
translates: projects-phonecam
tags: rust, linux, webcam, omarchy, v4l2, gtk4, scrcpy
description: Gerenciador de dispositivo virtual de webcam de alta performance em Rust para o Omarchy Linux, com interface GTK4/Libadwaita, dashboard TUI, ADB via Wi-Fi e reconexão automática tolerante a falhas.
extra:
  language: Rust
  repo_url: https://github.com/rodvieirasilva/phonecam
  image: static/projects/phonecam.png
  technologies: ["Rust", "GTK4", "Libadwaita", "V4L2", "scrcpy", "ADB", "TUI", "Omarchy"]
  featured: true
---

**phonecam** é um gerenciador de webcam virtual de alta performance escrito em **Rust** (edição 2024) para **Omarchy Linux** e Arch Linux. Ele transforma qualquer smartphone Android (via USB ou ADB por Wi-Fi) em uma webcam UVC de latência zero (`/dev/video10`) reconhecida nativamente por OBS Studio, Discord, Zoom, Google Meet, Firefox e Chromium/Brave.

## Destaques

- **Duas Interfaces Nativas:** Conta com uma janela desktop **GTK4 / Libadwaita** que sincroniza em tempo real com o tema ativo do Omarchy (`colors.toml`) e um dashboard **TUI em Crossterm** com desconexão instantânea ao pressionar qualquer tecla.
- **Execução Sem Root:** Um instalador nativo único (`phonecam install`) configura o carregamento automático do `v4l2loopback`, opções do módulo e regras `udev`, garantindo execução diária 100% como usuário comum.
- **Instância Única e Encerramento Limpo:** Usa exclusão mútua via `flock` no kernel para evitar conflitos no dispositivo e garante a liberação limpa do `/dev/video10` e dos subprocessos (`scrcpy`, `ffmpeg`, `mpv`) em qualquer saída (`SIGINT`, `SIGTERM`, `SIGHUP`, fechamento da janela).
- **Controles de Câmera e Transformações em Tempo Real:** Seleção bidirecional entre câmera traseira/frontal e lentes, presets de recorte (16:9, 4:3, 1:1, sensor completo), mudança de resolução, espelhamento horizontal, rotação 180° e inversão de cores.
- **ADB Sem Fio e Reconexão Tolerante a Falhas:** Alternância de USB para TCP/IP com um clique, além de frames de standby automáticos e reconexão em segundo plano caso o cabo USB desconecte ou o Wi-Fi oscile.

## Desafios de Engenharia e Lições Aprendidas

Construir um pipeline confiável de câmera virtual no Linux — e provar que ele funciona em CI automatizado sem um celular físico conectado — trouxe desafios interessantes de sistemas:

1. **Descoberta WebRTC no Chromium / Brave (`exclusive_caps=1`):**
   Navegadores baseados em Chromium ignoram dispositivos `v4l2loopback` silenciosamente se o módulo do kernel não for carregado com `exclusive_caps=1`. Nos testes E2E em navegador headless (`tests/test-browser-e2e.sh`), também foi necessário adicionar `--log-level=0`, `--disable-gpu` e `--disable-dev-shm-usage` para encaminhar os logs de enumeração ao `stderr`, além de validar o vínculo com `/dev/video10` via `fuser`.

2. **Mantendo Chamadas de Vídeo Ativas em Desconexões de Cabo:**
   No `v4l2loopback`, quando um consumidor (OBS, Discord, navegador) mantém `/dev/video10` aberto em uma resolução negociada, uma queda abrupta do stream pode travar a chamada — e qualquer reconexão em resolução diferente é rejeitada. O PhoneCam resolve isso entrando imediatamente em um loop de standby na mesma resolução (`1280x720`) via `ffmpeg` assim que o `scrcpy` encerra, enquanto um loop em segundo plano (`check_and_recover`) monitora o ADB e retoma o vídeo ao vivo assim que o aparelho volta.

3. **Validação Real de Stream e Reconexão com OCR:**
   Em vez de confiar apenas em códigos de saída, criamos testes E2E (`test-ocr-e2e.sh` e `test-reconnect-e2e.sh`) que executam o binário real `phonecam --start` com shims simulados de `adb`/`scrcpy` transmitindo tokens numéricos de alto contraste pré-renderizados (`1000`, `2111`…`2555`). Como `exclusive_caps=1` impede uma segunda abertura simultânea de `/dev/video10` (`Device or resource busy`), o consumidor persistente grava quadros continuamente enquanto o **Tesseract OCR** lê snapshots atômicos (`cp snap.png`) para evitar condições de corrida com `pipefail` — validando transformações (espelho, rotação 90°/180°, negativo) e confirmando o número exato na tela após 5 ciclos completos de desconexão e reconexão.

4. **Estabilidade e Velocidade no CI Headless:**
   Executar testes completos de loopback, OCR, TUI e GTK4 nos runners Ubuntu do GitHub Actions revelou armadilhas de ambiente: o ImageMagick falhava ao renderizar texto headless (`unable to read font '(null)'`) até incluirmos `fonts-dejavu-core` e busca explícita de fontes TrueType; e remover ~300 pacotes redundantes do antigo SDK Qt, combinando `apt` não-interativo com mirrors da Azure, reduziu a instalação de dependências de mais de 12 minutos para menos de 1 minuto em builds x86_64 e ARM64 (`aarch64-unknown-linux-musl`).

5. **Baixo Consumo e Checagem de Segurança:**
   Benchmarks contínuos no CI garantem uso de memória RSS abaixo de 50 MB (~23 MB medidos com 0 KB de drift) e CPU abaixo de 35% (~1,2%), acompanhados de varredura de segredos com `Gitleaks` no `mise` e no GitHub Actions.

## Artigo Relacionado

- [PhoneCam: Transformando um Android em Webcam do Linux com Rust](posts-phonecam-webcam-virtual-rust.html)
