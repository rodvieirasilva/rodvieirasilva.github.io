---
language: en
title: rj-home-skill
slug: rj-home-skill
date: 2026-11-30
tags: rust, alexa, homelab, self-hosting, youtube, tailscale, mcp, sqlite
description: Self-hosted Amazon Alexa Custom Skill and local homelab audio gateway in Rust - play anything from YouTube on Echo devices with zero cloud bills, zero Funnel audio bandwidth, and an 11.4 MB RSS footprint.
extra:
  language: Rust
  repo_url: https://github.com/rodvieirasilva/rj-home-skill
  image: static/projects/rj-home-skill.png
  technologies: ["Rust", "Axum", "SQLite", "yt-dlp", "Tailscale Funnel", "Caddy", "AdGuard Home", "Alexa AudioPlayer", "MCP"]
  featured: false
---

**rj-home-skill** is a self-hosted **Amazon Alexa Custom Skill** and extensible homelab gateway written in **Rust**. Starting with Milestone 1 — playing any track, live concert, acoustic session, or playlist from YouTube on Amazon Echo devices — it replaces paid music streaming subscriptions with a 100% free, zero-AWS, local-first stack running on [`asus`](projects-setup-asus.html) behind the [`motog8power`](projects-homelab-motog8power.html) phone homelab.

## What it does

- **Play anything from YouTube on Alexa** — studio tracks, full concerts, rare covers, remixes, Brazilian classics, and YouTube playlists via Alexa's `AudioPlayer` interface, with zero ads and zero monthly subscription.
- **Bilingual voice UX (`pt-BR` and `en-US`)** — pairs with an Alexa Routine (`"Alexa, som"`) that triggers `Dialog.ElicitSlot` (`"Qual música?"`) so you just speak the song title, plus one-shot natural phrasing (`toca`, `bota`, `solta`, `play`) and native Echo controls (`pause`, `resume`, `next`, `previous`, `loop`, `shuffle`).
- **Named playlists in SQLite** — create and curate playlists by voice, CLI, REST API, or MCP, and play them sequentially or shuffled (for example, a `"Friday"` playlist wired to a Friday Alexa routine).
- **Split-horizon zero-Funnel audio streaming** — Tailscale Funnel exposes only the tiny `POST /alexa` JSON webhook; [AdGuard Home](https://adguard.com/en/adguard-home/overview.html) resolves the Funnel hostname locally on Wi-Fi so 100% of audio bytes stream over the LAN through Caddy with automatic Let's Encrypt TLS.
- **Resilient YouTube playback** — fast `ytsearch1 --flat-playlist` lookup (`~2.2–2.6s`) to stay well inside Alexa's 8-second SLA, background stream prefetch with single-flight coalescing, HTTP `Range` proxying, and an automatic `403 -> yt-dlp -o -` direct-pipe fallback for VEVO and major-label tracks.
- **Voice, CLI, REST API, and MCP** — ships with the `rj-home` CLI (`play`, `queue`, `playlist`, `status`, `search`, `completions`, `mcp`), a private `/api/v1/*` REST API with OpenAPI 3.1 + Swagger UI + `/llms.txt`, and dual-mode MCP (`/mcp` Streamable HTTP and stdio) for AI agents.
- **Skill as code via `ask-cli`** — `skill-package/` and `scripts/deploy-alexa-skill.sh` manage the manifest, `en-US` and `pt-BR` interaction models, and SMAPI live simulation without manual clicking in the Alexa Developer Console.

## Under the hood

- **3-crate Rust workspace** ([`e69c4ce`](https://github.com/rodvieirasilva/rj-home-skill/commit/e69c4ce5530e02b8dfc60c008449cca49b538b71), release [`v0.1.0`](https://github.com/rodvieirasilva/rj-home-skill/releases/tag/v0.1.0)): `rj-home-core` (domain logic, SQLite migrations, `SkillModule` plugin registry, Alexa verifier, `yt-dlp` adapter), `rj-home-server` (Axum gateway), and `rj-home-cli` (`clap` CLI). `#![forbid(unsafe_code)]`.
- **Tiny footprint** — stripped LTO release binaries are `5.1 MB` (`rj-home-server`) and `3.5 MB` (`rj-home`); live memory measured on `asus` after hours of Echo playback is **`11.4 MB` RSS** with `14` open file descriptors, supervised by `process-compose` + `systemd --user` and monitored in [process-compose-webui](projects-process-compose-webui.html).
- **Fail-closed security** — verifies Amazon's X.509 certificate chain (`rustls-webpki`), SAN `echo-api.amazon.com`, RSA signature, `±150s` replay window, and `ALEXA_SKILL_ID`; signs audio stream URLs with 6-hour HMAC-SHA256 tokens; keeps every private route (`/api/*`, `/mcp`, `/metrics`, `/healthz`, `/docs`) strictly outside `/alexa/*`; passes arguments as vectors to `tokio::process::Command` with zero shell interpolation.
- **Quality gates from [ai-utils](projects-ai-utils.html)** — `81.4%` line coverage across unit, deterministic cryptographic Alexa E2E, and live YouTube E2E tests, plus `clippy -D warnings`, `jscpd` (`1.73%`), `cargo-audit`, and `gitleaks`.

## Related Post

- [How I Replaced Paid Music Streaming on Alexa with an 11 MB Rust Server in My Homelab](posts-alexa-youtube-music-homelab-rust.html) — the full story: zero-cost architecture, the split-horizon DNS trick, VEVO 403s, Alexa NLU quirks, and beating the 8-second SLA.
