---
title: mymessages
slug: mymessages
date: 2026-12-01
tags: rust, sqlite, mcp, local-first
description: Local-first personal messaging vault, Maildir RFC 5322 archiver, and hybrid SQLite FTS5 + vector search engine with native MCP support.
extra:
  language: Rust
  repo_url: https://github.com/rodvieirasilva/mymessages
  featured: true
---

**mymessages** is a local-first, source-agnostic personal messaging vault, archiver, and search engine written in **Rust**.

## Highlights

- **Maildir / RFC 5322 Single Source of Truth:** Archives messages into standard `.eml` files with multipart MIME attachments (or zero-duplication external attachment references) readable decades from now.
- **Multi-Source Ingestion:** Supports live WhatsApp ingestion (WAHA, Evolution API) and [UBack](projects-uback.html) Android media & `.crypt15` backup folders with cryptographic SHA-256 deduplication.
- **Fast Hybrid Search:** SQLite FTS5 BM25 ranking + vector search, Lucene-style query syntax (`from:`, `account:`, `after:`, `before:`, `type:`), and Elasticsearch JSON Query DSL over HTTP.
- **Web UI & Native MCP Server:** Responsive Vite + TypeScript faceted search UI plus a built-in `mymessages mcp` server over `stdio` for AI assistants.
