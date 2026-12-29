---
language: en
stream: posts
title: "One Headset for Two Laptops: Pairing SoundThis and lan-mouse Every Day"
slug: soundthis-desktop-audio-streaming
date: 2026-12-13
extra:
  image: static/posts/covers/posts-soundthis-desktop-audio-streaming.png
  mermaid: true
tags: rust, linux, pipewire, websockets, gtk4, omarchy, audio, lan-mouse
description: How I pair SoundThis — a single Rust binary streaming Omarchy desktop audio to any browser at ~30–50ms latency — with lan-mouse every day to run a multi-laptop desk from one keyboard, one mouse, and one headset.
---

Two laptops sit open on my desk every single day. With [`lan-mouse`](https://github.com/feschber/lan-mouse), one keyboard and one mouse already glide across both screens as if they were a single machine — until the other laptop plays a video, joins a meeting, or fires a notification, and I am stuck juggling a second headset or fighting Bluetooth pairing.

That daily paper cut is why I use **[SoundThis](projects-soundthis.html)** every single day: a single ~6.2 MB Rust binary for [Omarchy Linux](posts-omarchy-4-6-customizing-every-screen.html) that captures PipeWire/PulseAudio playback and streams raw 48 kHz stereo PCM to any browser tab on the local network at ~30–50 ms latency. One pinned tab open on my main machine, `lan-mouse` bridging keyboard and pointer, and both laptops behave like one unified workstation — no extra audio cables, no dongle swaps, and zero client software to install. The source lives at [rodvieirasilva/soundthis](https://github.com/rodvieirasilva/soundthis).

## Where this came from: the missing half of a multi-laptop desk

My ASUS K501UX daily driver runs Omarchy Linux provisioned by [setup-asus](projects-setup-asus.html) ([Omarchy 4.6 notes](posts-omarchy-4-6-customizing-every-screen.html)), where `lan-mouse` runs on demand over Wayland layer-shell. Sliding the cursor off the edge of one screen and typing straight into the laptop beside it feels like magic — right up until you need to hear both machines at once.

```mermaid
flowchart LR
  subgraph L2["Secondary Laptop"]
    K2["Keyboard & Pointer"]
    A2["PipeWire Monitor<br/>SoundThis :9697"]
  end
  subgraph L1["Primary Laptop"]
    K1["One Keyboard<br/>& Mouse"]
    B1["Pinned Browser Tab<br/>Web Audio API"]
    HP["One Headset"]
  end
  K1 -->|"lan-mouse (UDP)"| K2
  A2 -->|"48 kHz PCM (WS ~40ms)"| B1
  B1 --> HP
```

I started by shopping for something that already existed instead of writing code. Every option wanted a tax I was unwilling to pay:

| Solution | Host OS | Client requirement | Server RAM | Typical latency | License |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **[SoundThis](projects-soundthis.html)** | Omarchy / Linux (`x86_64` & `aarch64`) | Any browser tab | ~7 MB | ~30–50 ms | MIT |
| [SoundIt](https://soundit.app/) | Windows only | Browser | ~50–80 MB | ~50–100 ms | Proprietary |
| [AudioRelay](https://audiorelay.net/) | Linux / Windows / macOS | Dedicated app on every client | ~80–120 MB | ~40–80 ms | Freemium |
| Snapcast / RTP multicast | Linux | Dedicated client daemon | ~15–30 MB | ~200–1000 ms | GPL / OSS |

[SoundIt](https://soundit.app/) proved that a browser is the ideal receiver, but it is closed-source and Windows-only. [AudioRelay](https://audiorelay.net/) demands a native app or APK on every receiving laptop or phone and eats 80–120 MB of RAM. Snapcast and RTP multicast work for synchronized whole-home speakers, not for watching a screen right next to you with lip-synced audio.

Every machine on my desk — Linux laptop, work laptop, phone, tablet — already had the best zero-install audio client ever shipped: a web browser with the Web Audio API.

## From a 519-line Python prototype to one Rust binary in a single day

SoundThis did not start in Rust. The very first commit on November 8 ([`ee55e35`](https://github.com/rodvieirasilva/soundthis/commit/ee55e3594660c36e0a925f8c30bef0ea19b9696f)) was a 519-line pure-Python 3 `server.py` hand-packing RFC 6455 WebSocket frames out of `parec`, glued together with a 175-line shell wrapper, a 636-line `web/index.html`, and an Omarchy `Panel.qml` bar widget.

It proved the concept in an afternoon — and immediately made the deployment story ugly. Shipping a Python script, loose HTML files, and shell wrappers for a tool I wanted to start in milliseconds every morning felt wrong. Later that same day, commit [`0096c2e`](https://github.com/rodvieirasilva/soundthis/commit/0096c2e35d3ce708ba2d2e29c92dc344647bffec) rewrote the whole thing into a **single self-contained Rust binary** (`Axum` + `Tokio`) with a `Vite` + TypeScript web client compiled into one HTML bundle (`vite-plugin-singlefile`) and embedded at compile time with `include_str!`.

Right after that came TOML configuration (`~/.config/soundthis/config.toml`), auto-generated self-signed TLS certificates via `rcgen` and `rustls` (so browsers on strict origins can still open audio contexts over HTTPS), CORS controls, and `>= 80%` test coverage gates on both Rust and TypeScript ([`2c91d85`](https://github.com/rodvieirasilva/soundthis/commit/2c91d854078a0950b761279fa6f1ca14368688d2)).

The footprint numbers made it invisible on the host laptop:
- **Binary size:** ~6.2 MB with the native GTK4 GUI (~2.8 MB headless).
- **Startup:** under 3 ms.
- **Runtime:** ~7 MB RSS and `< 0.5%` CPU while actively streaming.

## Latency, the pause bug, and PipeWire recovery

Getting desktop-to-browser audio down to ~30–50 ms has almost nothing to do with fancy codecs and everything to do with keeping the pipeline brutally short and refusing to buffer stale frames.

On the Linux host, `ParecAudioSource` spawns `parec` against `@DEFAULT_MONITOR@` in raw 48 kHz 16-bit stereo (`s16le`) with `--latency-msec=20`, reading 20 ms chunks (`960` stereo frames = `3,840` bytes) into a `tokio::sync::broadcast` channel. Lagged subscribers simply skip dropped frames rather than building a queue. On the receiving laptop, `AudioStreamPlayer` creates an `AudioContext` with `latencyHint: "interactive"` and schedules each incoming PCM chunk onto `nextPlayTime` — snapping back to `currentTime + 0.04` whenever drift pushes past `200 ms`.

Daily use across two laptops immediately caught two real rough edges:

1. **Stale audio bursts on unpause.** When I paused the browser tab during a call on my primary laptop and hit play ten minutes later, early builds had kept feeding or queuing frames and spat out delayed audio before catching up. Commit [`9ddd25d`](https://github.com/rodvieirasilva/soundthis/commit/9ddd25dbe63896d3fcfa55139a092f63a168e850) fixed the protocol: browsers now connect paused (`?listen=0`), send explicit `play`/`pause` JSON events over the WebSocket, and the server loop drops broadcast chunks completely while a listener is paused. Unpausing jumps straight to the live millisecond with zero backlog.
2. **PipeWire restarts and silent `parec` failures.** If PipeWire restarted after suspend or a sound sink switched mid-day, the capture loop needed to heal itself instead of going quiet until a manual restart. Commit [`d332acf`](https://github.com/rodvieirasilva/soundthis/commit/d332acf71fb8f15b4e1a784b9dd20e8b3d5d3422) wired automatic capture recovery and PipeWire `systemd` ordering, and [`efbb965`](https://github.com/rodvieirasilva/soundthis/commit/efbb965a89818c310e80bd7202955098300808fd) piped `parec`'s `stderr` into an async debug logger so capture failures stopped dying silently.

## The Qt Quick detour, GTK4, and 0ms live theme sync

Just like I later repeated in [PhoneCam](posts-phonecam-virtual-webcam-rust.html) ([project page](projects-phonecam.html)), I took a brief detour through Qt Quick before landing on the right desktop UI.

On November 14, I embedded a 453-line QML desktop window (`ui/Main.qml`) inside the binary ([`9f5ff27`](https://github.com/rodvieirasilva/soundthis/commit/9f5ff27e1310296d14e5aebd306b1107bc4c9960)). Hours later, I ripped it out and replaced it with a compiled **GTK4 / Libadwaita** application ([`81cf8dc`](https://github.com/rodvieirasilva/soundthis/commit/81cf8dcce4d745eef7738e3fd82b145279dc6d5a)) — directly inspired by [`lan-mouse`](https://github.com/feschber/lan-mouse)'s own Rust + GTK4 design. No QML runtime subprocesses, built-in `GApplication` single-instance window focusing, a live QR code for scanning from a phone (`http://192.0.2.10:9697`), connected listener telemetry, and a `keep_streaming` toggle so closing the window hands the stream seamlessly to the Omarchy top-bar widget.

Then came the feature that makes SoundThis feel like part of the OS rather than an afterthought: **zero-polling live theme synchronization**.

```mermaid
flowchart LR
  PW["PipeWire Monitor<br/>parec (20ms PCM)"] --> WS["Axum Server<br/>/ws + /api/v1/*"]
  TH["colors.toml<br/>inotify + theme-set"] --> WS
  WS -->|"Binary PCM + Theme JSON"| WEB["Browser Tab<br/>(Other Laptop / Phone)"]
  WS -->|"Live Palette"| GTK["GTK4 App &<br/>Omarchy Bar Widget"]
```

By watching `~/.local/state/omarchy/current/theme/colors.toml` with `inotify` ([`9c27319`](https://github.com/rodvieirasilva/soundthis/commit/9c27319d05220d9b244d75a28283484877408d22)) alongside Omarchy's `theme-set` hook, every theme switch pushes the active palette over the same WebSocket to every open browser tab at 0 ms polling cost. When I flip my desktop theme, the native GTK4 window, the Quickshell bar widget (right next to my [omarchy-asus-fan](projects-omarchy-asus-fan.html) plugin from [this post](posts-omarchy-bar-plugin-asus-fan.html)), and the pinned browser tab on my other laptop all repaint together.

![SoundThis live theme synchronization cycling Tokyo Night, Catppuccin Latte, Gruvbox, and White across Web Client, GTK4 Desktop App, and Omarchy Bar Widget](static/posts/soundthis-desktop-audio-streaming/live-theme-sync.gif)

That GIF is not hand-recorded either — an automated capture script ([`a935f2d`](https://github.com/rodvieirasilva/soundthis/commit/a935f2d9493b0fbbf66d3b144b9b3ae91921908e), shipped in [`v0.5.0`](https://github.com/rodvieirasilva/soundthis/releases/tag/v0.5.0) via [PR #9](https://github.com/rodvieirasilva/soundthis/pull/9)) switches live Omarchy themes across dark and light palettes, frames all three surfaces, and stitches the animation deterministically.

## Packaging, `v0.6.0` pitfalls, and the `/engineering-guides` audit

Once SoundThis became part of my everyday desk setup, I wanted installing it on a fresh Omarchy machine to be a single command — not a fragile script.

I wrote a real Arch `PKGBUILD` ([`8d67873`](https://github.com/rodvieirasilva/soundthis/commit/8d67873d05e9e95d5522248c3c35119273369894)), added multi-arch (`x86_64` and `aarch64`) GitHub Releases, tested packaging inside real Arch Linux containers with zero `makepkg`/`pacman` mocks, and opened the upstream package submission in [`omacom/omarchy-pkgs#2637`](https://github.com/omacom/omarchy-pkgs/pull/2637).

Evolving through [`v0.6.0`](https://github.com/rodvieirasilva/soundthis/releases/tag/v0.6.0) — which added versioned `/api/v1/*` routes, embedded OpenAPI 3.1 + Swagger UI, and a non-root Alpine Docker image ([`33de66f`](https://github.com/rodvieirasilva/soundthis/commit/33de66f33813dbf65b5fde635901aedf5d3344a9)) — surfaced three classic gotchas:

- **The wildcard redirect loop:** Adding catch-all `308 Permanent Redirect` routes (`/api/{*path}`) for legacy unversioned URLs accidentally caught unknown `/api/v1/nonexistent` requests and bounced them to `/api/v1/v1/...` instead of returning `404`. Adding an explicit `v1` prefix guard inside the handler preserved backwards compatibility without breaking `404`s ([`efbb965`](https://github.com/rodvieirasilva/soundthis/commit/efbb965a89818c310e80bd7202955098300808fd)).
- **Non-root Alpine container traps:** Compiling `ring` on Alpine required adding `perl` to the Rust builder stage, and switching the runtime container from `root` to an unprivileged `soundthis` user silently broke PulseAudio auth in `docker-compose.yml` until the cookie mount moved from `/root/.config/pulse/cookie:ro` to `/home/soundthis/.config/pulse/cookie:ro` alongside a `wget` `/health` check ([`6fe94dc`](https://github.com/rodvieirasilva/soundthis/commit/6fe94dc4423fd307ce22d0fbb6c57599a52d87f8)).
- **Secret scanning before every push:** Wired `Gitleaks` into both `mise run secrets` and GitHub Actions ([`2b47d66`](https://github.com/rodvieirasilva/soundthis/commit/2b47d662e40c9c3caa8260c7b1a6c86255a3e33d)).

More recently, I ran the entire repository through the backend, frontend, CLI, desktop, and Bash checklists from [ai-utils](projects-ai-utils.html) ([engineering checklists post](posts-ai-utils-engineering-checklists.html)) and landed **[PR #58](https://github.com/rodvieirasilva/soundthis/pull/58)** with the full hardening pass:

> **Using your own tool every day finds UX friction; running structured checklists over it months later finds the reliability bugs you haven't hit yet.**

- **Atomic writes & real config wiring:** Switched `config.toml` and `shell.json` persistence to temp-file + `fsync` + rename, honored full XDG Base Directory paths, wired `AudioConfig` directly into `ParecAudioSource`, isolated test config paths, and added capped exponential backoff to `AudioBroadcaster`.
- **Server hygiene & observability:** Graceful `SIGTERM`/`SIGINT` shutdown on both HTTP and HTTPS, `TraceLayer` + security headers (`CSP`, `X-Content-Type-Options`, `Referrer-Policy`, `X-Frame-Options`), `/healthz`, `/readyz`, `/version`, `/llms.txt`, WebSocket `max_message_size` + client name sanitization, and compile-time Git SHA / UTC timestamps via `build.rs`.
- **Desktop, CLI & WCAG polish:** Non-blocking GTK4 background polling, HTTPS + custom port support in GTK4 and QML, reverse-DNS desktop ID (`io.github.rodvieirasilva.soundthis`), `--json` CLI output + `SOUNDTHIS_*` env overrides, WCAG fixes (`user-scalable` restored, semantic landmarks, `:focus-visible`, `prefers-reduced-motion`, `100dvh`), WebSocket reconnect backoff with jitter, and fixing all 26 `shellcheck` warnings across the scripts.

## What I learned

- **Small tools that compose beat monoliths.** `lan-mouse` owns keyboard and pointer over the LAN; SoundThis owns desktop audio into any browser tab. Pairing them gives me a rock-solid multi-laptop workstation every single day without either tool trying to be a bloated remote-desktop suite.
- **A single binary changes how often you actually use a tool.** Embedding the Vite player and compiled GTK4 UI into one 6 MB executable meant zero runtime surprises after system updates.
- **Latency lives in buffer discipline, not codecs.** Dropping broadcast frames while paused and clamping `AudioContext` drift did more for real-world feel than compression ever would.
- **Dogfooding and checklists catch different classes of bugs.** Living with SoundThis daily exposed pause-resume lag and PipeWire recovery; auditing it with [ai-utils](projects-ai-utils.html) checklists caught non-atomic config writes, blocking GTK4 calls, and 26 shellcheck hazards.

## What's next

Next up is cutting `v0.7.0` with the hardening pass from [PR #58](https://github.com/rodvieirasilva/soundthis/pull/58), keeping [`omacom/omarchy-pkgs#2637`](https://github.com/omacom/omarchy-pkgs/pull/2637) in sync with the release checksums, and keeping the `lan-mouse` + SoundThis pair quietly running on my desk every morning.

## Related Pages

- Project: [SoundThis](projects-soundthis.html)
- The workstation where `lan-mouse` + SoundThis run daily: [setup-asus](projects-setup-asus.html) · [Customizing Every Screen on Omarchy 4.6](posts-omarchy-4-6-customizing-every-screen.html)
- Its camera sibling built on the same Rust + GTK4 + Omarchy pattern: [PhoneCam](projects-phonecam.html) · [I Built a Fault-Tolerant Linux Webcam in Rust So My MBA Defense Wouldn't Drop](posts-phonecam-virtual-webcam-rust.html)
- The checklists behind PR #58: [ai-utils](projects-ai-utils.html) · [Engineering Checklists for AI Coding Agents](posts-ai-utils-engineering-checklists.html)
- Another custom Omarchy bar plugin on the same desk: [omarchy-asus-fan](projects-omarchy-asus-fan.html) · [ASUS Fan Control Plugin](posts-omarchy-bar-plugin-asus-fan.html)
- [My resume](resume.html)
