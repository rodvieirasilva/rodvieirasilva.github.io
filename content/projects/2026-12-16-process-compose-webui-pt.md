---
language: pt
title: process-compose-webui
slug: process-compose-webui-pt
date: 2026-12-16
translates: projects-process-compose-webui
tags: go, svelte, homelab, self-hosting, mcp, observability
description: Uma web UI que agrega várias instâncias do process-compose em uma única tela - status do cluster, logs, histórico e ações, com um BFF pequeno em Go.
extra:
  language: Go + TypeScript
  repo_url: https://github.com/rodvieirasilva/process-compose-webui
  technologies: ["Go", "Svelte 5", "TanStack Query", "WebSocket", "Histórico JSONL", "MCP", "Playwright"]
  image: static/projects/process-compose-webui.png
  featured: false
---

O **process-compose-webui** é uma interface web para o [process-compose](https://github.com/F1bonacc1/process-compose) que trata várias instalações independentes como um único cluster: processos, logs, histórico e ações de cada host em uma só página, do celular ou do desktop.

## O que ele faz

- **Cluster multi-instância** - agrega N APIs do process-compose, cada uma com sua URL e token (ou `no_auth` em LAN confiável). Seletor de instância, contadores agregados, erro por instância inline; um host morto nunca esconde os outros.
- **Status agregado** - `/api/cluster` devolve todas as instâncias em uma chamada, consultadas em paralelo com timeout por instância.
- **Drawer por processo** - logs via WebSocket, detalhes e histórico de transições em abas, com visualizador JSON para linhas estruturadas.
- **Ações** - start, restart e stop de um processo (ou namespace / projeto inteiro) na instância certa, com confirmação nas destrutivas.
- **Histórico** - o process-compose não tem endpoint de histórico, então o BFF grava as transições por instância em um arquivo JSONL.
- **Grafo de dependências** - renderiza o payload do process-compose, inclusive o formato aninhado de `depends_on`.
- **Agregador MCP** - expõe todas as instâncias como ferramentas MCP via Streamable HTTP (`/mcp`) ou stdio, para agentes de código usarem um endpoint em vez de um por host.
- **Endpoints de operação** - `/healthz`, `/readyz`, `/version`, `/metrics`, `/openapi.yaml` (gerado da tabela de rotas), `/llms.txt`.

## Por baixo

- BFF em Go em `127.0.0.1:18081` por padrão, embutindo o frontend Svelte 5 + TanStack Query; tokens nunca chegam ao navegador (enviados no servidor como `X-PC-Token-Key`).
- Configuração como código: `config.yaml` + overrides por env + flags, precedência flags > env > arquivo > defaults. Tokens vêm de `token_env` (preferido) ou de um `token:` literal no arquivo privado e ignorado pelo git.
- Pontes WebSocket para estado e logs de cada instância, com fallback por polling.
- Logs JSON estruturados com request id; erros no formato RFC 9457 Problem Details.
- E2E com duas instâncias mock do process-compose, mais jornadas Playwright que falham em erros inesperados de console.

## Artigo Relacionado

- [Como Troquei Três TUIs do process-compose por Uma Aba do Navegador](posts-process-compose-webui-pt.html) - por que a UI existe, o bug da tela em branco e a lição do N+1.
