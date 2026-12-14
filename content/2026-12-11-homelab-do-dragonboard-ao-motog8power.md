---
language: pt
stream: posts
title: "Do DragonBoard ao Moto G8 Power: Uma Nova Casa para o Homelab"
slug: homelab-do-dragonboard-ao-motog8power
date: 2026-12-11
extra:
  image: static/posts/covers/posts-homelab-do-dragonboard-ao-motog8power.png
translates: posts-homelab-from-dragonboard-to-motog8power
tags: homelab, android, termux, magisk, dns, adguard-home, caddy, rust, whatsapp, telegram, mcp
description: Migrando os serviços sempre ligados do homelab de um DragonBoard com Technitium DNS para um Moto G8 Power rooteado com AdGuard Home, Caddy, SSH e APIs de mensageria - tudo implantado como código.
---

O homelab já mudou de casa algumas vezes, mas desta vez ele foi morar em algo do tamanho de uma mão: um **Moto G8 Power** rooteado virou o servidor doméstico sempre ligado - DNS, DHCP, proxy reverso, SSH e as APIs de mensageria - enquanto o trabalho pesado continua na máquina Ryzen.

## De onde viemos

Por muito tempo os serviços pequenos e sempre ligados moraram num **DragonBoard** - uma placa ARM rodando Debian. Era nele que rodava o **Technitium DNS Server**, o servidor de nomes das zonas locais (`local` e `home.arpa`), onde cada serviço do homelab ganhava um nome: `traefik`, `portainer`, `jellyfin`, a pilha dos *arr, `immich`, `n8n` e muitos outros, todos apontando para a máquina Ryzen que de fato os executa em Docker.

Funcionava, mas era mais um computador para alimentar e atualizar: mais uma fonte, mais um cartão SD que pode morrer, mais um Debian para atualizar. E um celular tem algo que uma placa estilo Raspberry não tem - uma bateria. Com 4 GB de RAM, 64 GB de armazenamento e 5000 mAh, o Moto G8 Power é basicamente um servidor minúsculo com nobreak embutido.

## O celular como servidor

O aparelho é um `moto g(8) power` (codinome `sofiar`), Android 11, rooteado com **Magisk** e rodando **Termux** como userland Linux. Sem ROM customizada e sem chroot Linux para os serviços principais - apenas o kernel e o userland do próprio Android, operados por shell via SSH.

## O que a primeira versão faz

- **adb por Wi-Fi em porta fixa** - as portas de depuração sem fio são aleatórias e mudam a cada boot, então um script de boot do Magisk fixa o adbd na `5555`.
- **SSH do jeito certo** - um `sshd` de root rodando a partir de `/data/adb` (funciona até antes do desbloqueio, com binários OpenSSH próprios e ajustados), mais o `sshd` do Termux na `8022` para o usuário do app. Autenticação por chave e senha, tanto na 22 quanto na 8022.
- **DNS e DHCP** - **AdGuard Home** na porta padrão `53`, com upstreams DNS-over-HTTPS (Cloudflare e Google), DNSSEC e reescritas locais como `local`/`home.arpa` para o host principal e `dns.home.arpa` para o próprio celular. Quando o roteador não aceitou um DNS customizado, o celular assumiu também o DHCP - preservando todas as reservas antigas, sem nenhum aparelho trocar de IP.
- **Proxy reverso** - **Caddy** nas portas `80` e `443` com CA interna: `dns.home.arpa` para a UI do AdGuard, `caddy.home.arpa` para a API de administração do Caddy, `proxy.home.arpa` para o host principal de proxy, e `waha.home.arpa` e `telegram.home.arpa` para os serviços de mensageria.
- **APIs de mensageria** - **waxum**, um gateway de API do WhatsApp em Rust (sessões, mensagens, webhooks) compilado para Android, e **telegram-mcp**, um servidor MCP do Telegram com o qual os agentes de código conversam.
- **Debloat** - apps desnecessários da Motorola e do Google desativados (de forma reversível) com `pm disable-user`.

## A configuração como código

Tudo no celular é reproduzível a partir do `setup-motog8power`: uma tarefa do `mise` por assunto (`connect`, `adb-port`, `ssh`, `dns-install`, `dns-config`, `dhcp-config`, `caddy-install`, `glance`, `waxum-build`, `waxum-install`, `tailscale`, ...), scripts de shell em `scripts/setup` e documentação gerada do próprio aparelho - `mise run info` escreve o `docs/device-info.md` a partir do celular.

Os detalhes do dispositivo também ficam registrados: um Moto G8 Power (Snapdragon 665, seis núcleos, 4 GB de RAM, 49 GB em `/data`). A configuração vive como código (`caddy/`, `dns-rewrites.conf`, `debloat.conf`, `dhcp-reservations.example.txt`), enquanto as reservas reais de DHCP e as listas de MAC ficam num arquivo `.local` ignorado pelo git. Esse último detalhe importa quando o repositório é público e os endereços não são.

## Compilando Rust para Android

A parte interessante: o Android usa a libc **bionic**, enquanto os binários Linux publicados são ligados à glibc - simplesmente não rodam. Dois caminhos funcionaram a partir da estação x86_64:

1. **musl estático via Zig** - `aarch64-unknown-linux-musl`, usando o Zig como compilador C, arquivador e linker. Um binário totalmente estático roda no Android sem tocar na bionic.
2. **Android NDK** - `aarch64-linux-android` com o clang do NDK como linker, que é mais rápido (cerca de 11 minutos contra 21 numa máquina de 4 núcleos) e gera um binário PIE comum.

As duas compilações do waxum foram testadas no aparelho, e o suporte a build Android foi enviado como pull request ao projeto waxum.

## Lições aprendidas

- O armazenamento criptografado do Android fica bloqueado até o primeiro desbloqueio - serviços que precisam rodar antes disso têm que morar em `/data/adb` (o espaço privado do Magisk), não na home do Termux.
- O Termux não é uma distribuição Linux comum: não existe `/usr/bin/env`, nem `/tmp` gravável, e ferramentas instaladas via npm costumam precisar de ajuste no shebang.
- Binários estáticos são o grande equalizador: builds arm64 com musl simplesmente rodam no Android.
- Qualquer coisa escutando em porta abaixo de 1024 (DNS na 53, web na 80/443) exige root - e um celular rooteado tem root.
- A otimização de bateria precisa ser desativada para o Termux, senão o sistema mata o servidor enquanto ele dorme.

## Próximos passos

A primeira versão está rodando com tudo isso sobrevivendo a um reboot completo - adb, SSH, DNS, DoH, DHCP e Caddy voltam sozinhos. Próximos passos: mover mais serviços para fora das máquinas sempre ligadas, adicionar monitoramento e backup, e manter tudo reproduzível - porque tudo vive como código no [setup-motog8power](https://github.com/rodvieirasilva/setup-motog8power).

A versão curta deste projeto está na página [HomeLab: servidor doméstico Moto G8 Power](projects-homelab-motog8power-pt.html).
