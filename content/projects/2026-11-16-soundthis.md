---
language: en
title: SoundThis
slug: soundthis
date: 2026-12-05
tags: rust, linux, audio, omarchy, docker, openapi, lan-mouse
description: Real-time desktop audio streaming server for Omarchy Linux with ultra-low latency (~30–50ms) over WebSockets and Web Audio API — paired daily with lan-mouse across a multi-laptop setup.
extra:
  language: Rust
  repo_url: https://github.com/rodvieirasilva/soundthis
  image: static/projects/soundthis.png
  technologies: ["Rust", "Axum", "PipeWire", "WebSockets", "Web Audio API", "GTK4", "Vite", "OpenAPI", "Docker", "Omarchy"]
  featured: true
---

**SoundThis** captures desktop audio playback on **Omarchy Linux** (PipeWire / PulseAudio) in real time and streams it to any browser on your local network (laptops, smartphones, tablets, smart TVs) with ultra-low latency (~30–50 ms). Used every day alongside [`lan-mouse`](https://github.com/feschber/lan-mouse) to turn a multi-laptop desk into one unified workstation: one keyboard, one mouse, and one headset with zero client installs.

## Highlights

- **Daily Multi-Laptop Pair with `lan-mouse`:** While [`lan-mouse`](https://github.com/feschber/lan-mouse) shares keyboard and pointer over the LAN, SoundThis streams the secondary laptop's audio into a pinned browser tab on the primary machine — no headset swapping, extra cables, or Bluetooth juggling.
- **Single-Binary Native Performance:** Built in **Rust** (`Axum` + `Tokio`) with an embedded single-file **Vite + TypeScript** web client (`include_str!`), a native **GTK4 / Libadwaita** desktop app ([`81cf8dc`](https://github.com/rodvieirasilva/soundthis/commit/81cf8dcce4d745eef7738e3fd82b145279dc6d5a)), and an **Omarchy** shell bar widget (`Panel.qml`) — sub-3 ms startup, ~7 MB RAM footprint, `< 0.5%` CPU, and zero external runtime assets.
- **0 ms Event-Driven Theme Sync:** Watches Omarchy's active theme palette via `inotify` ([`9c27319`](https://github.com/rodvieirasilva/soundthis/commit/9c27319d05220d9b244d75a28283484877408d22)) and pushes live updates over WebSockets across the Web Client, GTK4 Desktop App, and Omarchy Bar Widget simultaneously.
- **Versioned API & Interactive Docs (`v0.6.0`):** Exposes `/api/v1/*` endpoints with embedded **OpenAPI 3.1 & Swagger UI** documentation ([`33de66f`](https://github.com/rodvieirasilva/soundthis/commit/33de66f33813dbf65b5fde635901aedf5d3344a9)), plus `308 Permanent Redirect` compatibility for legacy unversioned routes.
- **Zero Client Install & Lag-Free Pause/Resume:** Any device with a modern browser on the LAN listens immediately via 48 kHz 16-bit stereo PCM over WebSockets and the Web Audio API. Paused listeners discard broadcast chunks server-side ([`9ddd25d`](https://github.com/rodvieirasilva/soundthis/commit/9ddd25dbe63896d3fcfa55139a092f63a168e850)) so resuming is instant with zero stale buffer lag.
- **Hardened Alpine Container & Multi-Arch Releases:** Ships a non-root **Alpine Linux** Docker image with liveness/readiness healthchecks ([`6fe94dc`](https://github.com/rodvieirasilva/soundthis/commit/6fe94dc4423fd307ce22d0fbb6c57599a52d87f8)), alongside automated `x86_64` and `aarch64` GitHub Releases and Arch Linux `PKGBUILD` packaging ([`omacom/omarchy-pkgs#2637`](https://github.com/omacom/omarchy-pkgs/pull/2637)).

## Engineering Challenges & Lessons Learned

Building and evolving SoundThis from its 519-line Python prototype ([`ee55e35`](https://github.com/rodvieirasilva/soundthis/commit/ee55e3594660c36e0a925f8c30bef0ea19b9696f)) through [`v0.6.0`](https://github.com/rodvieirasilva/soundthis/releases/tag/v0.6.0) and a full [ai-utils](projects-ai-utils.html) hardening audit ([PR #58](https://github.com/rodvieirasilva/soundthis/pull/58)) surfaced several practical systems, web, and DevOps lessons:

1. **Wildcard API Versioning Without Redirect Loops**
   When migrating routes to `/api/v1/*`, introducing catch-all redirects (`/api/{*path}` and `/v1/{*path}`) caused unknown `/api/v1/nonexistent` requests to match the wildcard and loop toward `/api/v1/v1/...` (`308`) instead of returning `404`. Adding an explicit `v1` prefix guard inside the redirect handler ([`efbb965`](https://github.com/rodvieirasilva/soundthis/commit/efbb965a89818c310e80bd7202955098300808fd)) preserved clean `308` redirects for legacy paths while keeping true `404` responses intact.

2. **Hardening to a Non-Root Alpine Container**
   Switching the Docker image to a minimal, non-root **Alpine Linux** base exposed two subtle build and runtime pitfalls:
   - Compiling the `ring` TLS crate under Alpine required adding `perl` to the Rust builder stage.
   - Running as an unprivileged `soundthis` user broke PulseAudio authentication in `docker-compose.yml` because the cookie was still mounted at `/root/.config/pulse/cookie:ro` instead of `/home/soundthis/.config/pulse/cookie:ro` ([`6fe94dc`](https://github.com/rodvieirasilva/soundthis/commit/6fe94dc4423fd307ce22d0fbb6c57599a52d87f8)).
   - Adding native `HEALTHCHECK` probes using Alpine's built-in `wget` against `/health` enabled clean readiness and liveness verification without bloating the image.

3. **Deterministic Playwright E2E Tests in Headless CI**
   Verifying real audio streaming, interactive **Swagger UI** clicks, live theme reloads, zero console errors, zero `404`s, and memory stability in GitHub Actions initially suffered from race conditions on server startup and missing PulseAudio daemons. Hardening server readiness polling, PulseAudio checks, and per-test isolation made the browser E2E suite consistently green.

4. **Zero-Mock Arch Packaging & Multi-Arch Release Pipeline**
   Rather than mocking `makepkg` or `pacman`, packaging verification runs end-to-end against real `PKGBUILD` builds and Arch Linux containers. Cutting releases synchronizes version bumps across 8 repository files, builds `x86_64` and `aarch64` tarballs via GitHub Actions, pins the published SHA256 checksums in `pkg/PKGBUILD`, and syncs the upstream [`omacom/omarchy-pkgs#2637`](https://github.com/omacom/omarchy-pkgs/pull/2637) pull request.

5. **Native Desktop Lifecycle & Silent Audio Failure Diagnostics**
   Moving the desktop UI from an early Qt Quick embed ([`9f5ff27`](https://github.com/rodvieirasilva/soundthis/commit/9f5ff27e1310296d14e5aebd306b1107bc4c9960)) to compiled **GTK4 / Libadwaita** ([`81cf8dc`](https://github.com/rodvieirasilva/soundthis/commit/81cf8dcce4d745eef7738e3fd82b145279dc6d5a)) eliminated Qt runtime dependencies while adding single-instance window focusing and seamless `systemd` background handoff (`keep_streaming`). On the audio capture side, automatic capture recovery ([`d332acf`](https://github.com/rodvieirasilva/soundthis/commit/d332acf71fb8f15b4e1a784b9dd20e8b3d5d3422)) and piping `parec`'s `stderr` into an async debug logger ensured PipeWire/PulseAudio errors surface clearly instead of failing silently.

6. **Full-Stack Hardening & Quality Gates**
   Every change is guarded by `>= 80%` test coverage across both Rust (`cargo llvm-cov`) and TypeScript (`Vitest`), zero-warning `clippy -D warnings`, ESLint, Playwright E2E runs, and `Gitleaks` secret scanning ([`2b47d66`](https://github.com/rodvieirasilva/soundthis/commit/2b47d662e40c9c3caa8260c7b1a6c86255a3e33d)). A subsequent engineering-guides audit ([PR #58](https://github.com/rodvieirasilva/soundthis/pull/58)) added atomic temp+fsync+rename config writes, full XDG paths, graceful `SIGTERM`/`SIGINT` shutdown, security headers + `/healthz`/`/readyz`/`/version`/`/llms.txt`, non-blocking GTK4 polling, CLI `--json` & `SOUNDTHIS_*` env overrides, WCAG web accessibility fixes, and zero `shellcheck` warnings across all scripts.

## Related Posts

- [One Headset for Two Laptops: Pairing SoundThis and lan-mouse Every Day](posts-soundthis-desktop-audio-streaming.html)
- [Customizing Every Screen on Omarchy 4.6: Boot, Login, Shutdown & Monitor Toggles](posts-omarchy-4-6-customizing-every-screen.html)
- [I Built a Fault-Tolerant Linux Webcam in Rust So My MBA Defense Wouldn't Drop](posts-phonecam-virtual-webcam-rust.html)
