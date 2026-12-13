---
language: pt
stream: posts
title: "PhoneCam: Transformando um Android em Webcam do Linux com Rust"
slug: phonecam-webcam-virtual-rust
date: 2026-12-13
translates: posts-phonecam-virtual-webcam-rust
extra:
  image: static/posts/covers/posts-phonecam-webcam-virtual-rust.png
tags: rust, linux, android, scrcpy, v4l2loopback, gtk4, omarchy
description: Como construí o PhoneCam - um gerenciador de dispositivos em Rust para Omarchy Linux que transforma um Android em /dev/video10 via scrcpy e v4l2loopback, com janela GTK4, TUI, teardown limpo e root só na instalação.
---

Meu celular tem uma câmera melhor que a do notebook. Por um tempo usei como webcam do jeito artesanal: pluga, acha as flags certas do `scrcpy`, torce para o módulo `v4l2loopback` ter sido carregado com as opções certas e tenta lembrar qual dos vinte `/dev/video*` é o falso. Funcionava até não funcionar - normalmente no meio de uma chamada, quando um módulo preso ou um processo esquecido segurava o dispositivo.

Então escrevi o **PhoneCam**: um gerenciador de dispositivos em Rust para Omarchy Linux que transforma um Android em webcam virtual de verdade em `/dev/video10`, com janela GTK4/Libadwaita, dashboard de terminal e um runtime que nunca pede senha. É open source em [rodvieirasilva/phonecam](https://github.com/rodvieirasilva/phonecam).

## O Pipeline

A arquitetura tem três camadas:

1. **Captura** - o `scrcpy` em modo câmera lê a câmera do celular por USB ou ADB sem fio.
2. **Destino** - os quadros vão para o módulo de kernel `v4l2loopback`, exposto como `/dev/video10`.
3. **Controle** - o núcleo em Rust cuida do ciclo de vida: carregar ou desanexar o módulo, iniciar e parar os subprocessos, rodar diagnósticos de ADB e aplicar transformações.

Qualquer app - OBS, Discord, Zoom, Google Meet, Chromium, Firefox - enxerga uma câmera UVC normal. Nada no app sabe que os quadros vieram de um celular.

## Root uma Vez, Zero Root em Execução

A parte difícil de uma ferramenta de webcam não é o vídeo. É o estado do sistema.

Carregar um módulo de kernel, definir opções, dar chmod no dispositivo e adicionar regras udev exige privilégio - uma vez. Então o `phonecam install` faz o trabalho de root na instalação e sai do caminho:

- `/etc/modules-load.d/v4l2loopback.conf` carrega o módulo no boot
- `/etc/modprobe.d/v4l2loopback.conf` define `exclusive_caps=1`, para os apps reconhecerem `/dev/video10` como dispositivo de captura real em vez de nó de vídeo genérico
- `/etc/udev/rules.d/99-v4l2loopback.rules` dá `MODE="0666"` e o grupo `video`
- um `/etc/sudoers.d/phonecam-v4l2loopback` bem estreito permite exatamente `modprobe v4l2loopback`, `rmmod v4l2loopback` e `chmod 666 /dev/video*` - nada além

Depois disso, o `phonecam` roda como usuário comum e nunca pede senha. A instalação também detecta `$SUDO_USER` e corrige o dono dos arquivos de configuração e do binário, porque `sudo` não deveria deixar arquivos de root na sua home.

## O Ciclo de Vida É o Produto

O recurso de que mais gosto é o entediante: **teardown limpo**.

Câmera virtual que sobrevive a um crash é maldição - a próxima execução encontra um dispositivo duplicado, os clientes continuam lendo quadros velhos, e você acaba reiniciando a máquina. O PhoneCam libera o hardware em todo caminho de término: `SIGINT`, `SIGTERM`, `SIGHUP`, fechar a janela e sair da TUI. Ele desanexa `/dev/video10`, mata os subprocessos de streaming (`scrcpy`, `ffmpeg`, `mpv`) e não deixa duplicata.

Um `flock` em `$XDG_RUNTIME_DIR/phonecam.lock` garante instância única. Abrir de novo traz a janela em execução para o foco no Hyprland e sai com código 1, em vez de corromper o dispositivo ou colidir na porta de IPC.

A GUI e a TUI falam com o núcleo Rust por um IPC REST local, então as duas frentes dirigem a mesma máquina de estado - a TUI não é uma segunda implementação.

## Resiliência

Celular desconecta. Wi-Fi cai. A engenharia interessante é o que acontece depois:

- **ADB sem fio** com `IP:PORTA`, mais um botão "Enable USB TCP/IP" que troca o celular USB para a porta 5555 antes de você desconectar o cabo.
- **Quadros de espera:** se o celular cai, quadros de fundo continuam alimentando `/dev/video10` para OBS, Discord ou Zoom não quebrarem com dispositivo morto, e o stream reconecta sozinho quando o celular volta.
- **Detecção:** marca, modelo, versão do Android e bateria ao vivo, com orientação clara quando o celular está offline ou esperando a autorização de depuração USB.
- **Seleção de câmera:** botões traseira/frontal sincronizados com o dropdown de lentes (wide, ultrawide, telephoto), e a linha de comando evita o conflito `Cannot specify both --camera-id and --camera-facing` do `scrcpy`.
- **Modos de corte:** sensor completo, 16:9, 4:3, quadrado 1:1 para stream de avatar ou corte central sob medida (`--crop=1920:1080:0:0`).
- **Transformações:** espelho horizontal para orientação de selfie, giro de 180° para tripé de cabeça para baixo e filtro negativo em tempo real no `ffmpeg`.

A janela também acompanha o tema do Omarchy e a cor de destaque ao vivo em `~/.local/state/omarchy/current/theme/colors.toml` - o tipo de detalhe que faz a ferramenta parecer nativa em vez de colada.

## Testando Câmera Sem Câmera

O CI não tem celular nem câmera, então os testes precisam ser criativos:

- **Orçamentos de recurso:** cada execução é medida continuamente para RSS abaixo de 25 MB (limite 50 MB), zero desvio de memória e CPU abaixo de 2% (limite 35%) - gerenciador de webcam deve ser invisível no `htop`.
- **Verificação por OCR:** um padrão de teste de alto contraste é renderizado, transmitido pelo pipeline, capturado de volta e lido com `tesseract` - se o OCR enxerga o padrão, os quadros realmente passaram por `/dev/video10`.
- **E2E de captura no navegador:** uma página headless de Chromium/Brave faz captura real de dispositivo via WebRTC, provando que a câmera virtual é usável por um navegador, não só presente.
- **Testes de reconexão** derrubam a conexão com o celular no meio do stream e verificam o comportamento de espera e reconexão.

## O Que Eu Aprendi

- **Privilégio deve ser etapa de instalação, não imposto de runtime.** A entrada no sudoers é estreita porque acertar isso uma vez é chato e errar para sempre é pior.
- **Teardown é recurso.** Tratamento de sinais e desanexação idempotente são o que tornam a ferramenta confiável.
- **Teste os pixels, não a lista de processos.** OCR e captura no navegador provam o pipeline de ponta a ponta; checar que o `scrcpy` está rodando não prova nada.
- **A TUI não é brinquedo.** Numa máquina headless ou remota ela é o jeito mais rápido de anexar uma câmera.

O projeto está na [página do PhoneCam](projects-phonecam.html), e o binário sai para x86_64 e aarch64 com entrada de desktop GTK4 e uma tarefa `mise` para cada passo.

## Páginas Relacionadas

- Projeto: [PhoneCam](projects-phonecam-pt.html)
- O desktop que ele usa: [Personalizando Cada Tela no Omarchy 4.6](posts-omarchy-4-6-personalizando-cada-tela.html)
- Outra ferramenta Rust para o mesmo desktop: [SoundThis](posts-soundthis-streaming-de-audio-rust.html)
- [Meu currículo](resume-pt.html)
