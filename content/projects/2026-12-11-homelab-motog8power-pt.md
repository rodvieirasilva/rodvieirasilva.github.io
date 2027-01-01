---
title: "HomeLab: Servidor Doméstico Moto G8 Power"
slug: homelab-motog8power-pt
date: 2026-12-11
language: pt
translates: projects-homelab-motog8power
tags: homelab, android, termux, magisk, dns, adguard-home, caddy, rust, mcp
description: Um Moto G8 Power rooteado como servidor doméstico sempre ligado - AdGuard Home para DNS e DHCP, proxy reverso Caddy, SSH e APIs de WhatsApp/Telegram - tudo implantado como código.
extra:
  language: Shell
  repo_url: https://github.com/rodvieirasilva/setup-motog8power
  technologies: ["Android", "Magisk", "Termux", "AdGuard Home", "Caddy", "Rust", "waxum", "MCP"]
  featured: false
---

Um **Moto G8 Power** rooteado (`moto g(8) power`, `sofiar`, Android 11, Magisk + Termux) rodando como o servidor doméstico sempre ligado do homelab. O celular cuida do DNS, do DHCP, do proxy reverso, do acesso SSH e das APIs de mensageria, enquanto a máquina Ryzen continua rodando as cargas pesadas em Docker.

O que roda nele:

- **AdGuard Home** na porta 53 - upstreams DoH, DNSSEC, reescritas locais para as zonas do homelab, além do servidor DHCP (o DHCP do roteador foi aposentado sem nenhum aparelho trocar de IP)
- **Caddy** nas portas 80/443 com CA interna - `dns.home.arpa`, `caddy.home.arpa`, `proxy.home.arpa`, `waha.home.arpa`, `telegram.home.arpa`
- **SSH** - um sshd de root a partir de `/data/adb` (funciona antes do desbloqueio) e o sshd do Termux na 8022, com autenticação por chave e senha
- **waxum** - o gateway de API do WhatsApp em Rust, compilado para Android (musl estático via Zig e Android NDK)
- **telegram-mcp** - servidor MCP do Telegram para agentes de código
- **ai-memory** - servidor compartilhado de memória de longo prazo para agentes de código via MCP HTTP (`memory.home.arpa`), rodando o binário oficial Android `aarch64` a partir da [`v3.8.0`](https://github.com/akitaonrails/ai-memory/releases/tag/v3.8.0)
- **OpenObserve** + vmagent + um Collector OpenTelemetry mínimo - logs, métricas e traces de todos os serviços do celular, com seis dashboards servidos pelo Glance
- Porta adb fixa (`5555`), scripts de boot do Magisk e debloat reversível de apps da Motorola/Google

Tudo é reproduzível a partir do repositório [setup-motog8power](https://github.com/rodvieirasilva/setup-motog8power): scripts de instalação, configuração, verificação e teste, além da documentação.

## Post Relacionado

- [Meu Homelab Finalmente Me Diz Por Que Algo Quebrou](posts-observabilidade-homelab-openobserve.html) - logs, métricas e traces de todos os serviços em uma única instância do OpenObserve neste celular.
- [Do DragonBoard ao Moto G8 Power: Uma Nova Casa para o Homelab](posts-homelab-do-dragonboard-ao-motog8power.html)
- [Como Meu Celular Aprendeu a Checar as Próprias Atualizações](posts-phone-status-checador-de-atualizacoes.html) - o helper de estatísticas/dashboard que roda neste celular.
- [Como Faço Backup do Meu Homelab no Celular: 150 Mil E-mails em 5 GB](posts-arquivo-de-emails-no-celular.html) - o arquivo de e-mails: mbsync compilado no celular, movido para a área do root e deduplicado com hardlinks.
- [Como Troquei o Streaming Pago na Alexa por um Servidor Rust de 11 MB no Meu Homelab](posts-alexa-musica-youtube-homelab-rust.html) - Tailscale Funnel, Caddy com Let's Encrypt e split-horizon DNS no AdGuard Home na frente do [rj-home-skill](projects-rj-home-skill-pt.html).
- [Como Coloquei o ai-memory no Meu Homelab de Celular — e Mandei os Dois PRs para a v3.8.0](posts-ai-memory-android-temperatura-prs.html) - cross-compile para o Android bionic, decorator `llm_temperature` e aposentadoria do build local após os dois PRs entrarem na `v3.8.0`.
- [Cinco Tomadas, 375 Chaves AES e Zero Root: A Saga Tentando Hackear Minha TV Philips 2013](posts-tentando-fazer-root-tv-philips-47pfl8008g.html) - usando este celular como servidor DHCP temporário filtrado por MAC e aplicando quarentena DNS por cliente no AdGuard Home para o [setup-philipstv](projects-setup-philipstv-pt.html).
