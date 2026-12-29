---
language: en
title: setup-asus
slug: setup-asus
date: 2026-12-03
tags: linux, omarchy, hyprland, quickshell, dotfiles, bash
description: Reproducible provisioning scripts, dotfiles, custom Quickshell plugins, hardware policies, and update-safe Omarchy 4.6 boot/login/shutdown branding for the ASUS K501UX.
extra:
  language: Shell / QML
  repo_url: https://github.com/rodvieirasilva/setup-asus
  image: static/projects/setup-asus.png
  technologies: ["Bash", "Omarchy 4.6", "Hyprland", "Quickshell / QML", "systemd", "mkinitcpio", "Limine", "rclone", "Gitleaks"]
  featured: false
---

**setup-asus** is an idempotent provisioning suite, dotfile repository, and hardware policy bundle for running **Omarchy Linux 4.6** (Arch Linux + Hyprland + Quickshell) on an **ASUS K501UX** laptop — turning a fresh install into a fully configured daily-driver workstation with a single `./setup-asus.sh` run.

## Highlights

- **Hyprland, Input & Power Policies:** US-International dead keys with `' + c` → `ç` / `Ç` via `~/.XCompose` and Fcitx5 (`keyboard-us-intl`), custom Hyprland Lua keybindings and 3-finger touchpad gestures, clamshell lid-close ignore (`systemd-logind`), hibernation masked, `performance` AC power profile, and stay-awake idle configuration.
- **Custom Omarchy Shell & Quickshell Plugins:**
  - **`rvs.monitor`** (cloned from `omarchy.monitor`): restores per-display on/off toggles at the top of the Display panel (`DISPLAYS`) plus a **Disable display** right-click action on the Layout map, backed by `omarchy-hyprland-monitor-internal` and Hyprland toggle state files (with a safety guard against disabling the last active screen).
  - **`rvs.asus-fan`** ([`omarchy-asus-fan`](https://github.com/rodvieirasilva/omarchy-asus-fan)) + udev rule (`99-asus-fan-pwm.rules`): grants `wheel` passwordless control over `asus-nb-wmi` `pwm1_enable` (`0` = Full Speed, `2` = BIOS Auto).
  - **`rvs.lock`** (cloned from `omarchy.lock`) and curated top-bar `shell.json` layout (`dc.ai-usage`, [SoundThis](projects-soundthis.html), Google Drive, weather, world clock).
- **End-to-End Update-Safe Branding (Omarchy 4.6):** Centered blue `R ♥ J` calligraphy theme across every stage without ever modifying `/usr/share/omarchy/` — Limine bootloader (`5s` timeout, transparent terminal backdrop), `rj-splash` `mkinitcpio` hook for `omarchy-splash` boot/LUKS unlock (8-bit PNG for Qt's software renderer), `greetd` login wrapper (`/usr/local/share/rj-splash/ui/` with real QML copies), `/usr/local/bin/omarchy-launch-shell` wrapper for seamless `startup-cover.qml`, lock screen, ASCII screensaver, and 8-bit `shutdown.png` for `ShutdownCover.qml` + Plymouth.
- **Storage, Networking & Peripherals:**
  - **Ryzen NAS SMB auto-mount** (`~/NAS`) via `mount-nas.sh`, `systemd` user service + retry timer, and GNOME Keyring registration for passwordless Flea/GVFS access.
  - **Google Drive via `rclone`**: injects personal OAuth `client_id` / `client_secret` from local untracked JSON and configures `8760h` directory caching.
  - **Peripherals & Services:** `lan-mouse` Wayland layer-shell KVM sharing (manual on-demand start) with UFW rules, Canon PIXMA G3010 network printer (IPP Everywhere + official `cnijfilter2-g3010` photo queue) and WSD/AirScan scanner, `PhoneCam` (`v4l2loopback` virtual webcam with passwordless sudoers rule), OpenSSH (`PermitRootLogin no`, UFW rate-limited `22/tcp`), Remmina RDP profiles (tray autostart disabled), and `zed` CLI symlinks.
- **Security & Automated Verification:** Strict requirement for local untracked credential files (`.credentials`, `.smbcredentials`, `.client_secret.apps.googleusercontent.json`), timestamped persistent logs (`~/.local/state/setup-asus/setup-asus.log`), a 40-check test suite (`tests/test_setup.sh`), GitHub Actions CI, and full-history **Gitleaks** secret scanning.

## Related Writing

- [Customizing Every Screen on Omarchy 4.6: Boot, Login, Shutdown & Monitor Toggles](posts-omarchy-4-6-customizing-every-screen.html)
- [One Headset for Two Laptops: Pairing SoundThis and lan-mouse Every Day](posts-soundthis-desktop-audio-streaming.html) — pairing `lan-mouse` with [SoundThis](projects-soundthis.html) across my multi-laptop desk.
- [How I Replaced Paid Music Streaming on Alexa with an 11 MB Rust Server in My Homelab](posts-alexa-youtube-music-homelab-rust.html) — running [rj-home-skill](projects-rj-home-skill.html) on this ASUS workstation.
