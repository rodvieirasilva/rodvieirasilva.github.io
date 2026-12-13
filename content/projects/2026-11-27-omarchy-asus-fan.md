---
language: en
title: omarchy-asus-fan
slug: omarchy-asus-fan
date: 2026-11-28
tags: qml, linux, omarchy, hardware
description: Lightweight Omarchy bar widget for ASUS laptops displaying live CPU temperature and one-click fan control via asus-nb-wmi.
extra:
  language: QML
  repo_url: https://github.com/rodvieirasilva/omarchy-asus-fan
  technologies: ["QML", "Quickshell", "Omarchy", "Linux hwmon", "udev"]
  featured: false
---

**omarchy-asus-fan** is a lightweight **Quickshell / QML** bar widget for **Omarchy Linux** tailored to ASUS laptops (`asus-nb-wmi`).

## Highlights

- Displays live CPU temperature and current fan state directly in the Omarchy status bar.
- Single click toggles `pwm1_enable` between `0` (Full Speed) and `2` (BIOS Auto) without interfering with `powerprofilesctl`.
- Installable directly via `omarchy plugin add https://github.com/rodvieirasilva/omarchy-asus-fan --enable`.

## Related Post

- [Writing an Omarchy Bar Widget: CPU Temperature and Fan Control in QML](posts-omarchy-bar-plugin-asus-fan.html)
