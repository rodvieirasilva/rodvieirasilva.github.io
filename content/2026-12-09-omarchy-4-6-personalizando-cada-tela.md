---
language: pt
stream: posts
title: "Personalizando Cada Tela no Omarchy 4.6: Boot, Login, Desligamento e Toggle de Monitores"
slug: omarchy-4-6-personalizando-cada-tela
date: 2026-12-09
extra:
  image: static/posts/covers/posts-omarchy-4-6-personalizando-cada-tela.png
translates: posts-omarchy-4-6-customizing-every-screen
tags: omarchy, linux, hyprland, quickshell, dotfiles
description: Notas técnicas da atualização do ASUS K501UX para o Omarchy 4.6 — hooks do initramfs com Quickshell, armadilhas de symlinks em QML, telas de shutdown/startup e clone do plugin de monitores, agora open-source no setup-asus.
---

Atualizar meu notebook ASUS K501UX para o **Omarchy 4.6** trouxe um fluxo de boot e login nativo em Wayland muito mais limpo — e quebrou metade das minhas personalizações no processo. Em vez de editar arquivos dentro de `/usr/share/omarchy/` (que são sobrescritos em atualizações), reconstruí tudo usando hooks, wrappers e plugins clonados do Quickshell, auditei todo o histórico git com **Gitleaks** e tornei o repositório [rodvieirasilva/setup-asus](https://github.com/rodvieirasilva/setup-asus) público.

Abaixo está um resumo dos principais desafios técnicos e como cada um foi resolvido.

## 1. O Omarchy 4.6 substituiu o Plymouth no boot pelo `omarchy-splash`

No Omarchy 4.6, `/etc/mkinitcpio.conf.d/00-omarchy-hooks.conf` substituiu o hook `plymouth` no initramfs pelo `omarchy-splash` (Sway + Quickshell rodando no renderizador de software do Qt Quick). A cada atualização de kernel ou do Omarchy, a UKI era reconstruída com o `Logo.qml` padrão, ignorando o tema customizado do Plymouth.

**Solução:** Criei um hook leve do `mkinitcpio` (`/etc/initcpio/install/rj-splash`) habilitado via `/etc/mkinitcpio.conf.d/99-rj-splash.conf`. Como ele roda depois do `omarchy-splash`, injeta automaticamente o meu `Logo.qml` e o `logo.png` de 8 bits no initramfs a cada atualização (`pacman -Syu` / `omarchy-update-boot-splash`).

**Detalhe sutil:** O renderizador por software do Qt no initramfs desenha **PNGs RGBA de 16 bits totalmente em branco**. Converter o logo para 8 bits (`magick logo.png -depth 8`) resolveu a renderização no initramfs, no greeter e na tela de bloqueio.

## 2. A armadilha dos symlinks QML no `greetd`

Para a tela de login do `greetd`, manter `/usr/local/share/rj-splash/ui/` com os arquivos `.qml` padrão como symlinks para `/usr/share/omarchy/default/splash/ui/` parecia elegante — até a engine QML do Qt resolver o caminho real de `greeter.qml` e `Splash.qml` de volta para `/usr/share/omarchy/default/splash/ui/`, carregando silenciosamente o `Logo.qml` original.

**Solução:** Copiar os arquivos QML padrão como arquivos reais em `/usr/local/share/rj-splash/ui/` ao lado do meu `Logo.qml`, apontando o `/etc/greetd/rj-greeter.lua` para esse diretório.

## 3. Eliminando os dois últimos flashes de logo (Shutdown e Startup Cover)

Mesmo após ajustar Limine, boot/LUKS e `greetd`, ainda restavam dois logos do Omarchy:

- **Ícone quadrado no logout/desligamento:** O Omarchy 4.6 introduziu o `ShutdownCover.qml`, que faz a transição do desktop para `/var/lib/omarchy/login/shutdown.png` (um ícone quadrado 180×180 gerado automaticamente) sobre `#000000` antes de entregar a tela ao Plymouth. Substituir tanto `/var/lib/omarchy/login/shutdown.png` quanto `/usr/share/plymouth/themes/rj/shutdown.png` por um logo 800×240 de 8 bits sobre `#000000` deixou a transição suave.
- **Flash de ~0,4s do startup cover:** Logo após o login, o `omarchy-launch-shell` inicia `/usr/share/omarchy/shell/startup-cover.qml` enquanto o shell carrega. Sem tocar em `/usr/share/omarchy/`, adicionei um wrapper em `/usr/local/bin/omarchy-launch-shell` (com `/usr/local/bin` priorizado no `PATH` em `~/.config/hypr/autostart.lua`) que redireciona apenas o `startup-cover.qml` para a minha cópia, herdando todas as atualizações futuras do script original.
- **Wallpaper centralizado no Limine:** Centralizei `/boot/rj-limine.png` (`1920×1080` em `#1a1b26`) para manter o logo alinhado no centro da tela do bootloader até o desktop.

## 4. Trazendo de volta o toggle de monitores na barra superior

O painel `omarchy.monitor` redesenhado no Omarchy 4.6 ficou mais limpo, mas removeu o botão rápido para desativar um segundo monitor.

**Solução:** Clonei o plugin nativo com `omarchy plugin clone omarchy.monitor` para `rvs.monitor` e adicionei:

1. Uma seção **`DISPLAYS`** no topo do painel com um botão por monitor conectado (`Laptop · On`, `24P1W1 · Off/On`), com suporte completo a mouse e teclado (`j/k`/`h/l`/Enter).
2. A opção **"Disable display"** no menu de clique direito do mapa de layout, logo abaixo das opções de rotação.
3. Um script auxiliar (`toggle-monitor.sh`) que delega a tela interna ao `omarchy-hyprland-monitor-internal toggle`, gerencia monitores externos pelos arquivos de estado em `~/.local/state/omarchy/toggles/hypr/` (preservando resolução, escala e posição ao reativar) e impede desativar o último monitor ativo.

## 5. Tela de bloqueio e protetor de tela

Mais duas superfícies do Omarchy receberam o mesmo tratamento. A tela de bloqueio (`omarchy.lock`) foi clonada como o plugin de monitores, com o logo RJ no lugar do símbolo padrão. A arte do protetor de tela ocioso é gerada a partir do mesmo logo, então a identidade visual sobrevive à cadeia inteira ocioso → bloqueio → desligamento, em vez de parar no desktop.

O princípio é sempre o mesmo: clone o componente original, mantenha o clone no espaço do usuário e nunca edite `/usr/share/omarchy/`.

## 6. Ajustes do dia a dia e publicação segura

Para fechar o script de provisionamento:

- Ajustei o `lan-mouse` para o backend Wayland layer-shell (inicialização sob demanda).
- Configurei credenciais pessoais OAuth do Google Drive no `rclone` lidas exclusivamente de arquivos locais fora do git (`.credentials`, `.smbcredentials`, `.client_secret.apps.googleusercontent.json`).
- Desativei o autostart do ícone de bandeja do Remmina (`disable_tray_icon=true` e remoção de `~/.config/autostart/remmina-applet.desktop`).
- Auditei todo o histórico git com `gitleaks detect --log-opts="--all"` (zero vazamentos) e validei os 40 testes em `tests/test_setup.sh` antes de tornar [rodvieirasilva/setup-asus](https://github.com/rodvieirasilva/setup-asus) público.

## Páginas Relacionadas

- Projeto: [Setup ASUS](projects-setup-asus-pt.html)
- Áudio combinado com `lan-mouse` na mesma mesa: [Um Fone Para Dois Notebooks: Como Uso o SoundThis com o lan-mouse Todo Dia](posts-soundthis-streaming-de-audio-rust.html) ([SoundThis](projects-soundthis-pt.html))
- O plugin de controle da ventoinha na barra superior: [omarchy-asus-fan](projects-omarchy-asus-fan-pt.html)
- [Meu currículo](resume-pt.html)
