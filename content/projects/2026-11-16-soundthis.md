---
title: SoundThis
slug: soundthis
date: 2026-11-16
tags: rust, linux, audio, omarchy
description: Real-time desktop audio streaming server for Omarchy Linux with ultra-low latency (~30–50ms) over WebSockets and Web Audio API.
extra:
  language: Rust
  repo_url: https://github.com/rodvieirasilva/soundthis
  image: static/projects/soundthis.png
  technologies: ["Rust", "PipeWire", "WebSockets", "Web Audio API", "GTK4", "Vite", "Omarchy"]
  featured: true
---

**SoundThis** captures desktop audio playback on **Omarchy Linux** (PipeWire / PulseAudio) in real time and streams it to any browser on your local network (smartphones, laptops, tablets, smart TVs) with ultra-low latency (~30–50ms).

## Highlights

- **Single-Binary Native Performance:** Written in **Rust** paired with a **Vite** web client, native **GTK4** desktop app, and an **Omarchy** bar widget.
- **Live Theme Synchronization:** Synchronizes theme switching across the Web Client, GTK4 Desktop App, and Omarchy Bar Widget in real time.
- **Zero Client Install:** Any device with a modern browser on the LAN can listen immediately via WebSockets and the Web Audio API.
