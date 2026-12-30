---
language: pt
title: setup-mibox4
slug: setup-mibox4-pt
date: 2026-11-24
translates: projects-setup-mibox4
tags: android-tv, mibox4, debloat, adb, bash, homelab, java
description: Provisionamento via ADB no Wi-Fi sem root, debloat agressivo e reversível, ajuste de RAM e armazenamento e apps próprios de Android TV para um Xiaomi Mi Box 4 de 2 GB no homelab.
extra:
  language: Shell
  repo_url: https://github.com/rodvieirasilva/setup-mibox4
  image: static/projects/setup-mibox4.png
  technologies: ["Bash", "ADB", "Android TV 9", "Java", "mise", "ShellCheck", "shfmt"]
  featured: false
---

O **setup-mibox4** é um conjunto de scripts sem root e 100% reversíveis para provisionar e otimizar o **Xiaomi Mi Box 4** (`MIBOX4` / `oneday`) rodando Android TV `9` original (`PI.3933`, API 28) com bootloader travado. Operado inteiro via ADB no Wi-Fi a partir do [`setup-asus`](projects-setup-asus-pt.html) e fixado na rede local pelo [`motog8power`](projects-homelab-motog8power-pt.html), ele recupera RAM e espaço em `/data`, remove telemetria e anúncios sem quebrar o microfone do controle e instala um launcher leve em Java junto com o [RJ Files](projects-rj-files-pt.html).

## O que ele faz

- **Ajustes seguros para Android `9` (`mise run tune` / `mise run tune-dry`)** — porta os ajustes sem root do [`andreytsar/mibox4-tuning`](https://github.com/andreytsar/mibox4-tuning) para a API 28, isolando recursos que só existem no Android 10–12 (`device_config`, `send-trim-memory`), reduzindo `CUR_MAX_CACHED_PROCESSES` de `32` para `4` (processos vazios de `16` para `2`), desligando animações e varredura de Wi-Fi em segundo plano, mantendo o ZRAM e o protetor de tela **Fotoo** ativos e limpando caches de `/data` (`86%` para `61%` na caixinha real).
- **Debloat declarativo e reversível (`debloat.conf`)** — aplica ações explícitas de `uninstall` (`pm uninstall --user 0`), `disable` (`pm disable-user --user 0`) e `keep` (`pm enable`) sobre ~99 pacotes de fábrica: remove telemetria da Xiaomi/MiTV, rastreamento ACR da Alphonso, feeds do Mi Channel, avisos de OTA, fileiras de anúncios do Google TV, serviços AOSP inúteis na TV (`camera2`, `printspooler`) e apps de streaming pré-instalados, mantendo `com.google.android.katniss` ativo para o microfone do controle Bluetooth continuar funcionando.
- **Reversão completa em um comando (`mise run revert`)** — devolve padrões de animações, varredura de rede e `ActivityManager`, limpa restrições de `appops`, reabilita todo pacote desativado e reinstala apps de sistema via `cmd package install-existing`.
- **[RJ Super Launcher](projects-rj-launcher-pt.html) ([`rodvieirasilva/rj-launcher`](https://github.com/rodvieirasilva/rj-launcher))** — escrito em Java puro e Android Views (sem bibliotecas pesadas) a partir de um fork do [`YASSEROVIC/mibox-launcher`](https://github.com/YASSEROVIC/mibox-launcher), hoje evoluído com API REST/MCP embarcada em NanoHTTPD, temas com hot-reload, telemetria OpenObserve e auto-atualização verificada via GitHub Releases.
- **Instalador verificado do [RJ Files](projects-rj-files-pt.html) (`mise run rj-files`)** — baixa o APK avulso do [`rj-files`](https://github.com/rodvieirasilva/rj-files/releases/tag/v1.2.0) (`v1.2.0`) e o `SHA256SUMS.txt` direto do GitHub Releases para `.build/rj-files/`, valida o SHA-256 localmente, instala via ADB e concede permissões de armazenamento para suprir a falta do `DocumentsUI` no Android TV `9`.
- **Diagnóstico somente leitura (`mise run status`)** — mostra estado de energia, janela em foco, RAM/ZRAM, os 10 processos que mais consomem PSS, uso de `/data`, limite de processos, compilação AOT e pacotes habilitados vs. desativados num único relatório.

## Por baixo

- **Política ADB não destrutiva** ([`8588907`](https://github.com/rodvieirasilva/setup-mibox4/commit/858890765d17bbbbd9db4fca75016caa95c2c285), [`15e092a`](https://github.com/rodvieirasilva/setup-mibox4/commit/15e092a5fe27f2d945d91530c80d57a9fa904e15), [`eefdf8d`](https://github.com/rodvieirasilva/setup-mibox4/commit/eefdf8d2c56bc4b2fb9847ef1761a1ed30c132b8)) — nunca modifica `/system`, oferece `--dry-run` antes de qualquer alteração, só desativa os launchers originais (`com.mitv.tvhome.atv`, `com.google.android.tvlauncher`) após confirmar um launcher alternativo habilitado e mantém IP, MAC e serial fora do git em `device.local.txt` (ignorado pelo git).
- **Checklists de engenharia do [ai-utils](projects-ai-utils-pt.html)** ([`34c29d2`](https://github.com/rodvieirasilva/setup-mibox4/commit/34c29d244f42ea0e20bb820eee24bbfbb1369905), [`b61c634`](https://github.com/rodvieirasilva/setup-mibox4/commit/b61c634c7749305ba24ebf98e1c09eb0a29d791e)) — todos os scripts usam `set -euo pipefail`, resolvem caminhos via `BASH_SOURCE[0]`, isolam arquivos temporários em `.build/` e passam pelo `mise run check` (`bash -n`, `shellcheck -S warning`, `shfmt -d -i 2 -ci` e `gitleaks`) localmente e no GitHub Actions.

## Artigo Relacionado

- [Como enxuguei um Xiaomi Mi Box 4 de 2 GB sem root — e criei um launcher próprio para ele](posts-mibox4-debloat-tuning-launcher-rj.html) — a história completa: como portei os ajustes do Android 12 para o Android `9`, mantive a busca por voz funcionando durante um debloat pesado, troquei o `ltvLauncher` por um fork próprio em Java e integrei o [RJ Files](projects-rj-files-pt.html).
- [Coloquei uma API e um Servidor MCP no Launcher da Minha TV para Agentes de IA Configurarem a Sala](posts-rj-launcher-android-tv-ia-api-mcp.html) — a continuação transformando o [RJ Super Launcher](projects-rj-launcher-pt.html) em um plano de controle para agentes de IA com NanoHTTPD, OpenAPI 3.1, 28 ferramentas MCP e temas com hot-reload.
