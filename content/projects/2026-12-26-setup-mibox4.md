---
language: en
title: setup-mibox4
slug: setup-mibox4
date: 2026-11-24
tags: android-tv, mibox4, debloat, adb, bash, homelab, java
description: Rootless Wi-Fi ADB provisioning, aggressive reversible debloat, RAM and storage tuning, and custom Android TV companion apps for a 2 GB Xiaomi Mi Box 4 in the homelab.
extra:
  language: Shell
  repo_url: https://github.com/rodvieirasilva/setup-mibox4
  image: static/projects/setup-mibox4.png
  technologies: ["Bash", "ADB", "Android TV 9", "Java", "mise", "ShellCheck", "shfmt"]
  featured: false
---

**setup-mibox4** is a rootless, 100% reversible provisioning and tuning toolkit for the **Xiaomi Mi Box 4** (`MIBOX4` / `oneday`) running stock Android TV `9` (`PI.3933`, API 28) on a locked bootloader. Driven entirely over Wi-Fi ADB from [`setup-asus`](projects-setup-asus.html) and anchored to a static LAN reservation on [`motog8power`](projects-homelab-motog8power.html), it reclaims scarce RAM and `/data` storage, strips telemetry and ad rows without breaking voice search, and ships a bespoke lightweight Java launcher plus verified on-demand installation for [RJ Files](projects-rj-files.html).

## What it does

- **Android `9`-safe tuning (`mise run tune` / `mise run tune-dry`)** — ports the safe non-root knobs from [`andreytsar/mibox4-tuning`](https://github.com/andreytsar/mibox4-tuning) to API 28, guarding Android 10–12-only APIs (`device_config`, `send-trim-memory`), lowering `CUR_MAX_CACHED_PROCESSES` from `32` to `4` (empty `16` to `2`), turning off animations and Wi-Fi scanning telemetry, keeping ZRAM and the **Fotoo** screensaver enabled, and trimming `/data` caches (`86%` down to `61%` on the live box).
- **Declarative, reversible debloat (`debloat.conf`)** — applies explicit `uninstall` (`pm uninstall --user 0`), `disable` (`pm disable-user --user 0`), and `keep` (`pm enable`) rules across ~99 stock packages: drops Xiaomi/MiTV analytics, Alphonso ACR ad tracking, Mi Channel feeds, OTA nags, Google TV recommendation rows, unused AOSP services (`camera2`, `printspooler`), and preinstalled streaming bloat, while keeping `com.google.android.katniss` enabled so the Bluetooth remote microphone still works.
- **One-command full rollback (`mise run revert`)** — restores animation, scanning, and `ActivityManager` defaults, resets `appops`, re-enables every user-disabled package, and reinstalls system packages via `cmd package install-existing`.
- **Custom [RJ Super Launcher](projects-rj-launcher.html) ([`rodvieirasilva/rj-launcher`](https://github.com/rodvieirasilva/rj-launcher))** — plain Java and Android Views (zero heavy frameworks) forked from [`YASSEROVIC/mibox-launcher`](https://github.com/YASSEROVIC/mibox-launcher), now evolved with an embedded NanoHTTPD REST/MCP API, hot-reload Design System themes, OpenObserve telemetry, and verified GitHub Releases auto-updates.
- **Verified [RJ Files](projects-rj-files.html) installer (`mise run rj-files`)** — fetches the standalone [`rj-files`](https://github.com/rodvieirasilva/rj-files/releases/tag/v1.2.0) APK (`v1.2.0`) and `SHA256SUMS.txt` from GitHub Releases into `.build/rj-files/`, verifies SHA-256 locally, installs over ADB, and grants storage permissions to fill Android TV `9`'s missing `DocumentsUI` folder picker.
- **Read-only diagnostics (`mise run status`)** — inspects power wakefulness, active window focus, RAM/ZRAM, top 10 processes by PSS, `/data` usage, process limits, AOT compilation state, and enabled vs. disabled packages in one shot.

## Under the hood

- **Non-destructive ADB architecture** ([`8588907`](https://github.com/rodvieirasilva/setup-mibox4/commit/858890765d17bbbbd9db4fca75016caa95c2c285), [`15e092a`](https://github.com/rodvieirasilva/setup-mibox4/commit/15e092a5fe27f2d945d91530c80d57a9fa904e15), [`eefdf8d`](https://github.com/rodvieirasilva/setup-mibox4/commit/eefdf8d2c56bc4b2fb9847ef1761a1ed30c132b8)) — never touches `/system`, supports `--dry-run` before every mutation, guards stock launcher removal (`com.mitv.tvhome.atv`, `com.google.android.tvlauncher`) until an enabled alternative launcher is verified, and keeps device IPs, MACs, and serials strictly out of git in gitignored `device.local.txt`.
- **Engineering checklists from [ai-utils](projects-ai-utils.html)** ([`34c29d2`](https://github.com/rodvieirasilva/setup-mibox4/commit/34c29d244f42ea0e20bb820eee24bbfbb1369905), [`b61c634`](https://github.com/rodvieirasilva/setup-mibox4/commit/b61c634c7749305ba24ebf98e1c09eb0a29d791e)) — every script runs with `set -euo pipefail`, resolves paths from `BASH_SOURCE[0]`, isolates temporary artifacts in `.build/`, and passes `mise run check` (`bash -n`, `shellcheck -S warning`, `shfmt -d -i 2 -ci`, and `gitleaks`) locally and on GitHub Actions CI.

## Related Post

- [How I Stripped Down a 2 GB Xiaomi Mi Box 4 Without Root — and Built a Custom Launcher for It](posts-mibox4-debloat-tuning-rj-launcher.html) — the full story: porting Android 12 tweaks back to Android `9`, keeping voice search alive during an aggressive debloat, ditching `ltvLauncher` for a custom Java fork, and wiring in [RJ Files](projects-rj-files.html).
- [I Built an API and MCP Server Into My TV Launcher So AI Agents Could Configure the Living Room](posts-rj-launcher-ai-first-android-tv-api-mcp.html) — the follow-up turning [RJ Super Launcher](projects-rj-launcher.html) into an AI-first Android TV control plane with NanoHTTPD, OpenAPI 3.1, 28 MCP tools, and hot-reload themes.
