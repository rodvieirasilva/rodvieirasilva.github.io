---
language: en
stream: posts
title: "I Built an API and MCP Server Into My TV Launcher So AI Agents Could Configure the Living Room"
slug: rj-launcher-ai-first-android-tv-api-mcp
date: 2026-12-30
extra:
  image: static/posts/rj-launcher-ai-first-android-tv-api-mcp/ai-theme.png
  mermaid: true
tags: android-tv, java, mcp, rest-api, ai, mibox4, homelab, themes
description: How a tiny 2 GB Xiaomi Mi Box 4 launcher grew an embedded NanoHTTPD REST API, auto-generated OpenAPI 3.1, 28 MCP tools, a hot-reload Design System, and a zero-USB HTTP file manager so AI agents can restyle and operate the TV live.
---

Editing a TV interface with a five-button remote feels like typing a letter through a keyhole. Every time I wanted to swap a color, pin a new app, upload a wallpaper, or check if a sideloaded app had a new GitHub release on my `2 GB` Xiaomi Mi Box 4, I was either wrestling with an on-screen keyboard or pulling out a laptop to push files over ADB.

I wanted the exact opposite: tell an AI agent *"switch the living-room TV to Aurora, drop the `R ♥ J` branding, upload this GIF for the splash screen, and check for app updates"* — and watch the TV hot-reload in under a second over Wi-Fi.

That itch turned our tiny custom fork into [RJ Super Launcher](projects-rj-launcher.html) (`1.5 MB` R8 APK, pure Java 8, `NanoHTTPD`, `OpenAPI 3.1`, **28 MCP tools**, and **86 files all ≤ 300 lines**).

![AI-edited Aurora theme with custom non-RJ header and live TV notification toast](/static/posts/rj-launcher-ai-first-android-tv-api-mcp/ai-theme.png)
*One `PATCH /api/v1/themes/current` plus `POST /api/v1/ui/toast`: the TV switches from RJ Navy to Aurora Teal, replaces the `R ♥ J` badge with `Living Room TV`, and displays the confirmation banner live.*

## Where this came from

Four days earlier, I had finished stripping down our Xiaomi Mi Box 4 in [setup-mibox4](projects-setup-mibox4.html) ([Mi Box 4 debloat & tuning post](posts-mibox4-debloat-tuning-rj-launcher.html)), built a standalone `DocumentsProvider` in [RJ Files](projects-rj-files.html) ([Android TV folder picker post](posts-rj-files-android-tv-folder-picker.html)), and merged a local MCP + REST server upstream into [Tiviate](https://github.com/Amitk2108/tiviate) ([PR #204](https://github.com/Amitk2108/tiviate/pull/204), listed on [my resume](resume.html)).

Once Tiviate spoke HTTP and MCP on the living-room Wi-Fi, the contrast was impossible to ignore: I could ask an agent about TV channels over LAN, while the **launcher itself** was still a hardcoded navy app with static pins and zero visibility into my homelab stack on [setup-motog8power](projects-homelab-motog8power.html) ([From DragonBoard to Moto G8 Power](posts-homelab-from-dragonboard-to-motog8power.html)).

## First pass — and the code review that caught my own shortcuts

The first big leap ([`83d70db`](https://github.com/rodvieirasilva/rj-launcher/commit/83d70dbca12153d261838a405d642bbc08e7176c)) turned the quiet fork into a real homelab node:

- **OpenObserve OTLP host telemetry** pushing `system.cpu.*`, `system.memory.*`, `system.filesystem.*`, `system.network.io`, and `system.uptime` every 60 seconds so `mibox4` showed up next to my Linux hosts, alongside Prometheus `/metrics` and StatLite `/statlite/metrics`.
- **An embedded LAN REST API + Streamable HTTP MCP server** on port `:8788` to inspect apps, launch them, update pins, and pop non-intrusive TV toasts.
- **A D-pad Super Launcher settings overlay** and initial JUnit + CI gates.

Then I did what I always do before calling a project "done": I ran the backend, mobile, and build-hygiene checklists from [ai-utils](projects-ai-utils.html) ([engineering checklists post](posts-ai-utils-engineering-checklists.html)) against my own repo.

Two awkward questions jumped right off the screen:

1. **Why was I parsing HTTP requests and writing response bytes by hand with raw `ServerSocket`?** Hand-rolled HTTP parsers are fun right up until someone sends chunked encoding, strange headers, or binary uploads.
2. **Why was `openapi.json` a static hand-maintained asset?** Static OpenAPI files rot the moment you add one new endpoint — and an AI agent trusting a stale spec wastes turns guessing field names.

In [`0dae6bb`](https://github.com/rodvieirasilva/rj-launcher/commit/0dae6bb9e64036b28fb9c8aa6b5cdff9d6f2e846) (shipped as [`v2.0.0`](https://github.com/rodvieirasilva/rj-launcher/releases/tag/v2.0.0)), I threw out the hand-rolled HTTP loop and brought in **`NanoHTTPD`** — a single ~55 KB pure-Java dependency with zero transitive libraries — wrapped in a bounded 4-worker executor so a noisy client can never starve a `2 GB` box. Even better, `OpenApiGenerator` now generates `GET /openapi.json` (OpenAPI 3.1) **at runtime directly from `ApiRouter`'s registered route catalog**, paired with a concise `GET /llms.txt`.

```mermaid
flowchart LR
  AI["AI Agent / Skill<br/>(curl or MCP)"] -->|"REST :8788 / POST /mcp"| HTTP["NanoHTTPD + ApiRouter<br/>OpenAPI 3.1 · 28 MCP Tools"]
  HTTP --> UI["Live TV UI & Themes<br/>Hot-Reload · Assets"]
  HTTP --> UPD["GitHub Releases Updater<br/>SHA-256 + PackageInstaller"]
  UI -->|"OTLP 60s"| OBS["OpenObserve<br/>motog8power"]
```

## Designing an API that AI agents don't have to guess

Giving an app an HTTP API isn't enough to make it *agent-friendly*. If an agent has to guess hex token names, valid number ranges, or whether a setting needs a reboot, it burns context and makes brittle edits.

So I built [RJ Super Launcher](projects-rj-launcher.html) around four rules specifically for AI clients (shipped across [`v2.0.0`](https://github.com/rodvieirasilva/rj-launcher/releases/tag/v2.0.0) and [`v2.1.0`](https://github.com/rodvieirasilva/rj-launcher/releases/tag/v2.1.0) at [`0e8b896`](https://github.com/rodvieirasilva/rj-launcher/commit/0e8b89601e05c83976371acf21a7ead79aa00c5f)):

### 1. Always expose a live handbook before asking for mutations

Before touching the TV, an agent calls two read-only discovery endpoints:

- **`GET /api/v1/themes/schema`** — returns the active theme, every editable color, layout (`cardRadiusDp`, `heroRadiusDp`, `cardColumns`, `focusScale`), backdrop (`style`, `image`, `imageOpacity`, `showHearts`), branding (`headerTitle`, `appsTitle`, `watermarkText`, `badgeIcon`), and splash token with types, min/max bounds, allowed enums, available uploaded assets, and ready-to-use JSON patch examples.
- **`GET /api/v1/ui/config/schema`** — exposes all **22 live operational settings** with bounds and defaults, after I audited hardcoded constants like `DEFAULT_MAX_BYTES`, `CONNECT_TIMEOUT_MS`, `READ_TIMEOUT_MS`, and `MAX_REDIRECTS` and moved them into immutable, live-reloaded `LauncherConfig`.

### 2. Deep-merge live edits and hot-reload immediately

An agent shouldn't have to post a 40-field theme object just to warm up the accent color or turn off the `R ♥ J` branding on a non-RJ theme. `PATCH /api/v1/themes/current` deep-merges partial edits onto the active theme and refreshes the TV immediately — and accepts `"saveAs": "<slug>"` to persist the result as a reusable JSON theme in the device's `themes/` folder:

```bash
curl -fsS -X PATCH -H 'Content-Type: application/json' \
  -d '{
    "base": "aurora",
    "branding": {"headerTitle": "Living Room TV", "badgeIcon": "home", "watermarkText": ""},
    "backdrop": {"style": "aurora", "showHearts": false}
  }' \
  http://mibox4.home.arpa:8788/api/v1/themes/current
```

On the couch side, the exact same Design System powers the 4-tab **Super Settings** modal (press `MENU` or pick the sliders icon on the left rail) — **Themes**, **Network & API**, **Favorites**, and **System & Updates** — plus long-press `OK` on any card to pin, unpin, hide, force-stop, or open Android App Info.

![RJ Super Launcher Home screen in RJ Navy theme with 3-icon rail](/static/posts/rj-launcher-ai-first-android-tv-api-mcp/home.png)
*Default `RJ Navy` theme with the 3-icon navigation rail (`Home`, `Apps`, `Super Settings`), hero banner, and subtle `R ♥ J` branding.*

![Super Settings overlay showing the Themes card grid](/static/posts/rj-launcher-ai-first-android-tv-api-mcp/themes.png)
*The D-pad `Themes` tab displays all 8 built-in themes plus custom folder JSON themes (`Nord Frost`, `Sunset Glow`) loaded live from device storage.*

![Super Settings overlay showing Network, REST/MCP URLs, and OpenObserve telemetry](/static/posts/rj-launcher-ai-first-android-tv-api-mcp/network-api.png)
*The `Network & API` tab surfaces the live REST and MCP endpoints alongside OpenObserve telemetry status and one-click manual push.*

### 3. Zero USB cables: full HTTP file management for wallpapers, GIFs, and splash plugins

The moment custom backgrounds and splash animations entered the picture, I knew I never wanted to plug a cable into the TV just to copy a JPEG or a GIF.

In [`0e8b896`](https://github.com/rodvieirasilva/rj-launcher/commit/0e8b89601e05c83976371acf21a7ead79aa00c5f) ([`v2.1.0`](https://github.com/rodvieirasilva/rj-launcher/releases/tag/v2.1.0)), I added an HTTP asset API scoped safely under the launcher's `themes/` directory (with path-traversal guards, magic-byte validation, and configurable upload limits):

| Operation | Endpoint | What it does |
| :--- | :--- | :--- |
| **Browse folder** | `GET /api/v1/themes/assets?dir=wallpapers` | Lists files & subfolders with sizes, MIME types, and download URLs |
| **Upload & reload** | `PUT /api/v1/themes/assets/{path}` | Saves `PNG`/`JPG`/`WebP`/`GIF`/`JSON` (or opt-in `.dex`/`.jar` plugins, returning `sha256`) and hot-reloads the TV |
| **Download** | `GET /api/v1/themes/assets/{path}` | Streams the stored asset back over HTTP |
| **Delete** | `DELETE /api/v1/themes/assets/{path}` | Removes an asset and refreshes the UI |

For splashes, themes can now pick `none`, `minimal`, `glow`, `particles`, `hearts`, `media` (static `PNG`/`JPG`/`WebP` or animated `GIF`/`WebP`), or even an opt-in **`plugin`** mode (`allowLocalDexPlugins: true`) that loads a compiled Java `SplashPlugin` `.dex`/`.jar` at runtime via `DexClassLoader` after verifying its pinned SHA-256 hash and staging it read-only inside `codeCache`.

### 4. Dual access: MCP when you want it, a tiny Skill when you don't

Even though the launcher speaks **Streamable HTTP MCP** (`POST /mcp` with 28 tools and 8 resources, Origin/DNS-rebinding guards, and optional Bearer auth), I realized I didn't want to register yet another always-on MCP server in every coding agent on [setup-asus](projects-setup-asus.html) just to tweak the TV once a week.

Instead, I packaged a concise `rj-super-launcher` skill in [ai-utils](projects-ai-utils.html) that teaches agents the `curl` + schema-first workflow. Zero idle MCP connections in the desktop client, full MCP server ready whenever an orchestrator or home automation bot wants native JSON-RPC tools.

## Self-updating launcher — and deleting the git submodule

One last annoyance remained from [setup-mibox4](projects-setup-mibox4.html): building the launcher locally from a git submodule every time we updated it.

Just like [RJ Files](projects-rj-files.html) graduated to verified GitHub Release APKs, [RJ Super Launcher](projects-rj-launcher.html) now has a built-in **GitHub Releases auto-updater** for both **itself** and any **configured managed apps** (`PUT /api/v1/apps/updates/config`, e.g., `app.rjfiles` or SmartTube). It queries GitHub Releases over HTTPS, verifies the `.sha256` checksum asset, respects DNS/SSRF validation across redirects, and streams the APK straight into Android's `PackageInstaller` — keeping the fixed `debug.keystore` so in-place upgrades never lose the default `HOME` binding.

Back in [setup-mibox4](projects-setup-mibox4.html), that let me remove the entire launcher git submodule (`5698b15`, local repo update) and install signed release builds directly from [`v2.1.0`](https://github.com/rodvieirasilva/rj-launcher/releases/tag/v2.1.0).

![All apps grid on RJ Super Launcher](/static/posts/rj-launcher-ai-first-android-tv-api-mcp/apps.png)
*All Apps grid with responsive column count driven by the active theme's `cardColumns` token.*

## The refactoring pass that hurt my pride (and saved maintainability)

Right after tagging [`v2.1.0`](https://github.com/rodvieirasilva/rj-launcher/releases/tag/v2.1.0), everything worked, CI was green, and the minified release APK sat at **`1.5 MB`**. Then I checked file sizes against the *"Avoid Large Files (~200–300 lines)"* rule in [ai-utils](projects-ai-utils.html).

`MainActivity.java` was **1,350 lines long**. Fourteen other classes sat between 310 and 700 lines.

Two deliberate refactoring passes — [`96b63d1`](https://github.com/rodvieirasilva/rj-launcher/commit/96b63d146cf5a9631b1e9a4269f9d2238bb7032a) and [`03a08e2`](https://github.com/rodvieirasilva/rj-launcher/commit/03a08e22be5be81003bdf88a8bf527a4b64b48ed) — split every single oversized class along clear responsibility boundaries:

| Area | Before | After |
| :--- | :--- | :--- |
| **Home screen (`MainActivity.java`)** | `1,350` lines in one Activity | `289` lines coordinating 9 focused `ui/Home*` & `ShelfBuilder` modules |
| **HTTP & MCP server** | Monolithic router + handler + service | Split into `BoundedHttpExecutor`, `AppAndUiApiHandler`, `ThemeApiHandler`, `McpToolDispatcher`, `ServiceControllerAdapter` |
| **Theme & Config engines** | Giant token/config classes | Split into `ThemeTokensBuilder`, `ThemeTokensSerializer`, `ThemeAssetValidator`, `ThemeDiskLoader`, `LauncherConfigBuilder`, `ConfigSchemaBuilder` |
| **Whole codebase (`app/src/main/java`)** | 15 files > 300 lines | **86 Java files, 0 files > 300 lines** (largest: `SuperLauncherService.java` at `299` lines) |

Every pure-JVM module kept **≥ 80% JaCoCo line and method coverage**, Android Lint stayed strict (`warningsAsErrors = true`), all 6 BATS script tests and Gitleaks passed, and I finished by bumping the entire GitHub Actions pipeline to Node 24-native actions ([`3caac9f`](https://github.com/rodvieirasilva/rj-launcher/commit/3caac9f1b4554077bedec326d84b2ee95f5fec8a)) and refreshing the live screenshots ([`94e11ed`](https://github.com/rodvieirasilva/rj-launcher/commit/94e11eda42b753b37e95af5e72f99365395b530b)).

## What I learned

1. **Schema endpoints are the difference between a usable API and an AI-friendly one.** Giving an agent `/api/v1/themes/schema`, `/api/v1/ui/config/schema`, and live `/openapi.json` eliminates guesswork in one round-trip.
2. **Don't hand-roll HTTP parsers when a 55 KB library exists.** `NanoHTTPD` gave us proper binary uploads, headers, and query parsing with practically zero APK or RAM overhead on `2 GB` hardware.
3. **A Skill often beats an always-on MCP server.** Exposing MCP on the device is great for automation hubs, while keeping a lightweight `SKILL.md` in [ai-utils](projects-ai-utils.html) keeps day-to-day coding agents clean and fast.
4. **Enforcing a 300-line ceiling pays off immediately.** Breaking `MainActivity.java` from 1,350 down to 289 lines made focus routing, shelf layout, splash hosting, and settings coordination independently readable — for humans and AI agents alike.

## What's next

The Mi Box 4 now updates itself from GitHub Releases, reports host metrics into OpenObserve, and lets me restyle the living-room TV in a single prompt from the couch. Next up is playing with custom `SplashPlugin` animations for holidays and wiring homelab notifications (like backup completions or alerts from [setup-motog8power](projects-homelab-motog8power.html)) straight into `POST /api/v1/ui/toast`.

## Related Pages

- Project page: [RJ Super Launcher](projects-rj-launcher.html) ([GitHub](https://github.com/rodvieirasilva/rj-launcher) · [`v2.1.0`](https://github.com/rodvieirasilva/rj-launcher/releases/tag/v2.1.0))
- Mi Box 4 & Android TV series: [setup-mibox4](projects-setup-mibox4.html) ([Mi Box 4 debloat & tuning post](posts-mibox4-debloat-tuning-rj-launcher.html)) · [RJ Files](projects-rj-files.html) ([Android TV folder picker post](posts-rj-files-android-tv-folder-picker.html))
- Engineering checklists & skills: [ai-utils](projects-ai-utils.html) ([engineering checklists post](posts-ai-utils-engineering-checklists.html))
- Homelab & background: [setup-motog8power](projects-homelab-motog8power.html) ([post](posts-homelab-from-dragonboard-to-motog8power.html)) · [setup-asus](projects-setup-asus.html) · [Resume](resume.html) · [About](about.html)
