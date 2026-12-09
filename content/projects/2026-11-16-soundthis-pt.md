---
title: SoundThis
slug: soundthis-pt
date: 2026-11-16
language: pt
translates: projects-soundthis
tags: rust, linux, audio, omarchy
description: Servidor de streaming de áudio em tempo real para Omarchy Linux com baixíssima latência (~30–50ms) via WebSockets e Web Audio API.
extra:
  language: Rust
  repo_url: https://github.com/rodvieirasilva/soundthis
  image: static/projects/soundthis.png
  technologies: ["Rust", "PipeWire", "WebSockets", "Web Audio API", "GTK4", "Vite", "Omarchy"]
  featured: true
---

**SoundThis** captura o áudio do desktop no **Omarchy Linux** (PipeWire / PulseAudio) em tempo real e transmite para qualquer navegador na rede local (smartphones, notebooks, tablets, smart TVs) com latência ultrabaixa (~30–50ms).

## Destaques

- **Performance Nativa em Binário Único:** Escrito em **Rust**, acompanhado por cliente web **Vite**, app desktop nativo **GTK4** e widget para a barra do **Omarchy**.
- **Sincronização de Temas ao Vivo:** Alternância sincronizada de temas entre cliente web, app GTK4 e widget da barra.
- **Zero Instalação no Cliente:** Qualquer dispositivo com navegador moderno na rede local pode ouvir instantaneamente via WebSockets e Web Audio API.
