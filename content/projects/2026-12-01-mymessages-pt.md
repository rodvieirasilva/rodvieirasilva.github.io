---
title: mymessages
slug: mymessages-pt
date: 2026-12-01
language: pt
translates: projects-mymessages
tags: rust, sqlite, mcp, local-first
description: Cofre local-first de mensagens pessoais, arquivador Maildir RFC 5322 e motor de busca híbrida SQLite FTS5 + vetores com servidor MCP nativo.
extra:
  language: Rust
  repo_url: https://github.com/rodvieirasilva/mymessages
  featured: true
---

**mymessages** é um cofre pessoal de mensagens *local-first*, agnóstico a plataforma, arquivador e motor de busca escrito em **Rust**.

## Destaques

- **Maildir / RFC 5322 como Fonte Única da Verdade:** Arquiva mensagens em arquivos `.eml` padrão com anexos MIME completos, legíveis por décadas.
- **Ingestão Multi-Fonte:** Suporta ingestão ao vivo do WhatsApp (WAHA, Evolution API) e backups Android do [UBack](projects-uback-pt.html) com deduplicação criptográfica SHA-256.
- **Busca Híbrida Rápida:** SQLite FTS5 com ranking BM25 + busca vetorial, sintaxe Lucene (`from:`, `account:`, `after:`, `before:`, `type:`) e Elasticsearch JSON Query DSL via HTTP.
- **Web UI e Servidor MCP Nativo:** Interface web em Vite + TypeScript com filtros facetados e servidor `mymessages mcp` nativo via `stdio` para assistentes de IA.
