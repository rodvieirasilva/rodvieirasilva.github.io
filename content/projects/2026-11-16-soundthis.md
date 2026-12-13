---
language: en
title: SoundThis
slug: soundthis
date: 2026-12-05
tags: rust, linux, audio, omarchy, docker, openapi
description: Real-time desktop audio streaming server for Omarchy Linux with ultra-low latency (~30–50ms) over WebSockets and Web Audio API.
extra:
  language: Rust
  repo_url: https://github.com/rodvieirasilva/soundthis
  image: static/projects/soundthis.png
  technologies: ["Rust", "Axum", "PipeWire", "WebSockets", "Web Audio API", "GTK4", "Vite", "OpenAPI", "Docker", "Omarchy"]
  featured: true
---

**SoundThis** captures desktop audio playback on **Omarchy Linux** (PipeWire / PulseAudio) in real time and streams it to any browser on your local network (smartphones, laptops, tablets, smart TVs) with ultra-low latency (~30–50ms).

## Highlights

- **Single-Binary Native Performance:** Built in **Rust** (`Axum` + `Tokio`) with an embedded single-file **Vite + TypeScript** web client (`include_str!`), a native **GTK4 / Libadwaita** desktop app, and an **Omarchy** shell bar widget (`Panel.qml`) — sub-3ms startup and ~7MB RAM footprint with zero external runtime assets.
- **0ms Event-Driven Theme Sync:** Watches Omarchy's active theme palette via `inotify` and pushes live updates over WebSockets across the Web Client, GTK4 Desktop App, and Omarchy Bar Widget simultaneously.
- **Versioned API & Interactive Docs (v0.6.0):** Exposes `/api/v1/*` endpoints with embedded **OpenAPI 3.1 & Swagger UI** documentation, plus `308 Permanent Redirect` compatibility for legacy unversioned routes.
- **Zero Client Install & Lag-Free Pause/Resume:** Any device with a modern browser on the LAN can listen immediately via raw PCM over WebSockets and the Web Audio API. Paused listeners discard broadcast chunks server-side so resuming is instant with zero stale buffer lag.
- **Hardened Alpine Container & Multi-Arch Releases:** Ships a non-root **Alpine Linux** Docker image with liveness/readiness healthchecks, alongside automated `x86_64` and `aarch64` GitHub Releases and Arch Linux `PKGBUILD` packaging.

## Engineering Challenges & Lessons Learned

Building and evolving SoundThis through **v0.6.0** surfaced several practical systems, web, and DevOps challenges:

1. **Wildcard API Versioning Without Redirect Loops**
   When migrating routes to `/api/v1/*`, introducing catch-all redirects (`/api/{*path}` and `/v1/{*path}`) caused unknown `/api/v1/nonexistent` requests to match the wildcard and loop toward `/api/v1/v1/...` (`308`) instead of returning `404`. Adding an explicit `v1` prefix guard inside the redirect handler preserved clean `308` redirects for legacy paths while keeping true `404` responses intact.

2. **Hardening to a Non-Root Alpine Container**
   Switching the Docker image to a minimal, non-root **Alpine Linux** base exposed two subtle build and runtime pitfalls:
   - Compiling the `ring` TLS crate under Alpine required adding `perl` to the Rust builder stage.
   - Running as an unprivileged `soundthis` user broke PulseAudio authentication in `docker-compose.yml` because the cookie was still mounted at `/root/.config/pulse/cookie:ro` instead of `/home/soundthis/.config/pulse/cookie:ro`.
   - Adding native `HEALTHCHECK` probes using Alpine's built-in `wget` against `/health` enabled clean readiness and liveness verification without bloating the image.

3. **Deterministic Playwright E2E Tests in Headless CI**
   Verifying real audio streaming, interactive **Swagger UI** clicks, live theme reloads, zero console errors, zero `404`s, and memory stability in GitHub Actions initially suffered from race conditions on server startup and missing PulseAudio daemons. Hardening server readiness polling, PulseAudio checks, and per-test isolation made the browser E2E suite consistently green.

4. **Zero-Mock Arch Packaging & Multi-Arch Release Pipeline**
   Rather than mocking `makepkg` or `pacman`, packaging verification runs end-to-end against real `PKGBUILD` builds and Arch Linux containers. Cutting releases synchronizes version bumps across 8 repository files, builds `x86_64` and `aarch64` tarballs via GitHub Actions, pins the published SHA256 checksums in `pkg/PKGBUILD`, and syncs the upstream `omacom/omarchy-pkgs` pull request.

5. **Native Desktop Lifecycle & Silent Audio Failure Diagnostics**
   Moving the desktop UI to compiled **GTK4 / Libadwaita** eliminated Qt runtime dependencies while adding single-instance window focusing and seamless `systemd` background handoff (`keep_streaming`). On the audio capture side, piping `parec`'s `stderr` into an async debug logger ensured PipeWire/PulseAudio errors surface clearly instead of failing silently.

6. **Strict Quality & Security Gates**
   Every change is guarded by `>= 80%` test coverage across both Rust (`cargo llvm-cov`) and TypeScript (`Vitest`), zero-warning `clippy -D warnings` and ESLint checks, Playwright E2E runs, and automated `Gitleaks` secret scanning in both `mise` and CI.

## Related Post

- [SoundThis: Streaming My Desktop's Audio to Any Browser in Rust](posts-soundthis-desktop-audio-streaming.html)
