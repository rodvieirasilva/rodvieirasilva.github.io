---
title: mymessages
slug: mymessages-pt
date: 2026-12-06
language: pt
translates: projects-mymessages
tags: rust, sqlite, mcp, local-first
description: Cofre local-first de mensagens pessoais, arquivador Maildir RFC 5322 e motor de busca híbrida SQLite FTS5 + vetores com servidor MCP nativo.
extra:
  language: Rust
  repo_url: https://github.com/rodvieirasilva/mymessages
  image: static/projects/mymessages.png
  technologies: ["Rust", "Axum", "SQLite FTS5", "Vector Search", "Maildir RFC 5322", "React", "TypeScript", "TanStack Query", "MCP", "Prometheus"]
  featured: true
---

**mymessages** é um cofre pessoal de mensagens *local-first*, agnóstico a plataforma, arquivador e motor de busca escrito em **Rust**.

## Destaques

- **Maildir / RFC 5322 como Fonte Única da Verdade:** Arquiva mensagens em arquivos `.eml` padrão com anexos MIME completos (ou referências externas sem duplicação), legíveis por décadas. Se o banco SQLite for perdido, `mymessages reindex` reconstrói todo o índice a partir do Maildir.
- **Ingestão Multi-Fonte:** Suporta ingestão ao vivo do WhatsApp (WAHA, Evolution API) e backups Android do [UBack](projects-uback-pt.html) (incluindo `.crypt15`) com deduplicação criptográfica SHA-256 e migrações incrementais no SQLite.
- **Busca Híbrida e RAG Configuráveis:** Combina SQLite FTS5 (BM25) com busca semântica vetorial via Reciprocal Rank Fusion (RRF), sintaxe Lucene (`from:`, `account:`, `after:`, `before:`, `type:`), Elasticsearch JSON Query DSL, limites top-K por requisição e suporte multilíngue configurável para *stop words*, sinônimos e fonética.
- **Web UI, Auto-Atualização e Servidor MCP Nativo:** Interface em React + TanStack Router/Query com filtros facetados e grupos hierárquicos de contas, comando `mymessages update` (troca atômica verificada por SHA-256) e servidor `mymessages mcp` nativo via `stdio` para assistentes de IA.

## Desafios de Engenharia e Aprendizados

- **Escalando SQLite para 1,2M+ Mensagens em Armazenamento de Rede:** Em um cofre real com 1,2 milhão de mensagens, consultas iniciais sofriam com *full table scans*, loops N+1 ao carregar anexos e `ORDER BY rank` antes do `LIMIT` no FTS5 — levando buscas globais a **11–18s** e buscas híbridas vetoriais a mais de **45s**. Com tabelas materializadas mantidas por triggers, índices de cobertura, carregamento em lote via `json_each`, facetas em consulta única, busca vetorial em duas etapas sem alocações extras (`vector_scan_limit`), `spawn_blocking` fora do executor assíncrono e pré-aquecimento do cache do Dashboard na inicialização, a busca por palavra-chave caiu para **~1s**, a busca híbrida para **~214ms** e o Dashboard aquecido para **~1–2ms**.
- **Profiling e Observabilidade sem Vazamento em Produção:** Adicionamos cabeçalhos `Server-Timing`, histogramas Prometheus (`/metrics`) e um endpoint `GET /v1/debug/sql-plans` (`EXPLAIN QUERY PLAN` + amostras de requisições lentas) estritamente isolado em builds de debug via *feature flags* do Cargo, validado com suítes automatizadas de **Hurl**, **Grafana k6** e Chromium *headless*.
- **Frontend Resiliente e Acessível:** Consolidamos a inicialização em um único endpoint BFF (`/v1/bootstrap`), mantivemos o carregamento do Dashboard ativo em segundo plano ao navegar para outras páginas, adicionamos timeout com `AbortController` e tela de reconexão quando o servidor está fora do ar, e zeramos alertas de acessibilidade (WCAG 2.1 com **axe-core**, SVGs decorativos com `aria-hidden` pareados a legendas HTML semânticas e links `<a href>` nativos em SVG no gráfico 2D de embeddings).
- **Auto-Atualização sem Dependências Extras e Validações de CI:** Implementamos `mymessages update` em Rust puro (`ureq`, `flate2`, `sha2`) com comparação SemVer, validação SHA-256 contra `checksums-*.txt`, troca atômica no Windows (`.exe.old`) e detecção automática de Docker. Cada commit e release passa por cobertura `>= 80%` em Rust e Web, `clippy`, `biome`, `jscpd`, `actionlint` e `gitleaks`.

## Saiba mais

- [Ingestão Quase Instantânea: WhatsApp e Telegram no Mesmo Cofre SQLite](posts-mymessages-ingestao-quase-instantanea.html) - como funcionam o webhook, a consulta periódica limitada, a ingestão idempotente e os metadados de captura.
- [Deixei a IA Ler Anos das Minhas Conversas para Aprender Meu Jeito - e Tive que Apagar Quase Tudo](posts-blog-writer-mymessages-ai-utils-pt.html) - usar o MCP somente-leitura para aprender meu estilo de escrita sem publicar nada privado.
- [Meu Bot Resumiu 12 Mil Mensagens de um Grupo em 30 Segundos — e Mudou Como Eu Vejo Conversas Privadas](posts-conversas-privadas-sao-uma-rede-social.html) - por que aplicativos de mensagem também são rede social, o que muda quando se conecta uma IA ao arquivo e por que a maior parte do `mymessages` pertence a outras pessoas.
