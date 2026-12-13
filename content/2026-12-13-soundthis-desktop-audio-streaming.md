---
language: en
stream: posts
title: "SoundThis: Streaming My Desktop's Audio to Any Browser in Rust"
slug: soundthis-desktop-audio-streaming
date: 2026-12-13
extra:
  image: static/posts/covers/posts-soundthis-desktop-audio-streaming.png
tags: rust, linux, pipewire, websockets, gtk4, omarchy, audio
description: Why I built SoundThis - a single Rust binary that captures Omarchy desktop audio and streams it to any browser on the LAN with ~30-50ms latency, a native GTK4 window and a bar widget that follows the live theme.
---

I wanted to listen to whatever my desktop is playing from the other side of the room. Every existing option wanted something from me: an app installed on the phone, a proprietary Windows-only host, a daemon, a multicast setup with routing rules. So I wrote **SoundThis**: a single Rust binary for Omarchy Linux that captures the desktop's audio output and streams it to any browser on the local network.

It started as a comparison, not a product. [SoundIt](https://soundit.app/) does the core idea well, but it is closed-source and Windows-only. AudioRelay wants an app on every client and eats 80-120 MB of RAM. Snapcast and RTP multicast work, but the latency is measured in hundreds of milliseconds, not tens. The phone in my pocket already has the best client ever written: a web browser. Nobody should have to install anything to hear a song.

## The Shape of the Thing

SoundThis is one binary. Inside it: an async Rust audio server (Axum + Tokio), an embedded Vite/TypeScript web client, and a compiled GTK4/Libadwaita desktop application. The web assets are embedded with `include_str!`, so the executable is self-contained - no runtime assets, no external server, no internet access required. The GUI build is about 6.2 MB; the headless one about 2.8 MB.

That single-binary constraint is a design statement. A tool that streams audio for five minutes should not need a package manager, a Node runtime and a service file to work. You launch it from the app launcher, and it starts streaming in under three milliseconds with roughly 7 MB of RSS and less than 0.5% CPU while active.

## Latency Is a Scheduling Problem

The pipeline is simple to describe: PipeWire/PulseAudio monitor captures the desktop playback as 48 kHz 16-bit stereo PCM, the server broadcasts frames over a WebSocket, and the browser plays them through the Web Audio API with a jitter buffer. Getting from 200 ms to 30-50 ms is all in the scheduling: small buffers, a jitter scheduler that keeps a short queue instead of a big one, and no unnecessary resampling in the middle.

Every millisecond of buffer is a trade: too little and the audio stutters when the network hiccups; too much and you are watching a video with the sound arriving after the actor stops talking. The defaults are tuned for a LAN, where the jitter is small and predictable.

## Theme Sync Without Polling

The part I am proudest of is not the audio. It is the theme.

Omarchy emits a `omarchy-hook theme-set` event whenever the desktop theme changes. SoundThis listens for it and pushes the new palette over the same WebSocket to every connected browser, so the web player, the GTK4 window and the bar widget all change color at the same instant - zero HTTP polling, zero refresh. The screenshots in the repository show the three interfaces cycling through Tokyo Night, Catppuccin Latte, Gruvbox and White together.

It also means the streaming server has a second job: it is an event bus for the desktop's identity. That turned out to be more useful than I expected for a tool that is, technically, about sound.

## The Desktop Integration

The native window is built with GTK4 and Libadwaita, following the architecture of tools like `lan-mouse`: no subprocesses, no embedded browser. It shows a live QR code for the phone, the connected listeners, and a copy/open button for the stream URL. Single-instance window focusing is handled by the app itself.

The Omarchy bar widget (`KeyboardPanel` + `BarIconButton`) shows the broadcast status and the client count; clicking opens a popout, right-clicking toggles sharing. Closing the window stops the stream, unless "Keep streaming in Omarchy bar" is checked - then the widget keeps it alive.

For connectivity, the server speaks HTTP and HTTPS with `rustls`, auto-generating a self-signed X.509 certificate for `localhost` and the LAN IP, because a browser will refuse the microphone-ish APIs on an insecure origin and users should not have to fight certificate warnings to hear audio.

## Configuration and Packaging

Everything is configurable through `~/.config/soundthis/config.toml` (or `--config <path>`): port, bind address, TLS, buffer sizes. On Omarchy it installs with a single command - `omarchy pkg add soundthis` - which registers the desktop entry and the bar widget; `omarchy pkg drop soundthis` removes it all. There is also a standalone tarball per architecture (x86_64 and aarch64) and a `cargo install` path.

## What I Learned

- **A single binary is an architecture decision, not a packaging detail.** Embedding the web client forced a clean interface between the Rust server and the TypeScript player.
- **Latency lives in the buffer strategy.** The codec was never the problem.
- **The theme hook is a feature multiplier.** Ten lines of WebSocket plumbing made the tool feel native on every surface.
- **Web browsers are the best client platform nobody counts.** Zero install, every device, and the Web Audio API is genuinely good.

The project lives at [soundthis](projects-soundthis.html), and the code is at [rodvieirasilva/soundthis](https://github.com/rodvieirasilva/soundthis) - MIT licensed, with a test suite that enforces 80% coverage on both the Rust and TypeScript sides.

## Related Pages

- Project: [SoundThis](projects-soundthis.html)
- The desktop it integrates with: [Customizing Every Screen on Omarchy 4.6](posts-omarchy-4-6-customizing-every-screen.html)
- [My resume](resume.html)
