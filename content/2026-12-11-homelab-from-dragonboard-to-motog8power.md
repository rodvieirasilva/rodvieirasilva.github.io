---
language: en
stream: posts
title: "From DragonBoard to Moto G8 Power: A New Home for the Homelab"
slug: homelab-from-dragonboard-to-motog8power
date: 2026-12-11
extra:
  image: static/posts/covers/posts-homelab-from-dragonboard-to-motog8power.png
tags: homelab, android, termux, magisk, dns, adguard-home, caddy, rust, whatsapp, telegram, mcp
description: Moving the homelab's always-on services from a DragonBoard running Technitium DNS to a rooted Moto G8 Power running AdGuard Home, Caddy, SSH and messaging APIs - all deployed as code.
---

The homelab has changed houses before, but this time it moved into something the size of a hand: a rooted **Moto G8 Power** is now the always-on home server - DNS, DHCP, reverse proxy, SSH and the messaging APIs - while the heavy lifting stays on the Ryzen machine.

## Where we came from

For a long time the small, always-on services lived on a **DragonBoard** - an ARM single-board computer running Debian. It hosted **Technitium DNS Server** as the name server for our local zones (`local` and `home.arpa`), where every homelab service got a name: `traefik`, `portainer`, `jellyfin`, the *arr stack, `immich`, `n8n` and many more, all pointing at the Ryzen box that actually runs them in Docker.

It worked, but it was another computer to feed and patch: another power brick, another SD card that can die, another Debian to upgrade. And a phone has one thing a Raspberry-style board does not - a battery. With 4 GB of RAM, 64 GB of storage and a 5000 mAh battery, the Moto G8 Power is effectively a tiny server with a built-in UPS.

## The phone as a server

The device is a `moto g(8) power` (codename `sofiar`) on Android 11, rooted with **Magisk** and running **Termux** as the Linux userland. No custom ROM, no Linux chroot for the core services - just Android's own kernel and userland, driven from a shell over SSH.

## What the first version does

- **adb over Wi-Fi on a fixed port** - wireless debugging ports are random and change on every boot, so a Magisk boot script pins adbd to `5555`.
- **SSH the proper way** - a root `sshd` running from `/data/adb` (so it works even before the phone is unlocked, with its own patched OpenSSH binaries), plus Termux's `sshd` on `8022` for the app user. Key and password auth, both on port 22 and 8022.
- **DNS and DHCP** - **AdGuard Home** on the default DNS port `53`, with DNS-over-HTTPS upstreams (Cloudflare and Google), DNSSEC, and local rewrites such as `local`/`home.arpa` for the main host and `dns.home.arpa` for the phone itself. When the router's DHCP turned out not to accept a custom DNS server, the phone took the DHCP role too - with all the old reservations preserved, so no device changed IP.
- **Reverse proxy** - **Caddy** on ports `80` and `443` with its internal CA: `dns.home.arpa` for the AdGuard UI, `caddy.home.arpa` for Caddy's admin API, `proxy.home.arpa` for the main proxy host, and `waha.home.arpa` plus `telegram.home.arpa` for the messaging services.
- **Messaging APIs** - **waxum**, a Rust WhatsApp API gateway (sessions, messages, webhooks) cross-compiled for Android, and **telegram-mcp**, a Telegram MCP server the coding agents can talk to.
- **Debloat** - unnecessary Motorola and Google apps disabled (reversibly) with `pm disable-user`.

## The setup as code

Everything on the phone is reproducible from `setup-motog8power`: one `mise` task per concern (`connect`, `adb-port`, `ssh`, `dns-install`, `dns-config`, `dhcp-config`, `caddy-install`, `glance`, `waxum-build`, `waxum-install`, `tailscale`, ...), shell scripts under `scripts/setup`, and documentation generated from the device itself - `mise run info` writes `docs/device-info.md` from the phone.

The device details are recorded too: a Moto G8 Power (Snapdragon 665, six cores, 4 GB of RAM, 49 GB on `/data`). Configuration lives as code (`caddy/`, `dns-rewrites.conf`, `debloat.conf`, `dhcp-reservations.example.txt`), while the real DHCP reservations and MAC lists stay in a gitignored `.local` file. That last detail matters when the repository is public and the addresses are not.

## Cross-compiling Rust for Android

The interesting part: Android uses **bionic** libc, while the published Linux binaries are linked against glibc - they simply don't run. Two routes worked from the x86_64 workstation:

1. **Static musl via Zig** - `aarch64-unknown-linux-musl`, using Zig as the C compiler, archiver and linker. A fully static binary runs on Android without touching bionic at all.
2. **Android NDK** - `aarch64-linux-android` with the NDK's clang as linker, which is faster (about 11 minutes versus 21 on a 4-core machine) and produces a regular PIE binary.

Both builds of waxum were tested on the device, and the Android build support went upstream as a pull request to the waxum project.

## Lessons learned

- Android's encrypted storage is locked until the first unlock - services that must run before that have to live in `/data/adb` (Magisk's private space), not in Termux's home.
- Termux is not a normal Linux distribution: there is no `/usr/bin/env`, no writable `/tmp`, and npm-installed tools often need their shebangs fixed.
- Static binaries are the great equalizer: musl arm64 builds just run on Android.
- Anything listening below port 1024 (DNS on 53, web on 80/443) needs root - which a rooted phone has.
- Battery optimization must be disabled for Termux, or the OS kills your server while it sleeps.

## What's next

The first version is running with everything listed above surviving a full reboot - adb, SSH, DNS, DoH, DHCP and Caddy come back on their own. Next steps: move more services off the always-on machines, add monitoring and backups, and keep the whole setup reproducible - it all lives as code in [setup-motog8power](https://github.com/rodvieirasilva/setup-motog8power).

The short version of this build is on the [HomeLab: Moto G8 Power home server](projects-homelab-motog8power.html) project page.
