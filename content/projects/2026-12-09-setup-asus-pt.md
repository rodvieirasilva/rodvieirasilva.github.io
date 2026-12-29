---
title: setup-asus
slug: setup-asus-pt
date: 2026-12-03
language: pt
translates: projects-setup-asus
tags: linux, omarchy, hyprland, quickshell, dotfiles, bash
description: Scripts de provisionamento reprodutíveis, dotfiles, plugins Quickshell customizados, políticas de hardware e branding completo para Omarchy 4.6 no ASUS K501UX.
extra:
  language: Shell / QML
  repo_url: https://github.com/rodvieirasilva/setup-asus
  image: static/projects/setup-asus.png
  technologies: ["Bash", "Omarchy 4.6", "Hyprland", "Quickshell / QML", "systemd", "mkinitcpio", "Limine", "rclone", "Gitleaks"]
  featured: false
---

**setup-asus** é uma suíte idempotente de provisionamento, dotfiles e políticas de sistema para rodar **Omarchy Linux 4.6** (Arch Linux + Hyprland + Quickshell) em um notebook **ASUS K501UX** — transformando uma instalação limpa em uma estação de trabalho completa com um único `./setup-asus.sh`.

## Destaques

- **Hyprland, Teclado e Energia:** Layout US-Internacional com dead keys e `' + c` → `ç` / `Ç` via `~/.XCompose` e Fcitx5 (`keyboard-us-intl`), atalhos customizados em Lua, gestos de 3 dedos no touchpad, tampa fechada sem suspender (`systemd-logind`), hibernação desativada, perfil AC `performance` e modo stay-awake.
- **Omarchy Shell e Plugins Quickshell Customizados:**
  - **`rvs.monitor`** (clone de `omarchy.monitor`): devolve o toggle individual de monitores no topo do painel (`DISPLAYS`) e a opção **Disable display** no clique direito do mapa de layout, usando `omarchy-hyprland-monitor-internal` e arquivos de estado do Hyprland (com trava de segurança para nunca desativar a última tela ativa).
  - **`rvs.asus-fan`** ([`omarchy-asus-fan`](https://github.com/rodvieirasilva/omarchy-asus-fan)) + regra udev (`99-asus-fan-pwm.rules`): libera controle de `pwm1_enable` (`asus-nb-wmi`) sem senha para o grupo `wheel` (`0` = Velocidade Máxima, `2` = Automático da BIOS).
  - **`rvs.lock`** (clone de `omarchy.lock`) e layout personalizado da barra em `shell.json` (`dc.ai-usage`, [SoundThis](projects-soundthis-pt.html), Google Drive, clima e relógios mundiais).
- **Branding Completo e à Prova de Atualizações (Omarchy 4.6):** Tema caligráfico azul `R ♥ J` em todas as etapas sem tocar em `/usr/share/omarchy/` — bootloader Limine centralizado (`5s`, fundo transparente), hook `rj-splash` no `mkinitcpio` para o `omarchy-splash` de boot/LUKS (PNG 8 bits para o renderizador por software do Qt), wrapper do `greetd` (`/usr/local/share/rj-splash/ui/` com cópias reais dos QMLs), wrapper `/usr/local/bin/omarchy-launch-shell` para o `startup-cover.qml`, tela de bloqueio, screensaver ASCII e `shutdown.png` de 8 bits para `ShutdownCover.qml` + Plymouth.
- **Armazenamento, Rede e Periféricos:**
  - **Montagem automática do NAS Ryzen via SMB** (`~/NAS`) com `mount-nas.sh`, serviço + timer `systemd` com retry de rede e credenciais no GNOME Keyring para acesso sem senha no Flea/GVFS.
  - **Google Drive com `rclone`:** injeta credenciais OAuth pessoais (`client_id`/`client_secret`) a partir de JSON local fora do git e configura cache de diretórios (`8760h`).
  - **Periféricos e Serviços:** `lan-mouse` via Wayland layer-shell (sob demanda) com regras UFW, impressora de rede Canon PIXMA G3010 (IPP Everywhere + driver oficial `cnijfilter2-g3010` para fotos) e scanner WSD/AirScan, `PhoneCam` (`v4l2loopback` com regra sudoers sem senha), OpenSSH (`PermitRootLogin no`, UFW com rate-limit em `22/tcp`), perfis RDP do Remmina (autostart de bandeja desativado) e symlink CLI para `zed`.
- **Segurança e Verificação Automatizada:** Exigência explícita de arquivos locais de credenciais fora do git (`.credentials`, `.smbcredentials`, `.client_secret.apps.googleusercontent.json`), logs persistentes com timestamp (`~/.local/state/setup-asus/setup-asus.log`), suíte com 40 verificações (`tests/test_setup.sh`), GitHub Actions CI e varredura **Gitleaks** em todo o histórico.

## Artigo Relacionado

- [Personalizando Cada Tela no Omarchy 4.6: Boot, Login, Desligamento e Toggle de Monitores](posts-omarchy-4-6-personalizando-cada-tela.html)
- [Um Fone Para Dois Notebooks: Como Uso o SoundThis com o lan-mouse Todo Dia](posts-soundthis-streaming-de-audio-rust.html) — combinando `lan-mouse` e [SoundThis](projects-soundthis-pt.html) na minha mesa com dois notebooks.
- [Como Troquei o Streaming Pago na Alexa por um Servidor Rust de 11 MB no Meu Homelab](posts-alexa-musica-youtube-homelab-rust.html) — rodando o [rj-home-skill](projects-rj-home-skill-pt.html) neste notebook ASUS.
