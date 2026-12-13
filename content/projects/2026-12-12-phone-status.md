---
language: en
title: phone-status
slug: phone-status
date: 2026-12-12
tags: go, android, homelab, cli, self-update
description: One small Go binary that reports Android/Linux phone stats, TCP services and app update availability as text or JSON - and updates itself from GitHub releases.
extra:
  language: Go
  repo_url: https://github.com/rodvieirasilva/phone-status
  technologies: ["Go", "Android", "procfs/sysfs", "GitHub API", "TOML", "JSON contract", "SHA-256 self-update"]
  featured: false
---

**phone-status** is one small Go binary that reports the health of an Android phone turned home server (or any Linux box) - battery, CPU, load, memory, disk, Wi-Fi, TCP services and pending app updates - as human-readable text or stable JSON, serves it over HTTP for a dashboard, and updates itself from its own GitHub releases.

## What it does

- **`stats`** - battery, CPU %, temperature, load, RAM, disk, Wi-Fi signal, network counters, uptime and an aggregated health summary, read from `/proc` and `/sys` through a testable filesystem interface.
- **`services`** - TCP probes of configured ports (SSH, DNS, Caddy, AdGuard, messaging APIs...), with a configurable timeout.
- **`updates`** - compares each configured app's installed version (from a version file or a command) against its latest release, and reports `ok`, `new` or `unknown`.
- **`serve`** - Glance-compatible `/stats` JSON, with cached update checks and optional unauthenticated `/update` + `/update/status` endpoints.
- **`update`** - self-update: resolves the release asset for the platform, verifies the SHA-256 checksum, and atomically replaces the running binary.
- **Layered config** - flags > environment > TOML file > defaults, with `config --init` writing every option and `config` printing the resolved result.

## Under the hood

- Go, standard library first; the only dependency is `BurntSushi/toml`.
- The JSON field names are a contract consumed by Glance templates, so fields are only ever added, never renamed.
- The latest-version lookup is a named source (`source = "github"` today) behind a `Getter` interface, so other release backends can be added without changing the config shape.
- Releases are built by GoReleaser for linux/darwin/windows on amd64/arm64, with checksums published next to the archives.

## Related Post

- [How My Phone Learned to Check Its Own Updates](posts-phone-status-update-checker.html) - the story of the project, the silent `unknown` bug and the configurable release source.
- [From DragonBoard to Moto G8 Power: A New Home for the Homelab](posts-homelab-from-dragonboard-to-motog8power.html) - the homelab it was built for.
