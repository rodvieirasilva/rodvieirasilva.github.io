---
title: WhatsHide
slug: whatshide-pt
date: 2026-12-08
language: pt
translates: projects-whatshide
tags: typescript, chrome-extension, privacy, playwright
description: Extensão Chrome Manifest V3 para ocultar conversas privadas no WhatsApp Web com filtros por palavras-chave e proteção opcional por senha.
extra:
  language: TypeScript
  repo_url: https://github.com/rodvieirasilva/whatshide
  home_url: https://chromewebstore.google.com/detail/whatshide/hooppjkiofnpgbmokmcpppihhjdmjlbk/reviews
  image: static/projects/whatshide.png
  technologies: ["TypeScript", "Chrome MV3", "Vite", "Vitest", "Playwright", "Axe WCAG", "i18n"]
  featured: true
---

**WhatsHide** é uma extensão **Chrome Manifest V3** leve e open-source que oculta conversas privadas no WhatsApp Web usando filtros por palavras-chave e proteção opcional por senha — construída com **Vite + TypeScript** e **zero dependências em tempo de execução**.

## Destaques

- **Filtragem Instantânea:** Oculta ou exibe conversas em tempo real usando `MutationObserver` e `chrome.storage.onChanged` (ignorando acentos e maiúsculas/minúsculas).
- **Interface Acessível e Localizada:** Temas claro e escuro, navegação por teclado, acessibilidade verificada com `@axe-core/playwright` e i18n completo (`en`, `es`, `pt_BR`, `pt_PT`).
- **Bloqueio Opcional por Senha:** Proteja sua lista de palavras-chave com senha configurável a qualquer momento.
- **Privacidade em Primeiro Lugar:** Todas as configurações ficam localmente no `chrome.storage.sync`.
