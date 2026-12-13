---
language: en
title: WhatsHide
slug: whatshide
date: 2026-12-09
tags: typescript, chrome-extension, privacy, playwright
description: Manifest V3 Chrome extension (1,000+ users on Chrome Web Store) to hide private chats on WhatsApp Web using keyword filters and optional password protection.
extra:
  since: "2016"
  language: TypeScript
  repo_url: https://github.com/rodvieirasilva/whatshide
  home_url: https://chromewebstore.google.com/detail/whatshide/hooppjkiofnpgbmokmcpppihhjdmjlbk/reviews
  image: static/projects/whatshide.png
  technologies: ["TypeScript", "Chrome MV3", "Vite", "Vitest", "Playwright", "Axe WCAG", "i18n"]
  badge: "1,000+ users"
  featured: true
---

**WhatsHide** is a lightweight, open-source **Manifest V3 Chrome extension** that hides private chats on WhatsApp Web using keyword filters and optional password protection — built with **Vite + TypeScript** and **zero runtime dependencies**.

## Highlights

- **Instant Keyword Filtering:** Hides or reveals matching WhatsApp Web chats in real time using `MutationObserver` and `chrome.storage.onChanged` (accent- and case-insensitive, multi-word matching).
- **Accessible & Localized UI:** Light & dark themes, keyboard-navigable menus (`Keywords`, `Security`, `About`), WCAG-verified with `@axe-core/playwright`, and full i18n (`en`, `es`, `pt_BR`, `pt_PT`).
- **Optional Password Lock:** Protect your keyword list with a password that can be set, updated, or removed at any time.
- **Privacy First:** All settings remain inside `chrome.storage.sync` with bundled local assets and release provenance in the popup footer.

## Modernization & Engineering Challenges (v3.0)

Modernizing a 2016 Chrome extension (originally built with [jQuery](https://jquery.com/), [AngularJS](https://docs.angularjs.org/), [Bootstrap 3](https://getbootstrap.com/), and [Glyphicons](https://glyphicons.com/)) into a self-contained **Manifest V3** extension surfaced several interesting engineering challenges:

1. **Stopping Virtualized-List Flicker on WhatsApp Web:** Switching from a 1-second polling loop to `MutationObserver` initially caused hidden chats to flicker whenever WhatsApp Web's React virtualizer overwrote inline `style` attributes (`transform: translateY(...)`) or transiently cleared `textContent` during re-renders. The fix combines an injected `[data-whatshide-hidden="true"] { display: none !important; }` stylesheet (immune to inline style overwrites), an attribute-filtered `MutationObserver` with an `isApplying` re-entrancy guard, and transient-empty text protection — verified by regression tests.
2. **Zero-Dependency Bundle & Asset Automation:** Replaced all runtime frameworks and icon fonts with strict TypeScript, vanilla CSS tokens (light/dark), and inline/bundled SVGs (~34 KB `.zip` package). A single `mise run media` command regenerates PNG icons and `favicon.ico` from `src/assets/logo.svg`, captures localized `1280×800` screenshots (`en`, `pt-BR`, `pt-PT`, `es`) + `demo.gif` via Playwright and `ffmpeg`, and builds Chrome Web Store listing text files.
3. **Chrome Web Store API v2 + Service Accounts:** Migrated from legacy `v1.1` OAuth2 refresh tokens (which required interactive browser consent and expired in testing mode) to **Chrome Web Store API v2** using a Google Cloud Service Account and RS256 JWT signing with Node's built-in `node:crypto` — zero external dependencies.
4. **End-to-End Quality & Security Gates:** Enforced [Biome](https://biomejs.dev/) (zero warnings), `tsc --noEmit`, [knip](https://knip.dev/) (unused code), [Vitest](https://vitest.dev/) (`>= 80%` coverage, ~96.9% achieved), [Playwright](https://playwright.dev/) E2E + [`@axe-core/playwright`](https://github.com/dequelabs/axe-core) accessibility checks, production `data-testid` stripping, and [Gitleaks](https://gitleaks.io/) secret scanning - including inside the final packaged `.zip` archive.

## Press

- Featured on **TechTudo**: [WhatsHide some temporariamente com conversas do WhatsApp Web](https://www.techtudo.com.br/dicas-e-tutoriais/2017/05/whatshide-some-temporariamente-com-conversas-do-whatsapp-web.ghtml)

## Related Post

- [Modernizing WhatsHide: From jQuery (2016) to a Zero-Dependency Manifest V3 Extension](posts-modernizing-whatshide-chrome-extension.html)
- [Back in Time: WhatsHide (2016)](posts-back-in-time-whatshide.html)
