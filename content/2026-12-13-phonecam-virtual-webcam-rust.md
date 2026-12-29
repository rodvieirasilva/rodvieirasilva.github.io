---
language: en
stream: posts
title: "I Built a Fault-Tolerant Linux Webcam in Rust So My MBA Defense Wouldn't Drop"
slug: phonecam-virtual-webcam-rust
date: 2026-12-13
extra:
  image: static/posts/covers/posts-phonecam-virtual-webcam-rust.png
  mermaid: true
tags: rust, linux, android, scrcpy, v4l2loopback, gtk4, omarchy, testing
description: Days before presenting my USP/Esalq MBA thesis on Linux, I built PhoneCam in Rust — with standby frames, automatic reconnection, and chaotic E2E tests that yank the mock cable five times and verify the pixels with OCR and headless Chromium.
---

Days before defending my [MBA thesis at USP/Esalq](posts-it-project-procurement-startups-budget-constraints.html), I had one specific nightmare: presenting my slides on Linux while my laptop's washed-out webcam — or a fragile one-liner wrapping `scrcpy` — froze mid-sentence in front of the committee. My Android phone had a far sharper camera, and my desk had a USB-C cable sitting right where an elbow could bump it at the worst possible second.

So I built **[phonecam](projects-phonecam.html)**: a native Rust virtual webcam manager for [Omarchy Linux](posts-omarchy-4-6-customizing-every-screen.html) that exposes an Android smartphone as `/dev/video10` via `scrcpy` and `v4l2loopback`, survives sudden cable pulls with standby frames and automatic reconnection, and proves its own resilience in CI through chaotic end-to-end tests that read pixels back with Tesseract OCR and a real headless browser. The source lives at [rodvieirasilva/phonecam](https://github.com/rodvieirasilva/phonecam).

## Where this came from

For a long time I used my phone as a Linux webcam the improvised way: plug it in, dig through shell history for the exact `scrcpy` camera flags, hope `v4l2loopback` was loaded with the right options, and guess which of the twenty `/dev/video*` nodes was the virtual one. That works fine for a casual call. It falls apart the moment a stale process holds the device, a browser refuses to list the camera, or a bumped cable drops `/dev/video10` out from under Google Meet.

With my [MBA thesis defense](posts-it-project-procurement-startups-budget-constraints.html) days away — a capstone on cloud infrastructure procurement under budget constraints that went on to earn a **10/10** — "probably works if nobody touches the cable" was not good enough.

I already had a clean blueprint for native Linux desktop utilities on my [setup-asus](projects-setup-asus.html) workstation from building [SoundThis](posts-soundthis-desktop-audio-streaming.html) ([project page](projects-soundthis.html)): a lean Rust core, a native desktop window synced to Omarchy's active theme, one-time system installation with zero root prompts at runtime, and disciplined checklists from [ai-utils](projects-ai-utils.html) ([engineering checklists](posts-ai-utils-engineering-checklists.html)). PhoneCam became the camera twin of that pattern.

## From Qt Quick to GTK4 — and the `exclusive_caps` trap

The first commit on November 16 ([`47f41e9`](https://github.com/rodvieirasilva/phonecam/commit/47f41e9b9647adcfb65a9cbeb7cc2fb3e75eb7eb)) and [`v0.1.0`](https://github.com/rodvieirasilva/phonecam/releases/tag/v0.1.0) ([`2a0683e`](https://github.com/rodvieirasilva/phonecam/commit/2a0683e9dd8864b88bdc95f746a80e7f92b9ed9d)) started in Rust + Qt Quick. The next morning I ripped out Qt for native **GTK4 / Libadwaita** ([`88f9d18`](https://github.com/rodvieirasilva/phonecam/commit/88f9d18217805902a1ca8e4996940581ac8768cf)). The payoff was immediate: a real native binary with no QML runtime baggage, live accent-color syncing from `~/.local/state/omarchy/current/theme/colors.toml`, and a matching **Crossterm TUI** ([`f595b66`](https://github.com/rodvieirasilva/phonecam/commit/f595b66a72a7ec34e9b9bc30646ca0e048a35109)) that drives the exact same Rust state machine over a local HTTP REST IPC.

![PhoneCam Crossterm terminal dashboard streaming live to /dev/video10](static/posts/phonecam-virtual-webcam-rust/tui.png)

Then I hit the classic Linux virtual-camera trap — and walked straight into it twice.

On November 17, trying to play nice with PipeWire, I switched `v4l2loopback` to `exclusive_caps=0` ([`620a98c`](https://github.com/rodvieirasilva/phonecam/commit/620a98cc94053757205d3ba23414a5c1c3b36535)). Everything looked healthy in desktop tools, until I opened a browser. **Chromium and Brave silently ignore `v4l2loopback` devices unless `exclusive_caps=1` is set**, because without it the kernel advertises the node as both an output and a capture device at the same time. One day later, commit [`767610d`](https://github.com/rodvieirasilva/phonecam/commit/767610d14b8f3a42fbc7a65f8f1ae781e7fa9af6) flipped it right back to `exclusive_caps=1` — and that near-miss is the exact reason a headless browser WebRTC test joined the CI pipeline in [`v0.2.1`](https://github.com/rodvieirasilva/phonecam/releases/tag/v0.2.1) ([`96933fd`](https://github.com/rodvieirasilva/phonecam/commit/96933fd0e7f9147fd450bf592282ed04238b140a)).

Two other boring systems details mattered just as much before a live presentation:

- **One-time root, zero runtime prompts:** `sudo phonecam install` ([`293126c`](https://github.com/rodvieirasilva/phonecam/commit/293126c1e4bb24212ef0d1da9bb87cc83f62f4e2)) sets up `/etc/modules-load.d/v4l2loopback.conf`, `/etc/modprobe.d/v4l2loopback.conf` (`exclusive_caps=1`), `/etc/udev/rules.d/99-v4l2loopback.rules`, and a scoped helper so daily streaming runs 100% unprivileged and never pops up a sudo prompt mid-call.
- **Single-instance exclusion and clean teardown:** A kernel `flock` on `$XDG_RUNTIME_DIR/phonecam.lock` ([`c86298c`](https://github.com/rodvieirasilva/phonecam/commit/c86298c4428e7992003ded62c78314204f2e2692)) stops a second launch from colliding on `/dev/video10` or the IPC port (focusing the running window on Hyprland and exiting with code 1). Every exit path — `SIGINT`, `SIGTERM`, `SIGHUP`, closing the GTK4 window, or hitting any key in the TUI — stops child processes cleanly without leaving duplicate video nodes behind.

## Designing for the cable-pull moment

A virtual webcam that only works while the cable stays seated is a fragile demo. With `v4l2loopback`, the failure mode is nasty: once Meet, Zoom, OBS, or Brave opens `/dev/video10` at a negotiated resolution (say `1280x720`), an abrupt `scrcpy` death leaves the consumer staring at EOF or a frozen pipeline — and if a reconnecting writer comes back with a mismatched resolution, the kernel rejects it.

To survive a bumped USB cable or a Wi-Fi hiccup during a presentation, I built a standby-and-recovery loop directly into `StreamManager` ([`2ae1086`](https://github.com/rodvieirasilva/phonecam/commit/2ae108623cc07c5529590f33ecb97114b1a6301a)):

```mermaid
flowchart LR
  Phone["Android<br/>USB or Wi-Fi"] -->|"scrcpy frames"| Dev["/dev/video10<br/>v4l2loopback"]
  Standby["ffmpeg standby<br/>matching res"] -. "cable drop" .-> Dev
  Dev --> Apps["Meet / Zoom / OBS<br/>stays connected"]
  Health["check_and_recover<br/>ADB + Wi-Fi probe"] -. "phone back" .-> Phone
```

1. **Instant standby slate:** The moment the background health monitor sees `scrcpy` exit unexpectedly while in `Running`, PhoneCam cleans up the dead child, enters `StandbyWaitingReconnect`, and immediately spawns an `ffmpeg` black-frame generator at the **exact negotiated resolution and FPS** (`color=c=black:s=<res>:r=<fps>`) feeding `/dev/video10`. From the browser's perspective, the camera never died — it just went dark for a few seconds.
2. **Autonomous background recovery:** While in standby, `probe_device_ready_for_reconnect()` polls ADB (and retries a configured Wi-Fi ADB address if set) **without** holding the `StreamManager` mutex. The moment the phone responds, PhoneCam stops the standby slate, gives `v4l2loopback` `150ms` to settle, and restarts `scrcpy`. If startup fails transiently while the phone is still re-initializing USB debugging, it drops cleanly back into standby and retries instead of getting wedged in `Error`.
3. **Wireless fallback:** One click on **Enable USB TCP/IP** flips a USB-connected phone onto port `5555` so you can unplug the cable deliberately when you want to move around, without losing the camera setup.

## Chaotic E2E tests: proving resilience without a physical phone

Here is the trap I refused to fall into: writing unit tests that mock `Command::new("scrcpy")`, assert `exit_code == 0`, and call it resilient.

> **Checking `pgrep scrcpy` proves nothing. If you want to trust a virtual webcam during a live MBA defense, you have to pull the plug on it in CI and read the pixels back.**

GitHub Actions runners do not have a Samsung Galaxy plugged into USB. They *do* have `v4l2loopback-dkms`, `ffmpeg`, `ImageMagick`, `Tesseract`, `Xvfb`, and headless Chromium/Brave. So instead of trusting exit codes, I turned the test suite into a small chaos lab that runs the **real `phonecam` binary** against `PATH`-injected mock `adb` and `scrcpy` shims writing real video frames into `/dev/video10`.

```mermaid
sequenceDiagram
  participant Test as Chaos Harness
  participant PC as phonecam --start
  participant V4L as /dev/video10
  participant App as Persistent Reader
  participant OCR as Tesseract OCR
  Test->>PC: start (token 1000)
  PC->>V4L: live frames
  V4L->>App: continuous stream
  Test->>PC: yank mock cable (5s+)
  PC->>V4L: standby black frames
  Note over App: stays alive, zero EOF
  Test->>PC: reconnect (2111..2555)
  PC->>V4L: resume live frames
  App->>OCR: atomic snap.png
  OCR-->>Test: exact cycle token matched
```

### The five-layer chaotic E2E suite

| Suite | Script / Target | What chaos or contract it proves |
| :--- | :--- | :--- |
| **5-cycle cable-pull + OCR** | `tests/test-reconnect-e2e.sh` | Yanks the mock cable 5 times (`>=5s` standby each) while a persistent `ffmpeg` consumer holds `/dev/video10`; asserts zero consumer crashes and verifies tokens `1000`, `2111`…`2555` via Tesseract OCR ([`bd1fce0`](https://github.com/rodvieirasilva/phonecam/commit/bd1fce091aee68098812f40e934f373fbbdfe1ce)) |
| **Transform pixel OCR** | `tests/test-ocr-e2e.sh` | Streams `7419` through normal, `--mirror`, `--rotation 90`, `--rotation 180`, and `--invert`; applies the mathematical inverse (`-flop`, `-rotate -90`, `-rotate 180`, `-negate`) and verifies Tesseract still reads `7419` ([`2922a48`](https://github.com/rodvieirasilva/phonecam/commit/2922a4894e02981f266722af11630473ffa92cd4)) |
| **Headless WebRTC capture** | `tests/test-browser-e2e.sh` | Launches headless Brave/Chromium on `tests/webcam-test.html?autorun=1`, asserts `PhoneCam Virtual Camera` appears in `enumerateDevices()`, and confirms via `fuser /dev/video10` that WebRTC actually opened the node ([`96933fd`](https://github.com/rodvieirasilva/phonecam/commit/96933fd0e7f9147fd450bf592282ed04238b140a)) |
| **PTY TUI & any-key detach** | `tests/test-tui-e2e.sh` | Drives `phonecam --tui` through a real Python `pty`, verifies the rendered dashboard, sends a keypress, and asserts clean detach |
| **Resource budget & teardown** | `tests/test-perf-e2e.sh` | Enforces single-instance `flock` rejection, samples `/proc/<pid>/status` 5 times (`~23 MB` RSS vs `50 MB` cap, `0 KB` drift, `~1.2%` CPU vs `35%` cap), sends `SIGTERM`, and asserts zero orphan processes before relaunching ([`c86298c`](https://github.com/rodvieirasilva/phonecam/commit/c86298c4428e7992003ded62c78314204f2e2692)) |

Building chaotic tests also exposed real bugs in the *test environment itself* — the kind that only show up on headless Linux CI runners:

- **The `exclusive_caps=1` reader clash and `pipefail` race:** Because `exclusive_caps=1` blocks a second reader from opening `/dev/video10` (`Device or resource busy`), the persistent consumer writes frames continuously to disk while the OCR loop reads them. Early CI runs failed sporadically when Tesseract read a half-written PNG under `set -euo pipefail`. Taking an atomic snapshot (`cp -f "$READER_FRAME" snap.png`) and guarding the OCR subshell solved it cleanly ([`c42f0bd`](https://github.com/rodvieirasilva/phonecam/commit/c42f0bdbea276706a50e0c3a6de03cb514430ede)).
- **The headless ImageMagick font crash:** On fresh Ubuntu runners, ImageMagick refused to render our high-contrast numeric tokens with `unable to read font '(null)'` until we installed `fonts-dejavu-core` and added explicit TrueType font path discovery ([`be690d7`](https://github.com/rodvieirasilva/phonecam/commit/be690d709dda551330ec200637d4610de79947a9), shipped in [`v0.2.2`](https://github.com/rodvieirasilva/phonecam/releases/tag/v0.2.2)).
- **Cutting CI setup from 12+ minutes to under a minute:** Removing ~300 leftover Qt packages after the GTK4 migration and pointing noninteractive `apt` at Azure mirrors cut dependency setup dramatically across both `x86_64` and `aarch64-unknown-linux-musl` builds ([`ef330a8`](https://github.com/rodvieirasilva/phonecam/commit/ef330a82cc9de7844bc002a3956e686ca180e49f)).

## Hardening the internals after the defense

The MBA presentation itself went off without a single webcam glitch — crisp video, zero drops, **10/10** on the thesis. Once the deadline pressure was behind me, I put PhoneCam through an independent code-review and security-hardening pass across four commits ([`8a1fe81`](https://github.com/rodvieirasilva/phonecam/commit/8a1fe81e6b7deefd654f3d0a7eb84b1820a175f6), [`c09190e`](https://github.com/rodvieirasilva/phonecam/commit/c09190e675cbe94aaf05a4b3a70f9138a74fb102), [`fb25f5b`](https://github.com/rodvieirasilva/phonecam/commit/fb25f5bd4c6ca6a108309d6cdbcf4edb2c1c794b), [`926945c`](https://github.com/rodvieirasilva/phonecam/commit/926945c82dc7c5051e6e72649cfa1bbf1626a775)):

- **Locked-down local REST IPC:** Even on `127.0.0.1:41789`, a browser tab can try to talk to a local HTTP server. The API now defaults to strict CORS (`cors_allowed_origins = []`), a `64 KB` request body limit, a fresh random per-launch `api_token` (configurable to `random`, `none`, or a fixed secret with a custom `auth_header`), and a narrow `StartStreamPayload` DTO so HTTP callers can only change camera/stream options — never `video_nr`, `log_file`, `bind_host`, or `port`.
- **Tighter privilege boundary and polite teardown:** Replaced raw `modprobe`/`rmmod`/`chmod` sudo rules with a dedicated root-owned helper at `/usr/local/libexec/phonecam-v4l2-ctl` accepting only `{load|unload|chmod}`, and updated `detach_loopback_device()` to log rather than `kill` external consumer apps (OBS, Discord, browsers) still holding `/dev/video10`.
- **Under-300-line modules and full static gates:** Split every Rust source and test file under 300 lines, added compile-time Git SHA and UTC build timestamps via `build.rs`, documented the release/rollback runbook in `RELEASE.md`, and wired `ShellCheck`, `actionlint`, `cargo-audit`, `cargo-llvm-cov`, and `Gitleaks` ([`83b5881`](https://github.com/rodvieirasilva/phonecam/commit/83b58810b6ad182f64952821e1a3dc7d6ff72b6f)) into CI.

## What I learned

- **A real deadline clarifies what resilience actually means.** "It starts `scrcpy`" was never the bar; "Meet stays live if someone kicks the USB cable mid-sentence" was.
- **Test the pixels and the real consumer, not the process list.** Verifying OCR tokens after five forced disconnects and confirming `fuser /dev/video10` inside headless Chromium caught real kernel-module and race-condition bugs (`exclusive_caps=1`, `pipefail` snapshots) that unit tests would never see.
- **Privilege belongs at install time, never on the hot path.** One scoped helper installed once beats years of sudo friction.
- **Chaos tests double as regression armor for refactors.** Splitting the whole codebase under 300 lines and tightening IPC auth/CORS was calm and fast because the end-to-end suite verified real frames, real locks, and real reconnect cycles on every push.

## What's next

The main thing left on my list is cutting a fresh release tag with the security-hardening and under-300-line modular refactor (`v0.3.0`), plus experimenting with an automated live-hardware soak test on a spare Android device in my [homelab](projects-homelab-motog8power.html) so USB and Wi-Fi ADB transitions get exercised outside mocks too.

## Related Pages

- Project page: [phonecam](projects-phonecam.html) ([GitHub repo](https://github.com/rodvieirasilva/phonecam))
- The presentation that drove this build: [IT Project Procurement: Decision-Making in Startups Under Budget Constraints (MBA Thesis)](posts-it-project-procurement-startups-budget-constraints.html)
- The desktop it targets: [Customizing Every Screen on Omarchy 4.6](posts-omarchy-4-6-customizing-every-screen.html) · [setup-asus](projects-setup-asus.html)
- Its audio sibling in Rust: [SoundThis](projects-soundthis.html) ([post](posts-soundthis-desktop-audio-streaming.html))
- Engineering checklists behind the hardening pass: [ai-utils](projects-ai-utils.html) ([post](posts-ai-utils-engineering-checklists.html))
- Background & education: [My Resume](resume.html)
