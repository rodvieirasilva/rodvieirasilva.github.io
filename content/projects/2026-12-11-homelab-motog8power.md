---
language: en
title: "HomeLab: Moto G8 Power Home Server"
slug: homelab-motog8power
date: 2026-12-11
tags: homelab, android, termux, magisk, dns, adguard-home, caddy, rust, mcp
description: A rooted Moto G8 Power running as the always-on homelab server - AdGuard Home DNS and DHCP, Caddy reverse proxy, SSH, and WhatsApp/Telegram APIs - all deployed as code.
extra:
  language: Shell
  repo_url: https://github.com/rodvieirasilva/setup-motog8power
  technologies: ["Android", "Magisk", "Termux", "AdGuard Home", "Caddy", "Rust", "waxum", "MCP"]
  featured: false
---

A rooted **Moto G8 Power** (`moto g(8) power`, `sofiar`, Android 11, Magisk + Termux) running as the always-on homelab server. The phone handles DNS, DHCP, the reverse proxy, SSH access and the messaging APIs, while the Ryzen machine keeps running the heavy Docker workloads.

What runs on it:

- **AdGuard Home** on port 53 - DoH upstreams, DNSSEC, local rewrites for the homelab zones, plus the DHCP server (the router's DHCP was retired without any device changing IP)
- **Caddy** on 80/443 with an internal CA - `dns.home.arpa`, `caddy.home.arpa`, `proxy.home.arpa`, `waha.home.arpa`, `telegram.home.arpa`
- **SSH** - a root sshd from `/data/adb` (works before unlock) and Termux's sshd on 8022, key and password auth
- **waxum** - the Rust WhatsApp API gateway, cross-compiled for Android (static musl via Zig, and the Android NDK)
- **telegram-mcp** - a Telegram MCP server for coding agents
- **ai-memory** - shared long-term memory server for coding agents over HTTP MCP (`memory.home.arpa`), running the official Android `aarch64` release binary from [`v3.8.0`](https://github.com/akitaonrails/ai-memory/releases/tag/v3.8.0)
- **OpenObserve** + vmagent + a minimal OpenTelemetry Collector - logs, metrics and traces for every service on the phone, with six dashboards served through Glance
- A fixed adb port (`5555`), Magisk boot scripts, and a reversible debloat of Motorola/Google apps

Everything is reproducible from the [setup-motog8power](https://github.com/rodvieirasilva/setup-motog8power) repository: install, configure, check and test scripts plus the documentation.

## Related Post

- [My Homelab Finally Tells Me Why It Broke](posts-openobserve-homelab-observability.html) - logs, metrics and traces for every service in one OpenObserve instance on this phone.
- [From DragonBoard to Moto G8 Power: A New Home for the Homelab](posts-homelab-from-dragonboard-to-motog8power.html)
- [How My Phone Learned to Check Its Own Updates](posts-phone-status-update-checker.html) - the stats/dashboard helper that runs on this phone.
- [How I Back Up My Phone Homelab: 150k Emails in 5 GB](posts-mail-archive-on-the-phone.html) - the mail archive: mbsync built on the phone, moved into root space and deduplicated with hardlinks.
- [How I Replaced Paid Music Streaming on Alexa with an 11 MB Rust Server in My Homelab](posts-alexa-youtube-music-homelab-rust.html) - Tailscale Funnel, Let's Encrypt Caddy, and AdGuard Home split-horizon DNS fronting [rj-home-skill](projects-rj-home-skill.html).
- [How I Got ai-memory Running on My Phone Homelab — and Shipped Both Fixes in v3.8.0](posts-ai-memory-android-temperature-prs.html) - cross-compiling for Android bionic, pinning `llm_temperature`, and retiring the local build after both PRs shipped in `v3.8.0`.
- [Five Power Cycles, 375 AES Keys, and Zero Root: Trying to Hack My 2013 Philips TV](posts-trying-to-root-philips-47pfl8008g-tv.html) - using this phone as a temporary MAC-filtered DHCP test server and enforcing per-client AdGuard Home DNS quarantine for [setup-philipstv](projects-setup-philipstv.html).
