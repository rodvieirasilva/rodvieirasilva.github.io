---
language: pt
title: RJ Files
slug: rj-files-pt
translates: projects-rj-files
date: 2026-11-23
tags: android-tv, java, saf, mibox4, homelab, testing, tiviate
description: DocumentsProvider e seletor de arquivos e pastas para controle remoto em Java puro, sem dependências, feito para Android TV que vem só com DocumentsStub - com fallback interno sempre disponível e operações de disco blindadas.
extra:
  language: Java
  repo_url: https://github.com/rodvieirasilva/rj-files
  image: static/projects/rj-files.png
  technologies: ["Java", "Android TV", "SAF", "DocumentsProvider", "Gradle", "JUnit 4", "GitHub Actions"]
  featured: false
---

O **RJ Files** (`app.rjfiles`) é um **`DocumentsProvider` e seletor de arquivos e pastas para controle remoto no Android TV**, leve e sem dependências externas, escrito em **Java** puro. Criado para o **Xiaomi Mi Box 4** (Android TV 9) — e qualquer TV box cujo firmware de fábrica remove o `DocumentsUI` do AOSP e deixa apenas um `DocumentsStub` inoperante — ele devolve suporte real ao Storage Access Framework (SAF) para que apps como o [Tiviate](https://github.com/Amitk2108/tiviate) consigam escolher pastas de backup, gravar exportações e sincronizar configurações direto do sofá.

## O que ele faz

- **Suporte completo a intents e provider SAF** — atende `ACTION_OPEN_DOCUMENT_TREE`, `ACTION_OPEN_DOCUMENT`, `ACTION_GET_CONTENT` e `ACTION_CREATE_DOCUMENT`, apoiado por um `DocumentsProvider` de verdade (`FileBroker`) com permissões persistidas em `content://app.rjfiles/...`.
- **Interface pensada desde o início para o D-pad do controle** — anéis de foco de alto contraste em tema escuro, barra de ações no topo (`✓ SELECT THIS FOLDER` / `✓ SAVE HERE`, `↑ UP`, `+ NEW FOLDER`, `STORAGE`, `↻ REFRESH`, `CANCEL`) acima da lista, foco automático no botão principal em pastas vazias ou sem subpastas e atalhos `DIREITA`/`MENU` e `ESQUERDA`/`VOLTAR` de qualquer linha.
- **Raiz interna `local:` sempre disponível** — expõe `Mi Box Internal (No USB/SD)` apoiada em `filesDir/Storage` (já criada com `Downloads/` e `Tiviate/` na primeira abertura), garantindo que o seletor e as pastas persistidas continuem funcionando mesmo quando um pendrive adotado desconecta (`BAD_REMOVAL`) ou sem permissão de armazenamento externo.
- **Descoberta de múltiplas raízes e hot-plug USB** — lista o armazenamento principal (`primary:`), unidades USB portáteis em `/storage/<UUID>` e `local:`, remove duplicatas por caminho canônico e escuta broadcasts `MEDIA_MOUNTED`, `MEDIA_UNMOUNTED`, `MEDIA_EJECT`, `MEDIA_REMOVED` e `MEDIA_BAD_REMOVAL` em tempo real.
- **Confirmação de sobrescrita e filtro MIME** — pede confirmação antes de sobrescrever arquivos existentes em `ACTION_CREATE_DOCUMENT`, respeita `EXTRA_MIME_TYPES` e `Intent.getType()` com alternância rápida **MATCHING ONLY / ALL FILES** na barra e dispensa corretamente o teclado virtual do Android TV após criar pastas ou digitar nomes.
- **GIFs de demonstração determinísticos** — `scripts/generate-gifs.sh` gera 3 cenas animadas via Chromium headless e `ffmpeg` (`palettegen`/`paletteuse`), sem precisar encostar na TV da sala.

## Por baixo

- **Java puro com zero dependências em tempo de execução** ([`f2389a0`](https://github.com/rodvieirasilva/rj-files/commit/f2389a0a59777862b82cc93c9d843e0ae73b10aa), release [`v1.2.0`](https://github.com/rodvieirasilva/rj-files/releases/tag/v1.2.0)): compilado com `compileSdk 34`, `minSdk 23` e `targetSdk 28` (proposital para manter acesso direto ao armazenamento externo/USB no Android TV 9 via sideload) em três classes bem delimitadas — `StoragePaths`, `FileBroker` e `PickActivity`.
- **Semântica de sistema de arquivos blindada** — exclusão recursiva segura com `Os.lstat()` + `OsConstants.S_ISLNK` para nunca seguir symlinks; renomeação mudando apenas maiúsculas/minúsculas em FAT32/`sdcardfs` detectando o mesmo inode (`st_dev`/`st_ino`) com passo intermediário `.rjtmp.<uuid>` e reversão segura; criação atômica sem colisão (`base (1).ext`) respeitando o limite de 255 bytes em UTF-8 sob `MUTATION_LOCK`; e conformidade com a migração de permissões do `renameDocument()` no Android 9 (sem revogar o grant antes da hora).
- **Zero I/O na thread principal e recuperação após morte do processo** — toda varredura de raízes, leitura de pastas e escrita roda em um `ExecutorService` de thread única protegido por um contador monotônico (`AtomicLong`); `snapshotAndSort()` congela os metadados antes do `Collections.sort()` para evitar violações do `TimSort`; `onSaveInstanceState` restaura raiz, pasta, item selecionado, filtro e nome digitado.
- **CI verificado e instalação direta no Mi Box** — 13 testes JUnit 4 em `StoragePathsTest`, Android Lint (`lintDebug`), `shellcheck`, `shfmt` e `gitleaks` rodam via `mise run check` e GitHub Actions; o [setup-mibox4](projects-setup-mibox4-pt.html) baixa o APK assinado e valida o `SHA256SUMS.txt` direto dos GitHub Releases (`mise run rj-files`). Os critérios de qualidade seguem os checklists do [ai-utils](projects-ai-utils-pt.html).

## Artigo Relacionado

- [O Android TV não tem seletor de pastas — como uma atualização quebrada me fez blindar o meu](posts-rj-files-seletor-pastas-android-tv.html) — a atualização na noite de Natal que quebrou três coisas de uma vez, o resgate do Tiviate com `run-as`, a revisão adversária em duas passadas e cada armadilha do SAF no Android 9 corrigida na [`v1.2.0`](https://github.com/rodvieirasilva/rj-files/releases/tag/v1.2.0).
- Projeto irmão: [setup-mibox4](projects-setup-mibox4-pt.html) ([artigo sobre debloat e tuning do Mi Box 4](posts-mibox4-debloat-tuning-launcher-rj.html)) — o repositório de automação ADB do Mi Box 4 que instala e configura o RJ Files.
