---
language: en
stream: posts
title: "How I Stripped Down a 2 GB Xiaomi Mi Box 4 Without Root — and Built a Custom Launcher for It"
slug: mibox4-debloat-tuning-rj-launcher
date: 2026-12-26
extra:
  image: static/posts/mibox4-debloat-tuning-rj-launcher/rj-home.png
  mermaid: true
tags: android-tv, mibox4, debloat, adb, bash, homelab, java
description: Turning a sluggish, 86%-full Xiaomi Mi Box 4 running stock Android TV 9 into a fast, quiet living-room box — with 100% rootless reversible ADB tuning, aggressive debloat, and a custom Java launcher.
---

`86%` of a `5 GB` `/data` partition gone, `2 GB` of RAM, a locked bootloader running stock Android TV `9` (`PI.3933`), and nearly a hundred packages — dozens of them Xiaomi and Google background services — fighting over every megabyte. Every click on the remote dragged, and with no root on the box, every fix had to be 100% rootless, scriptable, and reversible over Wi-Fi ADB.

By the end, `/data` dropped to **`61%`**, cached processes were capped at **`4`**, telemetry and ad rows disappeared without breaking the remote's voice mic, and the TV booted into our own navy-blue Java launcher. Everything now lives in [setup-mibox4](projects-setup-mibox4.html).

## Where this came from

Our living room was the last unmanaged corner of my homelab.

The always-on network brain already ran on a rooted phone in [setup-motog8power](projects-homelab-motog8power.html) ([From DragonBoard to Moto G8 Power](posts-homelab-from-dragonboard-to-motog8power.html)), handling LAN DNS and DHCP via [AdGuard Home](https://adguard.com/en/adguard-home/overview.html) so the TV box got a static reservation and `mibox4.home.arpa`. Living-room audio ran on [rj-home-skill](projects-rj-home-skill.html) ([Alexa YouTube music post](posts-alexa-youtube-music-homelab-rust.html)), and everything is built and pushed from my workstation provisioned by [setup-asus](projects-setup-asus.html).

Only the Xiaomi Mi Box 4 (`MIBOX4`, codename `oneday`) still greeted us with ad rows, preinstalled streaming bloat, and RAM stalls whenever we switched apps.

```mermaid
flowchart LR
  WS["setup-asus<br/>mise + ADB"] -->|"Wi-Fi ADB :5555"| MB["Mi Box 4 (Android TV 9)<br/>debloat.conf · mibox-launcher<br/>RJ Files · Fotoo"]
  MG["motog8power<br/>AdGuard DNS / DHCP"] <-->|"mibox4.home.arpa"| MB
  GH["GitHub Releases"] -->|"SHA-256 APK"| WS
```

With `persist.adb.tcp.port=5555` active over Wi-Fi, nothing runs as a daemon on the box itself — the workstation drives everything:

```bash
adb connect 192.0.2.10:5555   # real IP stays in gitignored device.local.txt
mise run status
```

## The Android `9` vs. Android `12` detour

Step one was inspection ([`6d4de69`](https://github.com/rodvieirasilva/setup-mibox4/commit/6d4de69df5d0399485369566b81525e0874109d3)): dump real hardware and firmware facts before changing a single knob.

That five-minute check saved me from blindly copying an internet guide. Popular non-root suites like [`andreytsar/mibox4-tuning`](https://github.com/andreytsar/mibox4-tuning) target **Android TV `12`**, while our box runs **Android `9` (API 28)**, build `PI.3933`, on an Amlogic `gxl` (S905) chip with a 32-bit `armeabi-v7a` userland over a 64-bit kernel (`4.9.113`).

Several Android `12` knobs simply do not exist on Pie:

- `device_config` (including `use_compaction`) only arrived in API 29, so it must be guarded by `ro.build.version.sdk >= 29`.
- `cmd activity send-trim-memory` is missing and has to be probed at runtime.
- On the upside, Pie needed no binder workaround for `mOverrideMaxCachedProcesses`: `settings put global activity_manager_constants max_cached_processes=4` took effect immediately, cutting `CUR_MAX_CACHED_PROCESSES` from **`32` → `4`** and empty processes from **`16` → `2`**.

I ported only the Android `9`-safe tweaks into `scripts/setup/tune.sh` ([`8588907`](https://github.com/rodvieirasilva/setup-mibox4/commit/858890765d17bbbbd9db4fca75016caa95c2c285)): animations set to `0.0`, Wi-Fi scanning and telemetry off, ZRAM kept on, and cache trimming when `/data` runs tight. Unlike upstream, I kept the screensaver **on** so our paid Play Store screensaver **Fotoo** (`com.bo.fotoo`) keeps displaying photos. Running `mise run tune` immediately took `/data` from **`86%` to `61%`**.

## Aggressive, reversible debloating without breaking the remote

Because `/system` stays untouched without root, every `--user 0` Package Manager change is 100% reversible. Borrowing the declarative style of [setup-motog8power](projects-homelab-motog8power.html), `debloat.conf` maps packages to three verbs handled by `scripts/setup/tune.sh --debloat`:

- `uninstall` → `pm uninstall --user 0 <pkg>` (reversible via `cmd package install-existing <pkg>`)
- `disable` → `pm disable-user --user 0 <pkg>` (data preserved; reversible via `pm enable <pkg>`)
- `keep` → `pm enable <pkg>` (explicit allowlist for core dependencies)

Every run previews cleanly with `mise run debloat-dry` and rolls back in one shot via `mise run revert`:

| Group | Action | Examples & notes |
| :--- | :--- | :--- |
| **Core & media kept** | `keep` | `com.stremio.one`, `com.bo.fotoo` (paid screensaver), `org.videolan.vlc`, Gboard, WebView, Play Store, GMS, GSF |
| **Voice mic guardrail** | kept | `com.google.android.katniss` — provides `VoiceInputActivity` / `RecognitionService` for the remote mic |
| **Preinstalled streaming** | `uninstall` | Netflix, Prime Video, Pluto TV, Globoplay, Belas Artes, YouTube, YouTube Music, Play Movies, Live Channels |
| **Xiaomi / MiTV bloat** | `disable` | `com.miui.tv.analytics`, `tv.alphonso.alphonso_eula`, `com.mitv.tvhome.michannel`, autoinstalls (including Xiaomi's `xioami` typo!), `com.xiaomi.mitv.updateservice` |
| **Google TV ads & cruft** | `disable` | `com.google.android.tvrecommendations`, feedback, partnersetup, Play Games, `bugreportsender`, TalkBack |
| **Unused AOSP services** | `disable` | `camera2`, `printspooler`, `settings.intelligence`, `providers.calendar`, backup stubs |

The trap that almost bit us was **`com.google.android.katniss`**. Most generic Android TV debloat lists disable it, which silently breaks the Bluetooth remote's voice search button. In [`15e092a`](https://github.com/rodvieirasilva/setup-mibox4/commit/15e092a5fe27f2d945d91530c80d57a9fa904e15), I disabled OTA nags, TalkBack, and `bugreportsender` while leaving `katniss` explicitly commented with a warning. Likewise, `--disable-stock-launcher` refuses to touch `com.mitv.tvhome.atv` or `com.google.android.tvlauncher` until an enabled alternative launcher is verified.

## Ditching `ltvLauncher` and forking `mibox-launcher`

With the box fast, the stock home screen still looked like a billboard. I tried `ltvLauncher` first, fought its layout quirks and accent colors for ten minutes, and decided I wanted something clean and unmistakably ours — **"no pink anywhere, just blue."**

I removed `ltvLauncher` and forked [`rodvieirasilva/mibox-launcher`](https://github.com/rodvieirasilva/mibox-launcher) from [`YASSEROVIC/mibox-launcher`](https://github.com/YASSEROVIC/mibox-launcher): plain Java and Android Views, zero heavy frameworks, built to fly on low-RAM hardware.

A quick run of commits shaped it into our **RJ Launcher**:

- **Navy romantic theme (`#080F21` / `#7AA2F7` / `#7DCFFF`):** [`e276b3c`](https://github.com/rodvieirasilva/mibox-launcher/commit/e276b3c3a517b31bf5cf87c9f2c680ba875aca7d) introduced the deep-navy backdrop and a `Canvas`-drawn `RjSplash` with a beating blue heart, bubble rings, and rising hearts (later matched with faint blue hearts and an `R ♥ J` watermark on `RibbonBackdrop`).
- **Personal pins:** [`e5d35ff`](https://github.com/rodvieirasilva/mibox-launcher/commit/e5d35ff441031742fb5a61d1aaaf304e4b39d978) and [`a1e9e40`](https://github.com/rodvieirasilva/mibox-launcher/commit/a1e9e401734db691f13e922e70f24cfbfbcfb432) scaled the heart down and pinned only the three apps we open every night — **Stremio**, **SmartTube**, and **[Tiviate](https://github.com/Amitk2108/tiviate)** — plus an `RJ Splash` demo tile in All apps.
- **10-second skippable splash & D-pad ergonomics:** [`fe00313`](https://github.com/rodvieirasilva/mibox-launcher/commit/fe00313675bc1c3f19516d809e0758cb65dbf42e) made the `R ♥ J` splash last 10 seconds with any-key dismiss; [`aae4aba`](https://github.com/rodvieirasilva/mibox-launcher/commit/aae4aba25075d315f860210c9ee243475df1e5ad) wired pressing **UP** on the Home rail straight to Settings; and [`ae842d7`](https://github.com/rodvieirasilva/mibox-launcher/commit/ae842d7afcd4930605ec84522fce6f74e3b0fe79) kept the launcher visible behind Settings with an R8-shrunk release build (bumped in [setup-mibox4](projects-setup-mibox4.html) at [`7ac1d30`](https://github.com/rodvieirasilva/setup-mibox4/commit/7ac1d308303c97fbc428aae0efd646f82796ec16)).

![RJ Launcher Home screen with navy ribbon backdrop and Stremio, SmartTube, and Tiviate pinned](/static/posts/mibox4-debloat-tuning-rj-launcher/rj-home.png)

![RJ Launcher All apps grid on the Mi Box 4](/static/posts/mibox4-debloat-tuning-rj-launcher/rj-apps.png)

![RJ Launcher R ♥ J animated blue splash screen](/static/posts/mibox4-debloat-tuning-rj-launcher/rj-splash.png)

## The missing file picker and Bash engineering hygiene

One last Android TV `9` surprise remained: the firmware ships without `DocumentsUI`, so apps requesting a folder picker simply fail. That spawned a standalone companion app, [RJ Files](projects-rj-files.html) ([read the full RJ Files story](posts-rj-files-android-tv-folder-picker.html)). Instead of dragging an entire Gradle tree around as a git submodule inside [setup-mibox4](projects-setup-mibox4.html), [`eefdf8d`](https://github.com/rodvieirasilva/setup-mibox4/commit/eefdf8d2c56bc4b2fb9847ef1761a1ed30c132b8) replaced it with `scripts/setup/rj-files.sh` (`mise run rj-files`): it downloads the [`v1.2.0`](https://github.com/rodvieirasilva/rj-files/releases/tag/v1.2.0) APK and `SHA256SUMS.txt` from GitHub Releases into `.build/rj-files/`, verifies SHA-256 locally, installs over ADB, and grants storage permissions.

I also ran the Bash and build-hygiene checklists from [ai-utils](projects-ai-utils.html) ([engineering checklists post](posts-ai-utils-engineering-checklists.html)) across every script ([`34c29d2`](https://github.com/rodvieirasilva/setup-mibox4/commit/34c29d244f42ea0e20bb820eee24bbfbb1369905), [`b61c634`](https://github.com/rodvieirasilva/setup-mibox4/commit/b61c634c7749305ba24ebf98e1c09eb0a29d791e)): `set -euo pipefail`, `BASH_SOURCE[0]` path resolution, `.build/` isolation, and a single `mise run check` gate (`bash -n`, `shellcheck -S warning`, `shfmt -d -i 2 -ci`, and `gitleaks`) enforced on GitHub Actions CI.

## What I learned

1. **Check the firmware before porting a guide.** Reading `ro.build.version.sdk` first turned Android `12` assumptions into clean Pie-safe guards.
2. **Rootless ADB is a feature.** Declarative `debloat.conf` plus `mise run revert` lets you cut aggressively without risking a soft-brick.
3. **Plain Java Views still shine on `2 GB` hardware.** Forking a tiny dependency-free launcher took less time than fighting a closed app's theme — and feels instant on an S905.
4. **Deliver companion binaries via verified releases, not submodules.** A SHA-256-checked release downloader keeps the setup repo lean and reproducible.

## What's next

The Mi Box 4 is finally quiet, snappy, and pleasant to turn on every evening. If I ever upgrade to Android `12`, the SDK guards in `tune.sh` are ready — until then, `PI.3933` at `61%` disk with a clean navy home screen and working voice search needs nothing else.

Explore the [setup-mibox4 project page](projects-setup-mibox4.html), the follow-up [RJ Super Launcher](projects-rj-launcher.html) ([AI-first REST & MCP TV launcher post](posts-rj-launcher-ai-first-android-tv-api-mcp.html)), [RJ Files](projects-rj-files.html) ([full story](posts-rj-files-android-tv-folder-picker.html)), [setup-motog8power](projects-homelab-motog8power.html), and [rj-home-skill](projects-rj-home-skill.html).
