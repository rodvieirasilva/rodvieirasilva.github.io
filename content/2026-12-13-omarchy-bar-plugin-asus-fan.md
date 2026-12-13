---
language: en
stream: posts
title: "Writing an Omarchy Bar Widget: CPU Temperature and Fan Control in QML"
slug: omarchy-bar-plugin-asus-fan
date: 2026-12-13
extra:
  image: static/posts/covers/posts-omarchy-bar-plugin-asus-fan.png
tags: omarchy, quickshell, qml, asus, linux
description: How the omarchy-asus-fan widget reads hwmon sensors, toggles the ASUS fan between full speed and BIOS auto, and stays inside the right privilege boundary - a small tour of writing for the Omarchy bar.
---

The Omarchy bar is Quickshell: a QML shell where every widget is a small QML component with a manifest. My ASUS K501UX has a hot-running i7 and a fan that the BIOS controls conservatively, so I wrote **omarchy-asus-fan** - a bar widget that shows CPU temperature and fan RPM, and toggles the fan between BIOS auto and full speed with one click.

It is a small plugin, but it is a complete example of the genre: reading kernel sensors, crossing a privilege boundary correctly, and designing a widget that is readable at a glance.

## Reading the Sensors

Linux exposes hardware sensors through `/sys/class/hwmon/hwmon*/`. The tricky part is that the numbers are not stable - `hwmon0` on one boot is `hwmon3` on the next - so you look up by the `name` file, not by the path:

- `coretemp` (Intel) or `k10temp` (AMD) - the CPU temperature lives in `temp1_input`, in millidegrees
- `asus` - the ASUS laptop driver (`asus-nb-wmi`) exposes `fan1_input` (RPM) and `pwm1_enable` (0 = full speed, 2 = BIOS auto)

The widget runs a tiny bash command every two seconds, parses the pipe-separated output back in QML and keeps the readings in properties. Two seconds is a deliberate compromise: fast enough to feel live, slow enough to be invisible in a process list.

## The Privilege Boundary

Writing to `pwm1_enable` needs root - but the widget should not. The right answer is a udev rule that grants the `wheel` group write access to that one file:

```
# /etc/udev/rules.d/99-asus-fan-pwm.rules
ACTION=="add|change", SUBSYSTEM=="hwmon", DRIVERS=="asus-nb-wmi", RUN+="/bin/sh -c 'chgrp wheel /sys$devpath/pwm1_enable && chmod 664 /sys$devpath/pwm1_enable'"
```

The plugin installs nothing privileged itself; it just documents the rule. Clicking the widget then writes `0` or `2` to the file as your user. No sudo, no password prompt, no setuid helper - the kernel's own permission model, scoped to one attribute.

(This is the same discipline as the PhoneCam setup: privilege is a one-time system configuration, never a runtime tax.)

## Designing for Glanceability

A bar widget has maybe 60 pixels of width, so every choice is about what to drop:

- **The display is `MAX · 72°C` or `1.2k · 61°C`** - fan state first, because that is what changes, then temperature.
- **Color encodes urgency:** normal foreground below 70°C, orange at 70°C, red when the fan is at full speed or the CPU is above 85°C.
- **The tooltip carries the details:** mode, exact RPM, temperature and what a click will do.
- **One click toggles**, and the icon color animates over 180 ms so the change is visible without being noisy.

The plugin never touches `powerprofilesctl` - the fan mode and the power profile are different concerns, and a widget that silently changes both would be a bad citizen.

## Installing It

Omarchy has a plugin workflow built in:

```bash
omarchy plugin add https://github.com/rodvieirasilva/omarchy-asus-fan --enable
omarchy bar put rvs.asus-fan --before omarchy.power
```

The manifest names the widget `rvs.asus-fan`, and `bar put` places it in the bar next to the power widget. The repository also carries CI for secrets scanning and a `.mise.toml` for tooling - a plugin is still a project and deserves the same gates as one.

## What I Learned

- **hwmon is a filesystem, not an API.** Look up devices by name and handle the fact that nothing is where you left it.
- **Privilege belongs in udev, not in the app.** One scoped rule beats a password prompt on every click.
- **A bar widget is a design exercise.** If the number is not readable in half a second, it does not belong in the bar.
- **The Omarchy plugin model is pleasant.** Clone a built-in widget, change the manifest name, keep your copy in user space, and let `omarchy` update the rest.

The plugin is on the [omarchy-asus-fan project page](projects-omarchy-asus-fan.html), and it pairs with the rest of my laptop setup in [setup-asus](https://github.com/rodvieirasilva/setup-asus).

## Related Pages

- Project: [omarchy-asus-fan](projects-omarchy-asus-fan.html)
- The full laptop setup: [Customizing Every Screen on Omarchy 4.6](posts-omarchy-4-6-customizing-every-screen.html)
- [My resume](resume.html)
