---
title: omarchy-asus-fan
slug: omarchy-asus-fan-pt
date: 2026-11-28
language: pt
translates: projects-omarchy-asus-fan
tags: qml, linux, omarchy, hardware
description: Widget leve para a barra do Omarchy em notebooks ASUS exibindo temperatura da CPU e controle de ventoinha via asus-nb-wmi.
extra:
  language: QML
  repo_url: https://github.com/rodvieirasilva/omarchy-asus-fan
  technologies: ["QML", "Quickshell", "Omarchy", "Linux hwmon", "udev"]
  featured: false
---

**omarchy-asus-fan** é um widget leve em **Quickshell / QML** para a barra do **Omarchy Linux** desenvolvido para notebooks ASUS (`asus-nb-wmi`).

## Destaques

- Exibe a temperatura da CPU em tempo real e o estado atual da ventoinha diretamente na barra.
- Um clique alterna `pwm1_enable` entre `0` (velocidade máxima) e `2` (automático da BIOS) sem interferir no `powerprofilesctl`.

## Artigo Relacionado

- [Escrevendo um Widget para a Barra do Omarchy: Temperatura e Ventoinha em QML](posts-plugin-omarchy-barra-asus-fan.html)
