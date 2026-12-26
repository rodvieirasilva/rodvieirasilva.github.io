---
language: en
title: mymessages
slug: mymessages
date: 2026-12-06
tags: rust, sqlite, mcp, local-first
description: Local-first personal messaging vault, Maildir RFC 5322 archiver, and hybrid SQLite FTS5 + vector search engine with native MCP support.
extra:
  language: Rust
  repo_url: https://github.com/rodvieirasilva/mymessages
  image: static/projects/mymessages.png
  technologies: ["Rust", "Axum", "SQLite FTS5", "Vector Search", "Maildir RFC 5322", "React", "TypeScript", "TanStack Query", "MCP", "Prometheus"]
  featured: true
---

**mymessages** is a local-first, source-agnostic personal messaging vault, archiver, and search engine written in **Rust**.

## Highlights

- **Maildir / RFC 5322 Single Source of Truth:** Archives messages into standard `.eml` files with multipart MIME attachments (or zero-duplication external attachment references) readable decades from now. If SQLite is ever lost, `mymessages reindex` rebuilds the entire index from Maildir.
- **Multi-Source Ingestion:** Supports live WhatsApp ingestion (WAHA, Evolution API) and [UBack](projects-uback.html) Android media & `.crypt15` backup folders with cryptographic SHA-256 deduplication and incremental SQLite migrations.
- **Configurable Hybrid Search & RAG:** Combines SQLite FTS5 BM25 keyword search with semantic vector search via Reciprocal Rank Fusion (RRF), Lucene-style syntax (`from:`, `account:`, `after:`, `before:`, `type:`), Elasticsearch JSON Query DSL, per-request top-K tuning, and configurable multilingual stop words, synonyms, and phonetic normalization.
- **Web UI, Self-Updater & Native MCP Server:** Responsive React + TanStack Router/Query faceted UI with hierarchical account groups, built-in `mymessages update` (SHA-256 verified atomic binary swap), and a native `mymessages mcp` server over `stdio` for AI assistants.

## Engineering Challenges & Lessons Learned

- **Scaling SQLite to 1.2M+ Messages over Network Storage:** On a real 1.2M-message vault, early queries suffered from full table scans, N+1 attachment hydration loops, and FTS5 `ORDER BY rank` before `LIMIT` — pushing global searches to **11–18s** and hybrid vector queries past **45s**. Introducing trigger-maintained materialized stats tables, covering indexes, batched `json_each` attachment hydration, single-pass facet computation, a two-pass zero-allocation vector scan with configurable `vector_scan_limit`, `spawn_blocking` off the async executor, and startup Dashboard cache pre-warming cut keyword search to **~1s**, hybrid search to **~214ms**, and warm Dashboard stats to **~1–2ms**.
- **Profiling Without Production Leakage:** Built `Server-Timing` response headers, Prometheus latency histograms (`/metrics`), and a build-gated `GET /v1/debug/sql-plans` endpoint (`EXPLAIN QUERY PLAN` + slow-request ring buffer) strictly excluded from release binaries via Cargo feature flags, validated with **Hurl**, **Grafana k6**, and headless Chromium profilers.
- **Resilient & Accessible Frontend:** Consolidated boot requests into a single `/v1/bootstrap` BFF payload, kept Dashboard loads non-cancelling when navigating away, added `AbortController` timeouts with a retry screen when the backend is unreachable, and eliminated all accessibility warnings (WCAG 2.1 via **axe-core**, decorative `aria-hidden` donut SVGs paired with semantic HTML legends, and native SVG `<a>` links in the 2D embeddings scatter plot).
- **Zero-Dependency Self-Update & CI Quality Gates:** Implemented `mymessages update` in pure Rust (`ureq`, `flate2`, `sha2`) with SemVer comparison, SHA-256 verification against release `checksums-*.txt`, Windows `.exe.old` atomic swap, and Docker detection. Every commit and release is gated by `>= 80%` Rust & Web line coverage, `clippy`, `biome`, `jscpd`, `actionlint`, and `gitleaks`.

## Read more

- [Near-Instant Ingestion: WhatsApp and Telegram into One Local Vault](posts-mymessages-instant-ingestion.html) - how webhook plus bounded polling, idempotent ingestion and capture metadata work.
- [I Let My AI Read Years of My Chats to Learn My Voice - Then Had to Delete Almost All of It](posts-blog-writer-mymessages-ai-utils.html) - using the read-only MCP to learn my writing style without publishing anything private.
- [My Bot Summarized 12,000 Group Messages in 30 Seconds — and Changed How I See Private Chats](posts-private-chats-are-a-social-network.html) - why messaging apps are a social network, what AI changes when plugged into an archive, and why most rows in `mymessages` belong to other people.
