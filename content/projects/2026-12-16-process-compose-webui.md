---
language: en
title: process-compose-webui
slug: process-compose-webui
date: 2026-12-16
tags: go, svelte, homelab, self-hosting, mcp, observability
description: A web UI that aggregates multiple process-compose instances in one browser view - cluster status, logs, history and actions, backed by a small Go BFF.
extra:
  language: Go + TypeScript
  repo_url: https://github.com/rodvieirasilva/process-compose-webui
  technologies: ["Go", "Svelte 5", "TanStack Query", "WebSocket", "JSONL history", "MCP", "Playwright"]
  image: static/projects/process-compose-webui.png
  featured: false
---

**process-compose-webui** is a browser front end for [process-compose](https://github.com/F1bonacc1/process-compose) that treats several independent installations as one cluster: every host's processes, logs, history and actions in a single page, from a phone or a desktop.

## What it does

- **Multi-instance cluster** - aggregates N process-compose APIs, each with its own URL and token (or `no_auth` on a trusted LAN). Instance switcher, aggregate counters, per-instance errors inline; one dead host never hides the others.
- **Aggregated status** - `/api/cluster` returns every instance in one call, queried in parallel with a per-instance timeout.
- **Per-process drawe**r - logs over WebSocket, details, and state-transition history in tabs, with a JSON pretty-printer for structured log lines.
- **Actions** - start, restart and stop a process (or a namespace / the whole project) on the right instance, with confirmation for the destructive ones.
- **History** - process-compose has no history endpoint, so the BFF records transitions per instance to a JSONL file.
- **Dependency graph** - renders process-compose's graph payload, including its nested `depends_on` shape.
- **MCP aggregator** - exposes all instances as MCP tools over Streamable HTTP (`/mcp`) or stdio, so coding agents need one endpoint instead of one per host.
- **Ops endpoints** - `/healthz`, `/readyz`, `/version`, `/metrics`, `/openapi.yaml` (generated from the route table), `/llms.txt`.

## Under the hood

- Go BFF on `127.0.0.1:18081` by default, embedding the Svelte 5 + TanStack Query frontend; tokens never reach the browser (sent server-side as `X-PC-Token-Key`).
- Config as code: `config.yaml` + env overrides + flags, precedence flags > env > file > defaults. Tokens come from `token_env` (preferred) or a literal `token:` in the private, gitignored file.
- WebSocket bridges to each instance's state and log streams, with a polling fallback.
- Structured JSON logs with request ids; RFC 9457 Problem Details for errors.
- E2E on two mock process-compose instances, plus Playwright browser journeys that fail on unexpected console errors.

## Related Post

- [How I Replaced Three process-compose TUIs with One Browser Tab](posts-process-compose-webui.html) - why the UI exists, the blank-screen bug and the N+1 lesson.
