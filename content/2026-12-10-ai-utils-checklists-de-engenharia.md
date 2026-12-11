---
language: pt
stream: posts
title: "Construindo o ai-utils: Checklists de Engenharia Agnósticos de Tecnologia para Agentes de IA"
slug: ai-utils-checklists-de-engenharia
date: 2026-12-10
extra:
  image: static/posts/covers/posts-ai-utils-checklists-de-engenharia.png
translates: posts-ai-utils-engineering-checklists
tags: ai, agents, checklists, mise, gitleaks, mcp
description: Como iniciei o ai-utils para reunir checklists de engenharia repetíveis e independentes de stack para Frontend, Backend, CLI, TUI e Desktop — prontos para desenvolvedores e agentes de IA.
---

Toda vez que começo um projeto novo — ou modernizo um repositório antigo — os mesmos fundamentos voltam à mesa: acessibilidade, tema claro/escuro, remoção de `data-testid` no build de produção, níveis de log estruturados, automação com `mise`, Gitleaks no CI, selo de versão com link para o GitHub e preparo para que agentes de IA consigam operar o projeto sem atrito.

Em vez de repetir esses lembretes de memória em cada prompt, criei o **[ai-utils](projects-ai-utils-pt.html)** ([rodvieirasilva/ai-utils](https://github.com/rodvieirasilva/ai-utils)) — um repositório público e modular para instruções reutilizáveis de agentes de IA, templates de prompts, skills portáteis (`SKILL.md`) e scripts auxiliares.

Abaixo está o resumo do que construímos nesta primeira entrega e os princípios por trás de cada guia.

## 1. Cinco Checklists de Engenharia Independentes de Stack

Em vez de amarrar regras a um framework específico, criamos cinco guias agnósticos de tecnologia em `instructions/`, pensados tanto para iniciar projetos do zero quanto para auditar ou modernizar bases existentes:

- **Frontend (`frontend-checklist.md`):** Separação entre regras de negócio e UI, design system e componentes reutilizáveis, acessibilidade WCAG 2.1 AA, compatibilidade com celular e tablet, modo claro/escuro, localização (i18n/l10n), suporte a PWA, SEO (`robots.txt`, `sitemap.xml`, imagens OG, `llms.txt`, WebMCP), prevenção de cascatas N+1 e re-renderizações excessivas, perfilamento de CPU/memória, remoção de `data-testid` no build minificado e um catálogo com 15 tipos de testes.
- **Backend (`backend-checklist.md`):** Separação entre serviços de domínio e transporte/persistência, especificação OpenAPI com Swagger UI, arquivos versionados de requisições de API (`.http` / Hurl / Bruno), endpoints agregados ou em lote para evitar N+1 no frontend, migrações de banco versionadas e reversíveis, métricas RED/USE (`/metrics`) e OpenTelemetry, suporte a headers de proxy reverso (deixando SSL/TLS para o proxy à frente) e um catálogo com 12 tipos de testes.
- **CLI (`cli-checklist.md`):** Núcleo em biblioteca reutilizável, flags POSIX e modernas com `-o`/`--output json` (e `--json`) em todos os comandos para facilitar o consumo por agentes de IA, disciplina estrita de `stdout`/`stderr`, escrita atômica de arquivos, comando `<cli> update` com aviso discreto de versão desatualizada na inicialização e catálogo com 11 tipos de testes.
- **TUI (`tui-checklist.md`):** Arquitetura de estado headless (MVU), navegação 100% por teclado com tela de ajuda (`?`), redimensionamento responsivo a `SIGWINCH` (`80×24` até ultrawide), fallbacks `NO_COLOR`/ASCII, restauração segura do terminal em pânicos, logs estruturados em arquivo, comando `<app> update` com indicador visual de atualização e testes E2E em PTY com snapshots.
- **Desktop App (`desktop-app-checklist.md`):** Separação entre UI, serviços e adaptadores de sistema operacional, acessibilidade nativa e suporte a HiDPI/múltiplos monitores, tema claro/escuro sincronizado com o sistema, cofre de credenciais nativo, logs rotativos, comandos `<app> update` e `<app> version` com indicador de versão desatualizada, testes de UI offscreen e empacotamento assinado.

## 2. Princípios Compartilhados em Todas as Stacks

Nos cinco guias, alguns hábitos essenciais se repetem:

- **Arquivos pequenos e conteúdo externalizado:** Dividir arquivos grandes cedo, mover strings longas (templates, SQL, prompts, fixtures) para arquivos externos e transformar constantes configuráveis em parâmetros, arquivos de configuração ou variáveis de ambiente com valores padrão sensatos.
- **Qualidade garantida no CI:** Linter, formatador automático, detecção de duplicação de código, **cobertura mínima de 80%** e zero avisos ou erros inesperados no console do navegador ou no `stderr`.
- **Diagnóstico facilitado em modo `debug`:** Logs estruturados com níveis configuráveis (`silent` até `debug`), expondo informações úteis quando necessário — como planos de execução SQL (`EXPLAIN`), rastros de IPC e tempos de operação — sem poluir a produção.
- **Rastreabilidade de ponta a ponta:** Cada entrega exibe versão semântica, hash curto do commit e timestamp UTC com link direto para a release ou commit no GitHub, apoiada por um `RELEASE.md`, tarefas padronizadas no `mise` e CI com **Gitleaks** (a mesma disciplina de segurança aplicada no [setup-asus](projects-setup-asus-pt.html) e na [personalização do Omarchy 4.6](posts-omarchy-4-6-personalizando-cada-tela.html)).

## 3. Interface Dupla para Agentes: Servidor MCP ou `SKILL.md`

Uma decisão importante nos checklists de Backend, CLI e TUI foi atender **os dois** modelos usados por agentes de IA atualmente:

- **Servidor MCP embutido:** Quando o backend ou a CLI também pode operar como servidor MCP (Streamable HTTP no backend, `stdio` na CLI) reaproveitando a mesma camada de serviço, agentes com suporte a MCP consomem a ferramenta diretamente com schemas tipados — sem precisar de uma skill separada.
- **Configuração de skill (`SKILL.md`):** Para clientes que preferem trabalhar via skills, publicar um `SKILL.md` objetivo documenta endpoints, flags `--output json`, `--dry-run`, autenticação e tratamento de erros.

## 4. Um Detalhe Prático: Ícone Detectado Automaticamente

Enquanto configurava o repositório no Orca ADE, também adicionamos um ícone PNG circular de `512×512` em `assets/icon.png` para que a barra lateral identifique o projeto visualmente sem depender do avatar padrão da conta do GitHub.

Você pode conferir o resumo completo na [página do projeto ai-utils](projects-ai-utils-pt.html) ou explorar os checklists diretamente no [GitHub](https://github.com/rodvieirasilva/ai-utils).
