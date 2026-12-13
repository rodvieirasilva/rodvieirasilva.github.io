---
language: en
stream: posts
title: "PhoneCam: Turning an Android Phone into a Linux Webcam in Rust"
slug: phonecam-virtual-webcam-rust
date: 2026-12-13
extra:
  image: static/posts/covers/posts-phonecam-virtual-webcam-rust.png
tags: rust, linux, android, scrcpy, v4l2loopback, gtk4, omarchy
description: How I built PhoneCam - a Rust device manager for Omarchy Linux that turns an Android phone into /dev/video10 via scrcpy and v4l2loopback, with a GTK4 window, a TUI, clean teardown and one-time root setup.
---

My phone has a better camera than my laptop. For a while I used it as a webcam the folk way: plug it in, find the right `scrcpy` flags, hope the `v4l2loopback` module was loaded with the right options, and remember which of the twenty `/dev/video*` devices was the fake one. It worked until it didn't - usually in the middle of a call, when a stale module or a leftover process held the device.

So I wrote **PhoneCam**: a Rust device manager for Omarchy Linux that turns an Android phone into a proper virtual webcam at `/dev/video10`, with a GTK4/Libadwaita window, a terminal dashboard, and a runtime that never asks for a password. It is open source at [rodvieirasilva/phonecam](https://github.com/rodvieirasilva/phonecam).

## The Pipeline

The architecture is three layers:

1. **Capture** - `scrcpy` in camera mode reads the phone's camera over USB or wireless ADB.
2. **Sink** - the frames go into the `v4l2loopback` kernel module, exposed as `/dev/video10`.
3. **Control** - my Rust core owns the lifecycle: load or detach the module, start and stop the subprocesses, run ADB diagnostics, apply transforms.

Every app - OBS, Discord, Zoom, Google Meet, Chromium, Firefox - sees a normal UVC camera. Nothing in the app knows the frames came from a phone.

## One-Time Root, Zero Runtime Root

The hard part of a webcam tool is not the video. It is the system state.

Loading a kernel module, setting its options, chmod-ing the device and adding udev rules all need privileges - once. So `phonecam install` does the root work at install time and then gets out of the way:

- `/etc/modules-load.d/v4l2loopback.conf` loads the module at boot
- `/etc/modprobe.d/v4l2loopback.conf` sets `exclusive_caps=1`, so apps recognize `/dev/video10` as a real capture device instead of a generic video node
- `/etc/udev/rules.d/99-v4l2loopback.rules` gives `MODE="0666"` and the `video` group
- a narrowly scoped `/etc/sudoers.d/phonecam-v4l2loopback` allows exactly `modprobe v4l2loopback`, `rmmod v4l2loopback` and `chmod 666 /dev/video*` - nothing else

After that, `phonecam` runs as an unprivileged user and never prompts for a password. The install also detects `$SUDO_USER` and fixes ownership of the user's config and binary, because `sudo` should not leave root-owned files in your home.

## The Lifecycle Is the Product

The feature I care most about is the boring one: **clean teardown**.

A virtual camera that survives a crash is a curse - the next launch finds a duplicate device, the clients keep reading stale frames, and you end up rebooting. PhoneCam releases the hardware on every termination path: `SIGINT`, `SIGTERM`, `SIGHUP`, window close and TUI exit. It detaches `/dev/video10`, kills the streaming subprocesses (`scrcpy`, `ffmpeg`, `mpv`) and leaves no duplicate behind.

A `flock` on `$XDG_RUNTIME_DIR/phonecam.lock` enforces a single instance. Launching it again focuses the running window on Hyprland and exits cleanly with code 1, instead of corrupting the device or colliding on the IPC port.

The GUI and the TUI talk to the Rust core through a local REST IPC, so both front ends drive the same state machine - the TUI is not a second implementation.

## Resilience

Phones disconnect. Wi-Fi drops. The interesting engineering is what happens next:

- **Wireless ADB** with `IP:PORT`, plus a one-click "Enable USB TCP/IP" that switches a USB phone to port 5555 before you unplug it.
- **Standby frames:** if the phone drops, background frames keep feeding `/dev/video10` so OBS, Discord or Zoom do not crash on a dead device, and the stream re-attaches automatically when the phone comes back.
- **Detection:** brand, model, Android version and live battery level, with clear guidance when the phone is offline or waiting for the USB debugging authorization.
- **Camera selection:** rear/front buttons synchronize with the lens dropdown (wide, ultrawide, telephoto), and the command line avoids `scrcpy`'s `Cannot specify both --camera-id and --camera-facing` conflict.
- **Crop modes:** full sensor, 16:9, 4:3, a 1:1 square for avatar streams, or a pixel-perfect custom center cut (`--crop=1920:1080:0:0`).
- **Transforms:** horizontal mirror for selfie orientation, 180° flip for upside-down tripods, and a real-time negative filter in `ffmpeg`.

The window also syncs with the Omarchy theme and live accent color from `~/.local/state/omarchy/current/theme/colors.toml`, which is the kind of detail that makes a tool feel native instead of bolted on.

## Testing a Camera Without a Camera

CI has no phone and no camera, so the tests have to be creative:

- **Resource budgets:** every run is continuously tested for RSS under 25 MB (threshold 50 MB), zero memory drift and CPU under 2% (threshold 35%) - a webcam manager should be invisible in `htop`.
- **OCR stream verification:** a high-contrast test pattern is rendered, streamed through the pipeline, captured back and read with `tesseract` - if the OCR sees the pattern, frames really flowed through `/dev/video10`.
- **Browser capture E2E:** a headless Chromium/Brave page does a real WebRTC device capture, proving the virtual camera is usable by a browser, not just present.
- **Reconnect tests** kill the phone connection mid-stream and assert the standby and re-attach behavior.

## What I Learned

- **Privilege should be a setup step, not a runtime tax.** The sudoers entry is narrow because it is boring to get right once and painful to get wrong forever.
- **Teardown is a feature.** Signal handling and idempotent detach are what make the tool trustworthy.
- **Test the pixels, not the process list.** OCR and browser capture prove the pipeline end to end; checking that `scrcpy` is running proves nothing.
- **The TUI is not a toy.** On a headless or remote machine it is the fastest way to attach a camera.

The project is on the [PhoneCam project page](projects-phonecam.html), and the binary ships for x86_64 and aarch64 with a GTK4 desktop entry and a `mise` task for every step.

## Related Pages

- Project: [PhoneCam](projects-phonecam.html)
- The desktop it targets: [Customizing Every Screen on Omarchy 4.6](posts-omarchy-4-6-customizing-every-screen.html)
- Another Rust tool for the same desktop: [SoundThis](posts-soundthis-desktop-audio-streaming.html)
- [My resume](resume.html)
