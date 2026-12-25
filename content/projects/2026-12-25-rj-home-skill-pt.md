---
language: pt
title: rj-home-skill
slug: rj-home-skill-pt
date: 2026-11-30
translates: projects-rj-home-skill
tags: rust, alexa, homelab, self-hosting, youtube, tailscale, mcp, sqlite
description: Skill customizada da Amazon Alexa e gateway local de áudio do homelab em Rust - toque qualquer música do YouTube nos dispositivos Echo com custo zero de nuvem, zero banda de áudio no Funnel e 11,4 MB de RSS.
extra:
  language: Rust
  repo_url: https://github.com/rodvieirasilva/rj-home-skill
  image: static/projects/rj-home-skill.png
  technologies: ["Rust", "Axum", "SQLite", "yt-dlp", "Tailscale Funnel", "Caddy", "AdGuard Home", "Alexa AudioPlayer", "MCP"]
  featured: false
---

O **rj-home-skill** é uma **Amazon Alexa Custom Skill** auto-hospedada e um gateway extensível de homelab escrito em **Rust**. Começando pelo Marco 1 — tocar qualquer música, show ao vivo, versão acústica ou playlist do YouTube nos dispositivos Amazon Echo — ele substitui assinaturas pagas de streaming por uma pilha 100% gratuita, sem conta na AWS e rodando localmente no [`asus`](projects-setup-asus-pt.html) atrás do servidor no celular [`motog8power`](projects-homelab-motog8power-pt.html).

## O que ele faz

- **Toca qualquer coisa do YouTube na Alexa** — faixas de estúdio, shows completos, versões raras, remixes, clássicos brasileiros e playlists do YouTube via interface `AudioPlayer`, sem anúncios e sem mensalidade.
- **Experiência por voz bilíngue (`pt-BR` e `en-US`)** — funciona com uma rotina da Alexa (`"Alexa, som"`) que aciona `Dialog.ElicitSlot` (`"Qual música?"`) para você falar direto o nome da faixa, além de comandos diretos naturais (`toca`, `bota`, `solta`, `manda`, `play`) e controles nativos do Echo (`pausar`, `continuar`, `próxima`, `anterior`, `repetir`, `aleatório`).
- **Playlists nomeadas no SQLite** — crie e organize playlists por voz, CLI, API REST ou MCP, tocando em ordem sequencial ou aleatória (como uma playlist `"Friday"` disparada por uma rotina de sexta-feira).
- **Streaming local sem gastar banda do Funnel** — o Tailscale Funnel expõe apenas o pequeno webhook JSON `POST /alexa`; o [AdGuard Home](https://adguard.com/en/adguard-home/overview.html) resolve o domínio do Funnel direto para o IP local no Wi-Fi, então 100% dos bytes de áudio trafegam pela LAN via Caddy com certificado Let's Encrypt automático.
- **Reprodução resiliente no YouTube** — busca rápida com `ytsearch1 --flat-playlist` (`~2,2–2,6s`) para ficar com folga dentro do SLA de 8 segundos da Alexa, prefetch em segundo plano com coalescência single-flight, proxy com HTTP `Range` e fallback automático `403 -> yt-dlp -o -` para faixas VEVO e de grandes gravadoras.
- **Voz, CLI, API REST e MCP** — acompanha a CLI `rj-home` (`play`, `queue`, `playlist`, `status`, `search`, `completions`, `mcp`), API REST privada `/api/v1/*` com OpenAPI 3.1 + Swagger UI + `/llms.txt` e servidor MCP em modo duplo (`/mcp` Streamable HTTP e stdio) para agentes de IA.
- **Skill como código com `ask-cli`** — `skill-package/` e `scripts/deploy-alexa-skill.sh` gerenciam o manifesto, os modelos de interação em `en-US` e `pt-BR` e simulações reais na SMAPI sem depender de cliques manuais no Alexa Developer Console.

## Por baixo

- **Workspace Rust de 3 crates** ([`e69c4ce`](https://github.com/rodvieirasilva/rj-home-skill/commit/e69c4ce5530e02b8dfc60c008449cca49b538b71), release [`v0.1.0`](https://github.com/rodvieirasilva/rj-home-skill/releases/tag/v0.1.0)): `rj-home-core` (domínio, migrações SQLite, registro extensível `SkillModule`, verificador da Alexa e adaptador `yt-dlp`), `rj-home-server` (gateway Axum) e `rj-home-cli` (CLI em `clap`). `#![forbid(unsafe_code)]`.
- **Consumo minúsculo** — binários release otimizados com LTO e strip de `5,1 MB` (`rj-home-server`) e `3,5 MB` (`rj-home`); memória medida em produção no `asus` após horas tocando no Echo: **`11,4 MB` de RSS** com `14` descritores de arquivo abertos, supervisionado por `process-compose` + `systemd --user` e acompanhado no [process-compose-webui](projects-process-compose-webui-pt.html).
- **Segurança fail-closed** — valida cadeia X.509 da Amazon (`rustls-webpki`), SAN `echo-api.amazon.com`, assinatura RSA, janela anti-replay de `±150s` e `ALEXA_SKILL_ID`; assina URLs de áudio com tokens HMAC-SHA256 de 6 horas; mantém todas as rotas privadas (`/api/*`, `/mcp`, `/metrics`, `/healthz`, `/docs`) estritamente fora de `/alexa/*`; passa argumentos como vetores para `tokio::process::Command` sem interpolação de shell.
- **Padrões de qualidade do [ai-utils](projects-ai-utils-pt.html)** — `81,4%` de cobertura de linhas entre testes unitários, E2E criptográficos determinísticos da Alexa e E2E reais no YouTube, além de `clippy -D warnings`, `jscpd` (`1,73%`), `cargo-audit` e `gitleaks`.

## Artigo Relacionado

- [Como Troquei o Streaming Pago na Alexa por um Servidor Rust de 11 MB no Meu Homelab](posts-alexa-musica-youtube-homelab-rust.html) — a história completa: pilha gratuita, o truque de split-horizon DNS, o 403 do VEVO, as manias do NLU da Alexa e como bater o SLA de 8 segundos.
