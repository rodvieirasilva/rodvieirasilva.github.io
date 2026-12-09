---
title: WhatsHide
slug: whatshide
date: 2026-12-08
tags: typescript, chrome-extension, privacy, playwright
description: Manifest V3 Chrome extension to hide private chats on WhatsApp Web using keyword filters and optional password protection.
extra:
  language: TypeScript
  repo_url: https://github.com/rodvieirasilva/whatshide
  home_url: https://chromewebstore.google.com/detail/whatshide/hooppjkiofnpgbmokmcpppihhjdmjlbk/reviews
  image: static/projects/whatshide.png
  technologies: ["TypeScript", "Chrome MV3", "Vite", "Vitest", "Playwright", "Axe WCAG", "i18n"]
  featured: true
---

**WhatsHide** is a lightweight, open-source **Manifest V3 Chrome extension** that hides private chats on WhatsApp Web using keyword filters and optional password protection — built with **Vite + TypeScript** and **zero runtime dependencies**.

## Highlights

- **Instant Keyword Filtering:** Hides or reveals matching WhatsApp Web chats in real time using `MutationObserver` and `chrome.storage.onChanged` (accent- and case-insensitive, multi-word matching).
- **Accessible & Localized UI:** Light & dark themes, keyboard-navigable menus (`Keywords`, `Security`, `About`), WCAG-verified with `@axe-core/playwright`, and full i18n (`en`, `es`, `pt_BR`, `pt_PT`).
- **Optional Password Lock:** Protect your keyword list with a password that can be set, updated, or removed at any time.
- **Privacy First:** All settings remain inside `chrome.storage.sync` with bundled local assets and build provenance in the popup footer.
