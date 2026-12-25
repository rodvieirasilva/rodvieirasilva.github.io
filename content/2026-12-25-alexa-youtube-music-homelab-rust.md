---
language: en
stream: posts
title: "How I Replaced Paid Music Streaming on Alexa with an 11 MB Rust Server in My Homelab"
slug: alexa-youtube-music-homelab-rust
date: 2026-12-25
extra:
  image: static/posts/covers/posts-alexa-youtube-music-homelab-rust.png
  mermaid: true
tags: rust, alexa, homelab, self-hosting, youtube, tailscale, dns, mcp
description: How I built a zero-subscription, zero-AWS Alexa Custom Skill in Rust that plays anything on YouTube over local Wi-Fi - using split-horizon DNS, an 11.4 MB binary, and a few hard-won lessons from real Echo hardware.
---

I said *"Alexa, som"*, waited half a second for *"Qual música?"*, answered *"Garota de Ipanema"*, and three seconds later Tom Jobim was filling the living room — no Spotify subscription, no ads, no AWS Lambda bill, and not a single byte of audio crossing an external tunnel.

After hours of real playback on the Echo, I checked `ps` on my ASUS laptop. The entire Rust server handling Alexa verification, YouTube resolution, HTTP Range streaming, SQLite playlists, a REST API, and an MCP endpoint was sitting at **`11.4 MB` RSS** and `14` open file descriptors.

That is how [rj-home-skill](projects-rj-home-skill.html) ([`v0.1.0`](https://github.com/rodvieirasilva/rj-home-skill/releases/tag/v0.1.0)) was born.

## Where this came from

Every piece of the homelab I had been building over the last couple of weeks suddenly clicked together.

First, I moved the always-on network brain from a DragonBoard to a rooted phone in [From DragonBoard to Moto G8 Power](posts-homelab-from-dragonboard-to-motog8power.html) ([setup-motog8power](projects-homelab-motog8power.html)), which already ran [AdGuard Home](https://adguard.com/en/adguard-home/overview.html) for LAN DNS/DHCP and [Caddy](https://caddyserver.com/) as the reverse proxy. Then I wired [Tailscale onto the phone](posts-homelab-remote-access-tailscale.html). On the workstation side, my ASUS laptop ran Omarchy Linux provisioned by [setup-asus](projects-setup-asus.html) ([Omarchy 4.6 notes](posts-omarchy-4-6-customizing-every-screen.html)), supervised by `process-compose` and monitored from a single tab in [process-compose-webui](projects-process-compose-webui.html).

Meanwhile, we had an Amazon Echo sitting in the room asking us to upgrade to another paid streaming tier just to play a specific song — and even paid plans miss half the things we actually listen to: full live concerts, rare acoustic sessions, indie remixes, niche Brazilian covers, and quirky YouTube playlists.

I realized I already owned the whole stack needed to build a personal Alexa Custom Skill that plays *anything* on YouTube — for **$0/month**.

## The 100% free stack (no AWS account required)

Most Alexa tutorials start with "create an AWS account, provision a Lambda function, attach API Gateway, watch the free tier." You do not need any of that.

Amazon lets a free Developer Account point a Custom Skill at **your own HTTPS endpoint** as long as it has a certificate signed by a trusted public CA and verifies Amazon's request signatures. Here is the entire zero-bill bill of materials:

| Layer | Component | Cost | Role |
| :--- | :--- | :--- | :--- |
| **Voice & Skill** | Free Amazon Developer Account + [`ask-cli`](https://developer.amazon.com/en-US/docs/alexa/smapi/quick-start-alexa-skills-kit-command-line-interface.html) | $0 | Deploys manifest & `en-US`/`pt-BR` models straight from git via SMAPI |
| **Public Webhook** | [Tailscale Funnel](https://tailscale.com/kb/1223/funnel) (Personal tier) | $0 | Exposes only `/alexa/<random-guid>` for Amazon's ~2–4 KB JSON webhooks |
| **TLS & Proxy** | [Caddy](https://caddyserver.com/) on [`motog8power`](projects-homelab-motog8power.html) | $0 | Auto-renewed Let's Encrypt certs + reverse proxy to `asus` |
| **Split DNS** | [AdGuard Home](https://adguard.com/en/adguard-home/overview.html) on [`motog8power`](projects-homelab-motog8power.html) | $0 | Resolves `<host>.ts.net` to the phone's LAN IP for local devices |
| **Skill & Streamer** | [rj-home-skill](projects-rj-home-skill.html) + [`yt-dlp`](https://github.com/yt-dlp/yt-dlp) + `ffmpeg` on [`asus`](projects-setup-asus.html) | $0 | Rust/Axum server, SQLite queue & playlists, M4A/AAC stream proxy |

Even deploying the Alexa Skill itself is code-driven. Instead of clicking through ten tabs in the Alexa Developer Console, `scripts/deploy-alexa-skill.sh` renders the manifest into `.build/` from `.env` (so no private Funnel GUID ever touches git), creates or updates the skill via SMAPI, builds both `en-US` and `pt-BR` interaction models, enables development mode on my Echo devices, and restarts `rj-home-skill.service`.

## The split-horizon DNS trick: zero audio bytes on Tailscale Funnel

Here was the architectural constraint that worried me most before writing a line of Rust.

Alexa's [AudioPlayer](https://developer.amazon.com/en-US/docs/alexa/custom-skills/audioplayer-interface-reference.html) directive requires an **HTTPS URL with a valid public TLS certificate** (self-signed internal CAs are rejected by Echo firmware). If you hand the Echo a `https://<host>.ts.net/alexa/stream/<token>` URL and let it resolve via public DNS, every megabyte of audio leaves your house, bounces through Tailscale Funnel's relay servers, and comes right back into your living room. That wastes latency and risks tripping Funnel bandwidth limits during long listening sessions.

The fix was already sitting in my phone homelab: **split-horizon DNS** in AdGuard Home.

```mermaid
flowchart LR
  AC["Alexa Cloud"] -->|"JSON ~3 KB"| TF["Tailscale Funnel"]
  TF -->|"POST /alexa"| MG["motog8power<br/>Caddy + Let's Encrypt"]
  EC["Echo (LAN Wi-Fi)"] -->|"DNS rewrite"| MG
  EC -->|"GET /alexa/stream (LAN)"| MG
  MG -->|"reverse_proxy"| AS["asus :8787<br/>rj-home-server (11 MB)"]
```

Here is how the two paths split automatically without a single special case in the Echo:

1. **Control plane (Internet → Funnel):** Amazon's cloud resolves `<host>.ts.net` publicly, hits Tailscale Funnel on a secret random GUID path, and sends a ~2–4 KB JSON webhook (`POST /alexa`). Funnel forwards *only* that path — nothing else is exposed to the internet.
2. **Data plane (Echo → LAN Wi-Fi):** When `rj-home-server` replies with `AudioPlayer.Play` pointing to `https://<host>.ts.net/alexa/stream/<hmac-token>`, the Echo asks my LAN DNS (AdGuard Home on `motog8power`) for `<host>.ts.net`. AdGuard Home answers with `motog8power`'s local LAN IP.
3. **Valid TLS, 100% local bytes:** The Echo connects directly to Caddy on `motog8power` over local Wi-Fi, sees the exact same auto-renewed Let's Encrypt certificate for `<host>.ts.net` (so TLS verification succeeds cleanly!), and Caddy streams the audio straight from `asus` (`192.0.2.10:8787` in docs terms) with `flush_interval -1`.

The result: **zero bytes of audio ever hit Tailscale Funnel**, TLS stays 100% trusted and auto-renewed, and playback starts with LAN-local latency.

## Beating Alexa's 8-second SLA (and the VEVO `403` trap)

Building a local audio gateway looks easy until you test it against real YouTube tracks and a real Echo speaker. Three production traps hit us right away — and every one of them made the final design much better.

```mermaid
sequenceDiagram
  participant E as Echo
  participant A as Alexa Cloud
  participant S as rj-home-server
  participant Y as YouTube / yt-dlp

  E->>A: "Alexa, som" -> "Garota de Ipanema"
  A->>S: POST /alexa (X.509 + RSA)
  S->>Y: ytsearch1 --flat-playlist (~2.2s)
  Y-->>S: video_id + title + artist
  S-->>A: AudioPlayer.Play (signed URL)
  S->>Y: tokio::spawn prefetch (single-flight)
  E->>S: GET /alexa/stream/<hmac> (LAN Wi-Fi)
  S->>Y: Range proxy (or 403 -> yt-dlp -o -)
  Y-->>E: M4A/AAC audio bytes
```

### 1. The 8-second webhook cliff

Amazon enforces an **8-second timeout** on skill webhook responses. If you run a full `yt-dlp` extraction synchronously inside `POST /alexa` to get both metadata and the direct `googlevideo.com` audio URL, you regularly blow past 6–9 seconds and Alexa politely tells you *"There was a problem with the requested skill's response."*

The fix split search from stream resolution in [`e69c4ce`](https://github.com/rodvieirasilva/rj-home-skill/commit/e69c4ce5530e02b8dfc60c008449cca49b538b71):

- During `POST /alexa`, `YtDlpProvider::search` runs `ytsearch1 --flat-playlist --dump-single-json`, which finishes in **~2.2–2.6 seconds** and returns the `video_id`, title, artist, and thumbnail.
- `MusicModule` immediately mints an HMAC-SHA256 token for `/alexa/stream/<token>`, saves the playback state in SQLite, returns the `AudioPlayer.Play` directive, and fires `tokio::spawn` to **prefetch** the real stream URL in the background while Alexa is still speaking *"Tocando Garota de Ipanema..."*.
- Because the Echo connects a second later, `YtDlpProvider::resolve_stream` uses **single-flight coalescing** (`Mutex<HashMap<String, Arc<Notify>>>`): if prefetch is still running when the Echo arrives, the stream handler awaits the exact same in-flight `yt-dlp` task instead of spawning a second one.

### 2. The YouTube VEVO `403 Forbidden` trap

Everything worked on indie videos — and then our live E2E test requested *Queen — Bohemian Rhapsody*, and later on the real Echo we asked for Christmas music. Both times, fetching the extracted `googlevideo.com` URL directly via `reqwest` came back **`403 Forbidden`**.

Major-label / VEVO tracks on YouTube are much pickier about matching client headers, cookies, and range semantics. Simply passing the extracted URL to an HTTP client was not enough.

We solved it in two layers inside `routes/alexa.rs`:

1. Forward every `http_headers` entry that `yt-dlp` reports in its JSON payload when proxying the upstream stream (keeping HTTP `Range` support intact for seeking and pause/resume).
2. If upstream still returns `403 Forbidden`, **automatically fall back to piping `yt-dlp -o -` directly** into the Axum response body stream (and return clean `200 OK` headers for `HEAD` probes).

The Echo never hears an error; it just plays *Bohemian Rhapsody* and Christmas classics cleanly.

### 3. Alexa NLU quirks caught with `ask smapi simulate-skill`

Testing voice intents on real hardware is slow if you keep shouting across the room. Using `ask smapi simulate-skill` (wrapped in `scripts/simulate-alexa-skill.sh`) let us catch three subtle Alexa NLU quirks before they became daily annoyances:

- **Invocation names matter more than the docs admit:** One-word names (`romeu`) and connecting words (`my romeu` / `meu romeu`) routinely broke one-shot routing, sending utterances to Amazon Music instead of our skill. Switching to clean two-word invocation names (`casa romeu` in `pt-BR`, `romeu home` in `en-US`) fixed one-shot routing reliably.
- **Bare Turn-2 song titles need a real Dialog Model:** I wanted a shortcut where you say *"Alexa, som"* (via an Alexa Routine that opens the skill), Alexa asks *"Qual música?"*, and you reply with *just* *"Garota de Ipanema"* — no awkward *"tocar"* verb. Returning `Dialog.ElicitSlot` from Rust alone was not enough; Alexa rejected bare titles until we explicitly declared the `dialog` intent and `prompts` section in `skill-package/interactionModels/custom/{en-US,pt-BR}.json`.
- **`AMAZON.SearchQuery` cannot share an utterance with another slot:** When adding `"add {song} to playlist {playlist}"`, Alexa's model compiler rejects combining `AMAZON.SearchQuery` with another slot in the same sample utterance. Defining dedicated custom slot types (`SongQuery` and `PlaylistName`) made multi-slot playlist commands compile and route cleanly.

## Why this beats Spotify in my living room

Once the plumbing worked, the daily experience turned out better than any paid music app I had connected to Alexa:

- **The catalog is all of YouTube:** Studio versions, MTV Unplugged sets, 2-hour live shows, obscure Brazilian MPB covers, lo-fi mixes, remixes — all ad-free.
- **Frictionless voice UX:** Either the two-step routine (`"Alexa, som"` → `"Qual música?"` → `"Evidências"`) or natural Portuguese one-shots (`toca`, `tocar`, `ouvir`, `bota`, `põe`, `solta`, `manda`). Once audio starts, standard Echo commands (`"Alexa, pause"`, `"resume"`, `"next"`, `"previous"`, `"loop on"`, `"shuffle on"`) work directly with zero skill invocation prefix.
- **Named playlists with sequential or shuffle playback:** I can save the currently playing song (`"adicionar essa música na playlist Friday"`), seed tracks from the terminal, and wire a Friday morning Alexa Routine to play our `"Friday"` playlist starting with *The Cure — Friday I'm In Love* in order or shuffled.
- **Every homelab interface included:** Besides voice, `rj-home` controls playback and playlists from the terminal (`--json`, `--dry-run`, shell completions), `/api/v1/*` exposes OpenAPI 3.1 + Swagger UI + `/llms.txt`, and `/mcp` (plus `rj-home mcp` over stdio) lets my AI coding agents queue songs or manage playlists directly.

```bash
# Search YouTube and verify M4A stream resolution
rj-home search "Tom Jobim Garota de Ipanema" --resolve-stream

# Seed a named playlist and play it in order or shuffled
rj-home playlist add Friday "The Cure Friday I'm in Love"
rj-home playlist play Friday --shuffle
```

## Absurdly small in Rust, fail-closed by default

Because I built this repo using the backend and CLI checklists from [ai-utils](projects-ai-utils.html) ([engineering checklists post](posts-ai-utils-engineering-checklists.html)), the engineering hygiene was wired in from day one:

- **Footprint:** The workspace splits cleanly into `rj-home-core`, `rj-home-server`, and `rj-home-cli` with `#![forbid(unsafe_code)]`, `opt-level = "s"`, LTO, and `strip = true`. The resulting binaries are **`5.1 MB`** (`rj-home-server`) and **`3.5 MB`** (`rj-home`), holding steady at **`11.4 MB` RSS** and `14` file descriptors on `asus`.
- **Fail-closed Alexa verification:** `ALEXA_VERIFY_REQUESTS` defaults to `true` and refuses every `/alexa` call until `ALEXA_SKILL_ID` is configured. Each webhook checks the `SignatureCertChainUrl` host/path (`s3.amazonaws.com/echo.api/`), validates the full X.509 certificate chain with `rustls-webpki`, verifies the `echo-api.amazon.com` SAN, validates the RSA-SHA256/SHA1 body signature, enforces the `±150s` timestamp replay window, and checks `applicationId`.
- **Strict public/private surface isolation:** Only `POST /alexa` and `GET|HEAD /alexa/stream/{token}` (protected by 6-hour HMAC-SHA256 tokens) live under `/alexa*`. Every operational and private endpoint (`/api/v1/*`, `/mcp`, `/metrics`, `/healthz`, `/readyz`, `/docs`, `/llms.txt`) stays strictly off the Funnel path. Subprocesses (`yt-dlp`, `ffmpeg`) receive explicit argument vectors via `tokio::process::Command` — never a shell string.
- **Tested like a real service:** Deterministic E2E tests generate real ephemeral X.509/RSA certificate chains (`rcgen`) to exercise valid requests, tampered bodies, expired timestamps, wrong skill IDs, Range streaming, and multi-track AudioPlayer lifecycles — alongside live YouTube E2E tests (`mise run test:live`), `81.4%` line coverage, `jscpd` (`1.73%`), `cargo-audit`, and `gitleaks`.

## What I learned

- **Split-horizon DNS turns a public-TLS requirement into a zero-bandwidth local path.** You do not have to choose between valid public Let's Encrypt certificates and LAN-local streaming — you can have both with one AdGuard Home rewrite.
- **Simulate the NLU before fighting your own code.** `ask smapi simulate-skill` caught in seconds what would have taken an hour of talking to a speaker in the living room.
- **Decouple webhook latency from media extraction.** Returning `AudioPlayer.Play` after a fast metadata search and coalescing a background prefetch beats Alexa's 8-second clock without making playback feel sluggish.
- **Never trust direct upstream media URLs to stay 200 OK forever.** Having an automatic `403 -> yt-dlp -o -` pipe fallback turned a flaky demo into something the whole household can actually use.

## What's next

I designed `rj-home-core` around a `SkillModule` trait registry so music is only **Milestone 1**. Because the Alexa webhook, X.509 verifier, bilingual speech templates, SQLite state, and homelab network plumbing are already running on `asus`, adding future voice modules — checking homelab health, triggering scripts, or integrating TV and messaging tools — is just registering another module in the same `11 MB` binary.

The project page is [rj-home-skill](projects-rj-home-skill.html), and the full source and deployment scripts live on GitHub at [rodvieirasilva/rj-home-skill](https://github.com/rodvieirasilva/rj-home-skill) ([`v0.1.0`](https://github.com/rodvieirasilva/rj-home-skill/releases/tag/v0.1.0)).
