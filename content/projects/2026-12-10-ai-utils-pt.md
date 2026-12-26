---
title: ai-utils
slug: ai-utils-pt
date: 2026-11-29
language: pt
translates: projects-ai-utils
tags: ai, agents, checklists, mise, gitleaks, mcp
description: Coleção pessoal de checklists de engenharia agnósticos de tecnologia, instruções para agentes de IA, prompts, skills portáteis e scripts auxiliares para criar e modernizar projetos de software.
extra:
  language: Markdown / Shell
  repo_url: https://github.com/rodvieirasilva/ai-utils
  image: static/projects/ai-utils.png
  technologies: ["Markdown", "AI Agents", "MCP", "WebMCP", "mise", "Gitleaks", "Bash", "GitHub Actions"]
  featured: false
---

**ai-utils** é um repositório público e modular de instruções reutilizáveis para agentes de IA, checklists de engenharia agnósticos de tecnologia, templates de prompts, skills portáteis (`SKILL.md`) e scripts CLI auxiliares criados para padronizar o início de novos projetos e a auditoria ou modernização de bases de código existentes.

## Destaques

- **Cinco Checklists de Engenharia Agnósticos de Tecnologia (`instructions/`):**
  - **[`frontend-checklist.md`](https://github.com/rodvieirasilva/ai-utils/blob/main/instructions/frontend-checklist.md):** Separação entre regras de negócio e UI, design system, acessibilidade WCAG 2.1 AA, compatibilidade com celular e tablet, modo claro/escuro, localização (i18n), suporte a PWA, SEO (`robots.txt`, `sitemap.xml`, imagens OG, `llms.txt`, WebMCP), prevenção de N+1 e re-renderizações excessivas, testes de CPU/memória, remoção de `data-testid` no build minificado de produção e catálogo com 15 tipos de testes (cobertura mínima de 80%).
  - **[`backend-checklist.md`](https://github.com/rodvieirasilva/ai-utils/blob/main/instructions/backend-checklist.md):** Separação hexagonal entre serviços e transporte, documentação OpenAPI e Swagger UI, arquivos de requisições de API versionados para testes, endpoints pensados para o frontend evitando N+1, migrações de banco versionadas e reversíveis, métricas RED/USE (`/metrics`) e tracing OpenTelemetry, modo duplo de servidor MCP + `SKILL.md` e catálogo com 12 tipos de testes (cobertura mínima de 80%).
  - **[`cli-checklist.md`](https://github.com/rodvieirasilva/ai-utils/blob/main/instructions/cli-checklist.md):** Arquitetura com núcleo em biblioteca, flags POSIX e modernas (`-o`/`--output json` e `--json` para agentes de IA, `--dry-run`, `--no-color`), disciplina de `stdout`/`stderr`, modo servidor MCP via `stdio` + `SKILL.md`, comando `<cli> update` com aviso de versão desatualizada na inicialização e catálogo com 11 tipos de testes.
  - **[`tui-checklist.md`](https://github.com/rodvieirasilva/ai-utils/blob/main/instructions/tui-checklist.md):** Separação de estado headless (MVU), navegação 100% por teclado (atalho `?`), layouts responsivos a `SIGWINCH` (`80×24` até ultrawide), fallback `NO_COLOR`/ASCII, restauração segura do terminal em pânicos, logs estruturados em arquivo com modo `debug`, comando `<app> update` com indicador de versão desatualizada, `SKILL.md` e testes E2E em PTY com snapshots.
  - **[`desktop-app-checklist.md`](https://github.com/rodvieirasilva/ai-utils/blob/main/instructions/desktop-app-checklist.md):** Separação entre UI, serviços e adaptadores de sistema operacional, acessibilidade nativa e suporte a HiDPI/múltiplos monitores, tema claro/escuro acompanhando o sistema, cofre de senhas nativo, logs rotativos com modo `debug`, comandos `<app> update` e `<app> version` com indicador de atualização, testes de UI offscreen e empacotamento assinado.
- **Padrões Comuns em Todas as Stacks:** Arquivos pequenos e coesos, externalização de strings longas, constantes configuráveis via parâmetros/config/variáveis de ambiente, linter/formatador/verificação de duplicação de código, níveis de log estruturados com diagnósticos em modo `debug` (incluindo planos de consulta SQL/`EXPLAIN`), console/`stderr` limpo de avisos inesperados, rótulo visível de versão + commit curto + timestamp UTC com link para o GitHub, `RELEASE.md`, tarefas padronizadas no `mise` e CI com **Gitleaks**.
- **Validação Automatizada e Ícone do Projeto:** Verificado localmente e no GitHub Actions com `mise run test` (`scripts/check.sh` + `gitleaks` em todo o histórico), além de ícone PNG circular em `assets/icon.png` detectado automaticamente por ferramentas como o Orca ADE.

## Artigo Relacionado

- [Construindo o ai-utils: Checklists de Engenharia Agnósticos de Tecnologia para Agentes de IA](posts-ai-utils-checklists-de-engenharia.html)
- [Deixei a IA Ler Anos das Minhas Conversas para Aprender Meu Jeito - e Tive que Apagar Quase Tudo](posts-blog-writer-mymessages-ai-utils-pt.html)
- [Como Troquei o Streaming Pago na Alexa por um Servidor Rust de 11 MB no Meu Homelab](posts-alexa-musica-youtube-homelab-rust.html) — construído de ponta a ponta com os checklists de backend e CLI ([rj-home-skill](projects-rj-home-skill-pt.html)).
- [Como Coloquei o ai-memory no Meu Homelab de Celular — e Mandei os Dois PRs para a v3.8.0](posts-ai-memory-android-temperatura-prs.html) — configurando MCP remoto, hooks e skills do `ai-memory` no OpenCode, Antigravity e PicoClaw.
