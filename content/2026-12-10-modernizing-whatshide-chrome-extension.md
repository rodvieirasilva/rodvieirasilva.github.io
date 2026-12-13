---
language: en
stream: posts
title: "Modernizing WhatsHide: From jQuery (2016) to a Zero-Dependency Manifest V3 Extension"
slug: modernizing-whatshide-chrome-extension
date: 2026-12-10
tags: chrome-extension, typescript, javascript, vite, testing
description: How a 2016 WhatsApp Web helper built with jQuery and AngularJS became a dependency-free Manifest V3 extension in TypeScript with Vite, Vitest coverage, Playwright accessibility tests, and an automated Chrome Web Store release pipeline.
---

![WhatsHide logo over a dark background](/static/posts/whatshide/cover.png)

A Chrome extension that hides WhatsApp Web chats sounds like a weekend project, and in December 2016 that is exactly what WhatsHide was: a `manifest.json`, a copy of [jQuery](https://jquery.com/), a copy of [AngularJS](https://docs.angularjs.org/), and a popup with a checkbox list. Ten years later it is a Manifest V3 extension with 1,000+ users on the [Chrome Web Store](https://chromewebstore.google.com/detail/whatshide/hooppjkiofnpgbmokmcpppihhjdmjlbk/reviews), zero runtime dependencies, and a release pipeline that uploads and publishes new versions through the Chrome Web Store API v2.

This post tells the modernization story at a high level. The [WhatsHide project page](projects-whatshide.html) has the deep technical details; here I want to explain how a decade-old extension gets from there to here.

## The Starting Point

The first commit is from 2016-12-09 and contains only a LICENSE and a README titled *whatsapphidechat*: "Small plugin for chrome that hides whatsapp web chats that contain some specific word". The app landed the same day: Manifest V2, jQuery 3.1.0, AngularJS, and a content script that polled the chat list every 100 ms, hiding any chat whose text contained one of the configured keywords. All state lived in `chrome.storage.sync`.

Over the following years the extension grew a [Bootstrap 3](https://getbootstrap.com/) + [Glyphicons](https://glyphicons.com/) interface, bilingual support, and versions up to 1.6. It was also featured by [TechTudo](https://www.techtudo.com.br/dicas-e-tutoriais/2017/05/whatshide-some-temporariamente-com-conversas-do-whatsapp-web.ghtml) in 2017. Between releases it stayed alive on minimal maintenance: whenever WhatsApp Web changed its chat markup, a small update to the class names it matched got it working again. Then, in January 2024, v2.0 moved the manifest to Manifest V3 because Chrome was retiring V2 — but the code inside was still jQuery and AngularJS.

## Why a Rewrite Instead of Another Patch

AngularJS has been end-of-life since 2022, the project had no build step and no tests, and every release was manual. The extension's job is simple — match keywords, toggle chats — so the real risk is not the popup logic but the interaction with WhatsApp Web's virtualized React chat list. Without tests, every change to that interaction was a gamble.

Version 3.0.0 (December 2026) replaced the whole stack:

- **Build:** [Vite](https://vite.dev/) with strict TypeScript, bundling the popup, the content script, and shared modules.
- **UI:** plain CSS tokens for light and dark themes, inline SVGs instead of an icon font, and full i18n (`en`, `es`, `pt_BR`, `pt_PT`).
- **Runtime:** zero dependencies — the final `.zip` is about 34 KB.
- **Code layout:** `src/content` (selector, filter, entry point), `src/popup` (controller, state, icons, styles), and `src/shared` (matcher, storage, i18n, types, build info).

The most delicate part was the content script. The old polling loop was replaced by a `MutationObserver` plus an injected stylesheet, so hidden chats stay hidden even when WhatsApp's virtualizer rewrites inline styles. A re-entrancy guard and transient-empty-text protection keep the list from flickering — the two problems I documented in detail on the project page.

## The Content Script, in Detail

The core of the rewrite is a small function, `applyChatFilter`, and almost every line of it exists because of a bug I hit:

- **An injected stylesheet, not inline styles.** The extension adds `[data-whatshide-hidden="true"]{display:none !important;}` to the page and marks chats with `data-whatshide-hidden="true"`. WhatsApp's React virtualizer rewrites `style` attributes constantly; a rule with `!important` survives that, an inline `display:none` does not.
- **`aria-hidden` too.** A hidden chat that is still in the accessibility tree is a lie to screen readers, so it is set and removed together with the visual state.
- **Transient empty text protection.** While the list recycles nodes, a chat can be momentarily empty. The filter keeps its previous hidden state in that window instead of flashing the chat back into view.
- **Coalescing with a microtask.** The observer does not filter on every mutation. It schedules one `queueMicrotask`, and an `isApplying` flag stops the observer from reacting to the DOM changes the filter itself makes - the classic observer feedback loop.
- **Automation hooks.** The document gets `data-whatshide-hidden-count` and `data-whatshide-active-keywords`, which is how the E2E tests assert behavior without scraping the UI.

## The Selector That Breaks

WhatsApp Web obfuscates its class names - the fallback selector is literally `.lhggkp7q` - so any hardcoded selector is a time bomb. The content script fetches the current chat selector from a small remote JSON endpoint (`api.jsonsilo.com`), with a 5-second `AbortController` timeout and an offline fallback. It is the only network call the extension makes, and the README says so explicitly.

Matching got the same treatment: `normalizeText` decomposes accents with NFD, strips diacritics, lowercases and turns punctuation into spaces, so "João" matches "joao". A multi-word keyword requires every token to appear, in any order.


## Quality Gates Instead of Hope

Modern tooling only pays off when it is enforced. The repository now runs [Biome](https://biomejs.dev/) (zero warnings), `tsc --noEmit`, [knip](https://knip.dev/) for unused code, [Vitest](https://vitest.dev/) with an 80% coverage floor (currently ~96.9%), [Playwright](https://playwright.dev/) end-to-end tests with [`@axe-core/playwright`](https://github.com/dequelabs/axe-core) WCAG checks, and [Gitleaks](https://gitleaks.io/) - including inside the packaged `.zip`.

## Shipping Without a Browser

The last fragile link was the release itself: the Chrome Web Store API v1.1 relied on OAuth2 refresh tokens that required interactive browser consent and expired in testing mode. v3.0.1 migrated the pipeline to the Chrome Web Store API v2 with a Google Cloud service account, signing an RS256 JWT with Node's built-in `node:crypto`. Upload and publish now run from CI, and a single `mise run media` command regenerates icons, localized store screenshots, the demo GIF, and the listing texts.

## Was It Worth It?

WhatsHide kept the same product promise — hide the chats you choose — while everything underneath changed. I kept the old git history as the behavioral reference, wrote tests around the fragile DOM integration, and automated the parts that used to depend on my memory. That is what modernization should mean: not adopting the newest framework, but making the next decade of changes cheap.

## Related Pages

- Project: [WhatsHide](projects-whatshide.html)
- Back in time: [WhatsHide's first version](posts-back-in-time-whatshide.html)
- Many Equations went through the same process: [from Angular 10 to React 19](posts-rewriting-many-equations-angular-to-react.html)
