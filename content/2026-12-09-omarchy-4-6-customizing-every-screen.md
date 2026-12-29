---
language: en
stream: posts
title: "Customizing Every Screen on Omarchy 4.6: Boot, Login, Shutdown & Monitor Toggles"
slug: omarchy-4-6-customizing-every-screen
date: 2026-12-09
extra:
  image: static/posts/covers/posts-omarchy-4-6-customizing-every-screen.png
tags: omarchy, linux, hyprland, quickshell, dotfiles
description: Engineering notes from upgrading an ASUS K501UX to Omarchy 4.6 — overcoming initramfs Quickshell hooks, QML symlink traps, shutdown covers, and cloning the top-bar monitor plugin, now open-sourced in setup-asus.
---

Upgrading my ASUS K501UX laptop to **Omarchy 4.6** brought a cleaner Wayland-native boot and login stack — and immediately broke half of my custom branding and workflow tweaks. Instead of patching files under `/usr/share/omarchy/` (which package updates rightly overwrite), I rebuilt everything using update-safe hooks, wrappers, and cloned Quickshell plugins, audited the entire git history with **Gitleaks**, and open-sourced the full setup in [rodvieirasilva/setup-asus](https://github.com/rodvieirasilva/setup-asus).

Here is a summary of the technical challenges we ran into and how each one was solved.

## 1. Omarchy 4.6 Replaced Plymouth Boot with `omarchy-splash`

In Omarchy 4.6, `/etc/mkinitcpio.conf.d/00-omarchy-hooks.conf` replaced the legacy `plymouth` initramfs hook with `omarchy-splash` (Sway + Quickshell running on Qt Quick's software renderer). Every kernel or Omarchy update rebuilt the Unified Kernel Image (UKI) with Omarchy's stock `Logo.qml`, completely bypassing my custom Plymouth theme.

**Solution:** Added a tiny custom `mkinitcpio` install hook (`/etc/initcpio/install/rj-splash`) enabled via `/etc/mkinitcpio.conf.d/99-rj-splash.conf`. Because it runs after `omarchy-splash`, it drops our `Logo.qml` and 8-bit `logo.png` into the initramfs automatically on every `pacman -Syu` / `omarchy-update-boot-splash` rebuild.

**Subtle gotcha:** Qt's software renderer in the initramfs draws **16-bit RGBA PNGs completely blank**. Converting the calligraphy logo to 8-bit (`magick logo.png -depth 8`) fixed rendering across the initramfs, greeter, and lock screen.

## 2. The `greetd` QML Symlink Trap

For the `greetd` login screen, keeping a directory in `/usr/local/share/rj-splash/ui/` with stock `.qml` files symlinked to `/usr/share/omarchy/default/splash/ui/` looked clever at first — until Qt's QML engine canonicalized the symlinked `greeter.qml` and `Splash.qml` back to `/usr/share/omarchy/default/splash/ui/`, silently loading the stock `Logo.qml` instead of ours.

**Solution:** Copy the stock QML files as real files into `/usr/local/share/rj-splash/ui/` alongside our custom `Logo.qml`, and point `/etc/greetd/rj-greeter.lua` at it.

## 3. Eliminating the Last Two Logo Flashes (Shutdown & Startup Cover)

Even after fixing Limine, the boot/LUKS splash, and `greetd`, two unexpected Omarchy logos remained:

- **Logout / Shutdown square icon:** Omarchy 4.6 introduced `ShutdownCover.qml`, which fades the desktop into `/var/lib/omarchy/login/shutdown.png` (an auto-generated 180×180 Omarchy square icon) on `#000000` before handing off to Plymouth. Replacing both `/var/lib/omarchy/login/shutdown.png` and `/usr/share/plymouth/themes/rj/shutdown.png` with an 8-bit 800×240 logo composited on `#000000` made the handoff completely seamless.
- **The ~0.4s startup cover flash:** Right after login, `omarchy-launch-shell` launches `/usr/share/omarchy/shell/startup-cover.qml` while the shell loads. Rather than editing `/usr/share/omarchy/`, I added a lightweight wrapper at `/usr/local/bin/omarchy-launch-shell` (with `/usr/local/bin` prepended in `~/.config/hypr/autostart.lua`) that redirects only `startup-cover.qml` to our copy while inheriting every future upstream change to `/usr/bin/omarchy-launch-shell`.
- **Centered Limine wallpaper:** Re-centered `/boot/rj-limine.png` (`1920×1080` on `#1a1b26`) so the logo stays anchored in the middle of the screen from bootloader through desktop reveal.

## 4. Bringing Back Monitor On/Off Toggles in the Top Bar

Omarchy 4.6's redesigned `omarchy.monitor` panel is sleek, but it removed the quick toggle for disabling a second display.

**Solution:** Used `omarchy plugin clone omarchy.monitor` to create `rvs.monitor`, then added:

1. A **`DISPLAYS` toggle row** at the top of the panel showing every connected monitor (`Laptop · On`, `24P1W1 · Off/On`), with full keyboard (`j/k`/`h/l`/Enter) and mouse support.
2. A **"Disable display"** action in the Layout map's right-click menu right below the rotation options.
3. A helper script (`toggle-monitor.sh`) that delegates built-in laptop panels to `omarchy-hyprland-monitor-internal toggle`, manages external monitors via Omarchy's `~/.local/state/omarchy/toggles/hypr/` state files (preserving saved resolution, scale, and layout on re-enable), and refuses to disable the last active display.

## 5. Lock Screen and Idle Screensaver

Two more Omarchy surfaces got the same treatment. The lock screen (`omarchy.lock`) was cloned like the monitor plugin, with the RJ logo replacing the stock mark. The idle screensaver art is generated from the same logo, so the branding survives the whole idle → lock → shutdown chain instead of stopping at the desktop.

The principle is always the same: clone the upstream component, keep the clone in user space, and never edit `/usr/share/omarchy/`.

## 6. Daily-Driver Polish & Going Public Safely

Rounding out the provisioning script:

- Switched `lan-mouse` to the Wayland layer-shell capture backend (manual on-demand start).
- Configured personal `rclone` Google Drive OAuth credentials strictly from local untracked files (`.credentials`, `.smbcredentials`, `.client_secret.apps.googleusercontent.json`).
- Disabled Remmina's tray applet autostart (`disable_tray_icon=true` and removing `~/.config/autostart/remmina-applet.desktop`).
- Ran `gitleaks detect --log-opts="--all"` across every commit in the repository history (0 leaks) and automated checks in `tests/test_setup.sh` (40 passing checks) before making [rodvieirasilva/setup-asus](https://github.com/rodvieirasilva/setup-asus) public.

## Related Pages

- Project: [Setup ASUS](projects-setup-asus.html)
- Audio pairing with `lan-mouse` on the same desk: [One Headset for Two Laptops: Pairing SoundThis and lan-mouse Every Day](posts-soundthis-desktop-audio-streaming.html) ([SoundThis](projects-soundthis.html))
- The fan-control plugin from the top bar: [omarchy-asus-fan](projects-omarchy-asus-fan.html)
- [My resume](resume.html)
