---
language: pt
title: RJ Super Launcher
slug: rj-launcher-pt
date: 2026-11-21
translates: projects-rj-launcher
tags: android-tv, java, mcp, rest-api, mibox4, homelab, ai, themes
description: Launcher Android TV enxuto em Java puro para um Xiaomi Mi Box 4 de 2 GB com API REST embarcada em NanoHTTPD, OpenAPI 3.1 automático, servidor MCP Streamable HTTP, Design System com hot-reload, gerenciador de arquivos HTTP, telemetria OpenObserve e auto-updater via GitHub Releases.
extra:
  language: Java
  repo_url: https://github.com/rodvieirasilva/rj-launcher
  image: static/projects/rj-launcher.png
  technologies: ["Java 8", "Android TV", "NanoHTTPD", "OpenAPI 3.1", "MCP", "OpenTelemetry", "JUnit 4", "JaCoCo", "GitHub Actions"]
  featured: false
---

O **RJ Super Launcher** (`app.mibox.launcher`) é um **launcher Android TV** minimalista e pensado desde o início para agentes de IA, escrito em **Java 8** puro e Android Views para o **Xiaomi Mi Box 4** (Android TV `9` sem root, `2 GB` de RAM). A partir de um fork do [`YASSEROVIC/mibox-launcher`](https://github.com/YASSEROVIC/mibox-launcher), ele mantém inicialização instantânea e um APK release de **`1.5 MB`** com R8, embarcando um plano de controle completo na rede local (`:8788`) para que agentes de IA, scripts ou o controle da sala troquem temas, enviem papéis de parede e splashes animados, organizem favoritos, consultem telemetria e instalem atualizações verificadas do GitHub Releases sem nunca encostar em cabo USB ou ADB.

## O que ele faz

- **API REST na LAN e servidor MCP Streamable HTTP (`:8788`)** — rodando sobre uma única dependência leve de ~55 KB (`NanoHTTPD`) com pool limitado de 4 workers, `GET /openapi.json` gerado automaticamente a partir das rotas registradas (OpenAPI 3.1), `GET /llms.txt`, erros no padrão RFC 9457 Problem Details e **28 ferramentas MCP + 8 recursos MCP** em `POST /mcp` (acompanhado pela skill portátil `rj-super-launcher` no [ai-utils](projects-ai-utils-pt.html)).
- **Design System autodescritivo e hot-reload ao vivo** — traz 8 temas prontos para TV (`navy`, `midnight`, `aurora`, `tokyo-night`, `catppuccin`, `emerald`, `crimson`, `oled`) além de temas JSON na pasta `themes/` do dispositivo. Agentes consultam `GET /api/v1/themes/schema` para descobrir cada token de cor, layout, fundo, título e splash com limites e exemplos prontos, e aplicam ajustes na hora com `PATCH /api/v1/themes/current` — sem forçar a marca `R ♥ J` em outros temas.
- **Gerenciador de arquivos via HTTP e mídia/plugins de splash** — `GET`/`PUT`/`DELETE /api/v1/themes/assets/{path}` lista pastas e envia ou baixa papéis de parede `PNG`/`JPG`/`WebP`, splashes animados `GIF`/`WebP`, temas JSON e módulos opcionais `.dex`/`.jar` de `SplashPlugin` (`DexClassLoader` com validação SHA-256) direto pelo Wi-Fi.
- **Configuração em tempo real (`GET /api/v1/ui/config/schema`)** — expõe 22 parâmetros operacionais (timeouts e pool HTTP, limites de download de APK, timeouts do atualizador, intervalos e backoff OTLP, resolução máxima de mídia, títulos e splash) com faixas válidas e padrões, editáveis sem reiniciar via `PUT /api/v1/ui/config`.
- **Painel Super Settings no controle e ações rápidas** — modal em 4 abas navegável pelo D-pad (**Themes**, **Network & API**, **Favorites**, **System & Updates**) e pressão longa em OK sobre qualquer app para fixar, desafixar, ocultar, forçar parada ou abrir os detalhes no sistema.
- **Telemetria OpenObserve OTLP, Prometheus e StatLite** — envia métricas OTLP/JSON compatíveis com `hostmetrics` a cada 60 segundos (`system.cpu.*`, `system.memory.*`, `system.filesystem.*`, `system.network.io`, `system.uptime`) e expõe `/metrics` e `/statlite/metrics`.
- **Auto-atualizador via GitHub Releases para o launcher e apps acompanhados** — consulta `rodvieirasilva/rj-launcher` e apps configurados (como [RJ Files](projects-rj-files-pt.html) ou SmartTube) por HTTPS, valida `.sha256` e atualiza no lugar via `PackageInstaller` mantendo o launcher padrão preservado.

## Por baixo

- **Arquitetura modular em Java puro** ([`0dae6bb`](https://github.com/rodvieirasilva/rj-launcher/commit/0dae6bb9e64036b28fb9c8aa6b5cdff9d6f2e846) [`v2.0.0`](https://github.com/rodvieirasilva/rj-launcher/releases/tag/v2.0.0), [`0e8b896`](https://github.com/rodvieirasilva/rj-launcher/commit/0e8b89601e05c83976371acf21a7ead79aa00c5f) [`v2.1.0`](https://github.com/rodvieirasilva/rj-launcher/releases/tag/v2.1.0), [`03a08e2`](https://github.com/rodvieirasilva/rj-launcher/commit/03a08e22be5be81003bdf88a8bf527a4b64b48ed)): dividido em **86 arquivos Java coesos, todos com ≤ 300 linhas**, isolando as camadas puras de protocolo, domínio, temas e atualização dos adaptadores Android.
- **Segurança e esteira de qualidade rigorosa** — validação contra SSRF e resolução DNS em downloads de APK, proteção de `Origin`/DNS-rebinding no `/mcp`, autenticação Bearer opcional em tempo constante, persistência atômica fora de backup, redação automática de segredos nos logs, testes JUnit 4 + E2E com servidor embarcado exigindo **≥ 80% de cobertura de linhas e métodos no JaCoCo**, Android Lint (`warningsAsErrors`), 6 testes BATS de scripts e Gitleaks no GitHub Actions ([`3caac9f`](https://github.com/rodvieirasilva/rj-launcher/commit/3caac9f1b4554077bedec326d84b2ee95f5fec8a)) seguindo os checklists do [ai-utils](projects-ai-utils-pt.html).

## Artigo Relacionado

- [Coloquei uma API e um Servidor MCP no Launcher da Minha TV para Agentes de IA Configurarem a Sala](posts-rj-launcher-android-tv-ia-api-mcp.html) — a história completa: como troquei um servidor HTTP feito na mão pelo `NanoHTTPD`, desenhei schemas autodescritivos para agentes de IA, criei um gerenciador de arquivos HTTP sem USB para papéis de parede e GIFs de splash e quebrei arquivos de 1.350 linhas até todos caberem em ≤ 300 linhas.
- Projetos irmãos: [setup-mibox4](projects-setup-mibox4-pt.html) ([artigo de debloat e tuning do Mi Box 4](posts-mibox4-debloat-tuning-launcher-rj.html)) e [RJ Files](projects-rj-files-pt.html) ([artigo do seletor de pastas no Android TV](posts-rj-files-seletor-pastas-android-tv.html)).
