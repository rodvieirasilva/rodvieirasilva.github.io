---
language: en
title: RJ Super Launcher
slug: rj-launcher
date: 2026-11-21
tags: android-tv, java, mcp, rest-api, mibox4, homelab, ai, themes
description: Zero-bloat Android TV launcher in pure Java for a 2 GB Xiaomi Mi Box 4 with an embedded NanoHTTPD REST API, auto-generated OpenAPI 3.1, Streamable HTTP MCP server, hot-reload Design System, HTTP asset manager, OpenObserve telemetry, and GitHub Releases auto-updater.
extra:
  language: Java
  repo_url: https://github.com/rodvieirasilva/rj-launcher
  image: static/projects/rj-launcher.png
  technologies: ["Java 8", "Android TV", "NanoHTTPD", "OpenAPI 3.1", "MCP", "OpenTelemetry", "JUnit 4", "JaCoCo", "GitHub Actions"]
  featured: false
---

**RJ Super Launcher** (`app.mibox.launcher`) is an AI-first, zero-bloat **Android TV launcher** written in pure **Java 8** and Android Views for the **Xiaomi Mi Box 4** (non-rooted Android TV `9`, `2 GB` RAM). Forked from [`YASSEROVIC/mibox-launcher`](https://github.com/YASSEROVIC/mibox-launcher), it keeps an instant cold start and a **`1.5 MB`** R8-shrunk APK while embedding a full LAN control plane (`:8788`) so AI coding agents, scripts, and the living-room remote can customize themes, upload wallpapers or animated splashes, manage favorites, check telemetry, and install verified GitHub Release updates without ever touching USB or ADB.

## What it does

- **AI-friendly LAN REST API & Streamable HTTP MCP server (`:8788`)** — backed by a single ~55 KB runtime dependency (`NanoHTTPD`) with a bounded 4-worker pool, auto-generated `GET /openapi.json` (OpenAPI 3.1 built straight from the route catalog), `GET /llms.txt`, RFC 9457 Problem Details errors, and **28 MCP tools + 8 MCP resources** on `POST /mcp` (paired with a portable `rj-super-launcher` skill in [ai-utils](projects-ai-utils.html)).
- **Self-describing Design System & live hot-reload themes** — ships 8 curated TV themes (`navy`, `midnight`, `aurora`, `tokyo-night`, `catppuccin`, `emerald`, `crimson`, `oled`) plus custom JSON themes in the device `themes/` folder. Agents query `GET /api/v1/themes/schema` to inspect every color, layout, backdrop, branding, and splash token with valid bounds and examples, then `PATCH /api/v1/themes/current` to hot-reload the TV immediately with zero forced `R ♥ J` branding on custom themes.
- **Over-HTTP file manager & custom splash media/plugins** — `GET`/`PUT`/`DELETE /api/v1/themes/assets/{path}` browses subfolders and uploads or downloads `PNG`/`JPG`/`WebP` wallpapers, animated `GIF`/`WebP` splashes, JSON themes, and opt-in SHA-256-pinned `.dex`/`.jar` `SplashPlugin` modules (`DexClassLoader`) over Wi-Fi.
- **Live-reloaded runtime configuration (`GET /api/v1/ui/config/schema`)** — exposes 22 operational parameters (HTTP timeouts/pool/body caps, APK downloader limits/redirects, updater timeouts, OTLP intervals/backoff, media decode caps, titles, and splash settings) with bounds and defaults, editable live via `PUT /api/v1/ui/config`.
- **D-pad Super Settings modal & remote quick actions** — 4-tab TV overlay (**Themes**, **Network & API**, **Favorites**, **System & Updates**) plus long-press OK on any app tile to pin, unpin, hide, force-stop, or open Android App Info.
- **Built-in OpenObserve OTLP, Prometheus & StatLite telemetry** — pushes `hostmetrics`-compatible OTLP/JSON every 60 seconds (`system.cpu.*`, `system.memory.*`, `system.filesystem.*`, `system.network.io`, `system.uptime`) and serves `/metrics` and `/statlite/metrics`.
- **GitHub Releases self-updater & managed app updates** — checks `rodvieirasilva/rj-launcher` and configured tracked apps (such as [RJ Files](projects-rj-files.html) or SmartTube) over HTTPS, validates `.sha256` checksums, and upgrades in place via `PackageInstaller` while preserving the default HOME binding.

## Under the hood

- **Modular pure-Java architecture** ([`0dae6bb`](https://github.com/rodvieirasilva/rj-launcher/commit/0dae6bb9e64036b28fb9c8aa6b5cdff9d6f2e846) [`v2.0.0`](https://github.com/rodvieirasilva/rj-launcher/releases/tag/v2.0.0), [`0e8b896`](https://github.com/rodvieirasilva/rj-launcher/commit/0e8b89601e05c83976371acf21a7ead79aa00c5f) [`v2.1.0`](https://github.com/rodvieirasilva/rj-launcher/releases/tag/v2.1.0), [`03a08e2`](https://github.com/rodvieirasilva/rj-launcher/commit/03a08e22be5be81003bdf88a8bf527a4b64b48ed)): split into **86 focused Java files, every file ≤ 300 lines**, separating pure-JVM protocol/domain/theme/updater layers from Android UI adapters.
- **Hardened security & quality gates** — SSRF/DNS-resolution validation on download URLs, Origin/DNS-rebinding guards on `/mcp`, optional constant-time Bearer auth, atomic app-private config storage excluded from backup, automatic secret redaction in logs, JUnit 4 + embedded-server E2E tests enforcing **≥ 80% JaCoCo line and method coverage**, Android Lint (`warningsAsErrors`), 6 BATS script tests, and Gitleaks in GitHub Actions ([`3caac9f`](https://github.com/rodvieirasilva/rj-launcher/commit/3caac9f1b4554077bedec326d84b2ee95f5fec8a)) following the checklists in [ai-utils](projects-ai-utils.html).

## Related Post

- [I Built an API and MCP Server Into My TV Launcher So AI Agents Could Configure the Living Room](posts-rj-launcher-ai-first-android-tv-api-mcp.html) — the full story: replacing a hand-rolled HTTP server with `NanoHTTPD`, designing self-describing schemas for AI agents, building a zero-USB HTTP file manager for wallpapers and GIF splashes, and refactoring 1,350-line files down to ≤ 300 lines.
- Sibling projects: [setup-mibox4](projects-setup-mibox4.html) ([Mi Box 4 debloat & tuning post](posts-mibox4-debloat-tuning-rj-launcher.html)) and [RJ Files](projects-rj-files.html) ([Android TV folder picker post](posts-rj-files-android-tv-folder-picker.html)).
