---
language: pt
stream: posts
title: "SoundThis: Transmitindo o Áudio do Desktop para Qualquer Navegador em Rust"
slug: soundthis-streaming-de-audio-rust
date: 2026-12-13
translates: posts-soundthis-desktop-audio-streaming
extra:
  image: static/posts/covers/posts-soundthis-streaming-de-audio-rust.png
tags: rust, linux, pipewire, websockets, gtk4, omarchy, audio
description: Por que construí o SoundThis - um único binário Rust que captura o áudio do desktop Omarchy e transmite para qualquer navegador na rede local com ~30-50ms de latência, uma janela nativa GTK4 e um widget de barra que acompanha o tema ao vivo.
---

Eu queria ouvir o que o desktop está tocando do outro lado da sala. Toda opção existente queria alguma coisa de mim: um app instalado no celular, um host proprietário só de Windows, um daemon, uma configuração de multicast com regras de roteamento. Então escrevi o **SoundThis**: um único binário Rust para Omarchy Linux que captura a saída de áudio do desktop e transmite para qualquer navegador na rede local.

Ele começou como comparação, não como produto. O [SoundIt](https://soundit.app/) faz a ideia central bem, mas é fechado e só roda no Windows. O AudioRelay exige um app em cada cliente e consome 80-120 MB de RAM. Snapcast e RTP multicast funcionam, mas a latência é medida em centenas de milissegundos, não dezenas. O celular no meu bolso já tem o melhor cliente já escrito: um navegador. Ninguém deveria precisar instalar nada para ouvir uma música.

## O Formato da Coisa

O SoundThis é um binário só. Dentro dele: um servidor de áudio assíncrono em Rust (Axum + Tokio), um cliente web Vite/TypeScript embutido e uma aplicação desktop GTK4/Libadwaita compilada. Os assets web são embutidos com `include_str!`, então o executável é autossuficiente - sem assets em runtime, sem servidor externo, sem acesso à internet. A build com GUI tem cerca de 6,2 MB; a headless, 2,8 MB.

Essa restrição de binário único é uma declaração de design. Uma ferramenta que transmite áudio por cinco minutos não deveria precisar de gerenciador de pacotes, runtime Node e arquivo de serviço para funcionar. Você abre pelo launcher e ela começa a transmitir em menos de três milissegundos, com uns 7 MB de RSS e menos de 0,5% de CPU enquanto está ativa.

## Latência É um Problema de Escalonamento

O pipeline é simples de descrever: o monitor do PipeWire/PulseAudio captura a reprodução do desktop como PCM estéreo 48 kHz 16 bits, o servidor difunde os quadros por WebSocket, e o navegador toca pela Web Audio API com um jitter buffer. Ir de 200 ms para 30-50 ms está todo no escalonamento: buffers pequenos, um agendador de jitter que mantém uma fila curta em vez de uma grande e nenhum resample desnecessário no meio.

Cada milissegundo de buffer é uma troca: de menos e o áudio engasga quando a rede oscila; de mais e você assiste a um vídeo com o som chegando depois que o ator para de falar. Os padrões são calibrados para LAN, onde o jitter é pequeno e previsível.

## Sincronização de Tema Sem Polling

A parte de que mais me orgulho não é o áudio. É o tema.

O Omarchy emite um evento `omarchy-hook theme-set` sempre que o tema do desktop muda. O SoundThis escuta esse evento e empurra a nova paleta pelo mesmo WebSocket para todos os navegadores conectados, então o player web, a janela GTK4 e o widget da barra mudam de cor no mesmo instante - zero polling HTTP, zero refresh. As capturas do repositório mostram as três interfaces ciclando juntas por Tokyo Night, Catppuccin Latte, Gruvbox e White.

Isso também significa que o servidor de streaming tem um segundo emprego: é um barramento de eventos da identidade do desktop. Acabou sendo mais útil do que eu esperava para uma ferramenta que é, tecnicamente, sobre som.

## A Integração com o Desktop

A janela nativa é feita em GTK4 e Libadwaita, seguindo a arquitetura de ferramentas como o `lan-mouse`: sem subprocessos, sem navegador embutido. Ela mostra um QR code ao vivo para o celular, os ouvintes conectados e um botão de copiar/abrir a URL do stream. O foco de instância única é tratado pelo próprio app.

O widget da barra do Omarchy (`KeyboardPanel` + `BarIconButton`) mostra o status da transmissão e o número de clientes; clicar abre um popout, clicar com o botão direito liga e desliga o compartilhamento. Fechar a janela para o stream, a menos que "Keep streaming in Omarchy bar" esteja marcado - aí o widget mantém tudo vivo.

Para conectividade, o servidor fala HTTP e HTTPS com `rustls`, gerando automaticamente um certificado X.509 autoassinado para `localhost` e o IP da LAN, porque o navegador recusa certas APIs em origem insegura e ninguém deveria brigar com avisos de certificado para ouvir áudio.

## Configuração e Empacotamento

Tudo é configurável por `~/.config/soundthis/config.toml` (ou `--config <caminho>`): porta, endereço de bind, TLS, tamanhos de buffer. No Omarchy a instalação é um comando - `omarchy pkg add soundthis` - que registra a entrada de desktop e o widget da barra; `omarchy pkg drop soundthis` remove tudo. Também existe tarball standalone por arquitetura (x86_64 e aarch64) e o caminho `cargo install`.

## O Que Eu Aprendi

- **Binário único é decisão de arquitetura, não detalhe de empacotamento.** Embutir o cliente web forçou uma interface limpa entre o servidor Rust e o player TypeScript.
- **A latência mora na estratégia de buffer.** O codec nunca foi o problema.
- **O gancho de tema multiplica recursos.** Dez linhas de WebSocket fizeram a ferramenta parecer nativa em todas as superfícies.
- **Navegador é a melhor plataforma de cliente que ninguém conta.** Instalação zero, todo aparelho, e a Web Audio API é genuinamente boa.

O projeto está em [soundthis](projects-soundthis-pt.html), e o código em [rodvieirasilva/soundthis](https://github.com/rodvieirasilva/soundthis) - licença MIT, com suíte de testes que exige 80% de cobertura nos lados Rust e TypeScript.

## Páginas Relacionadas

- Projeto: [SoundThis](projects-soundthis-pt.html)
- O desktop com que ele integra: [Personalizando Cada Tela no Omarchy 4.6](posts-omarchy-4-6-personalizando-cada-tela.html)
- [Meu currículo](resume-pt.html)
