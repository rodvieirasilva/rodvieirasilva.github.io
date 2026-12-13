---
language: en
stream: posts
title: Welcome to My New Home on the Web
slug: welcome-to-my-new-home-on-the-web
date: 2026-12-09
extra:
  image: static/posts/covers/posts-welcome-to-my-new-home-on-the-web.png
tags: meta, marmite, web, mise, playwright
description: How I rebuilt rodvieirasilva.github.io with Marmite, mise, Playwright E2E tests, Gitleaks, EN/PT-BR support, and the real technical challenges solved along the way.
---

After years of leaving this repository mostly untouched, I rebuilt **rodvieirasilva.github.io** from scratch as a clean home for my projects, professional history, and technical notes.

## Why Marmite + mise?

I wanted a static site generator that is fast, minimal, and effortless to maintain in pure Markdown. [Marmite](https://github.com/rochacbruno/marmite) (written in Rust) gives me single-binary builds, Tera templates, streams, multilingual metadata, RSS/JSON feeds, sitemaps, and an integrated Fuse.js search index. Pairing it with **mise** (`mise.toml`) pins `marmite`, `node`, and `gitleaks` together with reproducible tasks for building, testing, secret scanning, and generating screenshots/GIFs.

## The Design

Inspired by the clean, tabbed editorial layout of [rdenadai.dev](https://rdenadai.dev/), I crafted a starry twilight blue dark theme (with a moonlit light-mode toggle), an ASCII-art night sky header, serif/sans editorial typography, and the three epigraph quotes from my Computer Engineering thesis (*Framework for building compilers with fuzzy concepts*).

## The Site, Concretely

The repository is small enough to understand in an afternoon:

- `content/` - every post as Markdown, in EN/PT-BR pairs linked by `translates:`, plus `projects/`, `about`, `resume` and the hero snippet.
- `templates/` - the Tera overrides: `list.html` (home and streams), `content.html` (post layout), `_build_info.html` (the footer with version, commit SHA and UTC timestamp).
- `static/` - `blue-romantic.css` and `blue-romantic.js` for the theme, plus `webmcp.js`.
- `seo/` - `robots.txt`, `favicon.ico`, `llms.txt` and the web manifest, copied into `site/` after Marmite runs.
- `tests/unit` - Node tests over the built site (pages, feeds, search index, SEO tags, project cards).
- `tests/e2e` - Playwright against desktop, tablet and mobile viewports, with WCAG 2.1 AA checks and a zero-console-warnings policy.
- `scripts/` - release stamping, the local server, media generation and post covers.

Two content streams keep the site organized: `posts` is the story (blog, archive, RSS) and `projects` is the catalog (`/projects.html`, paginated nine entries per language). Everything is plain Markdown, and everything is verified by the build and the tests.

## Challenges & Lessons Learned Along the Way

Building and automating a real static site end to end surfaced several fun, concrete engineering challenges — and automated tests caught almost all of them immediately:

1. **Cleaning Up Legacy Git History First**
   Before writing a single line of HTML, this repository still held an older `pje-fluxo` folder (with committed `node_modules`) and stray `test.xml` commits. I extracted [pje-fluxo](projects-pje-fluxo.html) into its own standalone repository with unit/E2E tests, Gitleaks, `mise`, and GitHub Actions CI/CD, moved `test.xml` out, reset `rodvieirasilva.github.io` back to a clean initial commit, deleted stale remote branches, and let GitHub Pages rebuild cleanly.
2. **Marmite's Embedded Static Asset Overrides**
   During the first Playwright E2E run, the theme toggle refused to fire. Inspecting `site/static/` revealed that Marmite's embedded default theme wrote 0-byte `custom.css` and `custom.js` stubs over our files. Renaming our assets to `blue-romantic.css` and `blue-romantic.js` eliminated the collision completely.
3. **Resolving Script & Theme Switcher Conflicts**
   The E2E `pageerror` check caught `marmite.js` throwing `Cannot read properties of null (reading 'addEventListener')` on a custom header structure and forcing `data-theme="light"` based on headless Chromium's default color scheme. Removing the unused `marmite.js` script and syncing `picoPreferredColorScheme` in `blue-romantic.js` kept zero runtime errors and eliminated theme flicker.
4. **Turning Projects into Native Blog Posts (`stream: projects`)**
   Instead of maintaining a static Markdown list, every project became its own blog post under `content/projects/` with shared `frontmatter.yaml`, preview screenshots, technology pills, and direct **Project Home** / **GitHub** links. Marmite's `--check-internal-links true` flag immediately caught that subfolder slugs are prefixed with `projects-`, keeping every internal link verified at build time.
5. **Bilingual EN / PT-BR Filtering & Tera Template Scoping**
   Adding full PT-BR translations (`language: pt` + `translates:`) surfaced two subtle Tera behaviors: default-language posts exposed an empty string `""` rather than `null` (so `| default(value="en")` didn't trigger), and `{% set %}` inside `{% if %}` remained block-scoped. Switching to an explicit inline `{% if project.language == 'pt' %}pt{% else %}en{% endif %}` fixed card filtering across Home and Projects.
6. **Integrated Fuse.js Search & Double Scrollbars**
   Enabling `enable_search: true` and `search_show_matches: true` gave instant client-side search with highlighted `<mark>` snippets across both EN and PT-BR content. Two polish fixes made it rock-solid: adding the `.mjs` MIME type in our local test server (`scripts/serve-site.mjs`) so `fuse.basic.min.mjs` loads cleanly in Playwright E2E tests, and removing the duplicate `overflow-y: auto` on `#marmite-search-bar-result` so search results have a single clean scrollbar.
7. **Automated Verification & Media Generation**
   Every push runs **Gitleaks**, Marmite build with internal-link checks, Node content/manifest unit tests, and **Playwright** headless Chromium E2E tests before deploying `./site` directly to GitHub Pages via GitHub Actions — and `mise run media` regenerates the README screenshot and demo GIF automatically with Playwright + `ffmpeg`.
8. **SEO Files Marmite Wants to Own**
   Putting `robots.txt` and `favicon.ico` in `static/` looked natural, but Marmite overwrites both in the output. They now live in `seo/` and are copied into `site/` after the build - a small detail that decides whether search engines see the real robots file or the generator's default.
9. **The Dot-Digit Preprocessor Bug**
   Marmite rewrites `.<digit>` sequences in raw template text, so a version string written as `v1.0.0` in a template came out as `v1[0].0`. The release stamping script works around it with Tera string concatenation (`{{ "v1" ~ "." ~ "0" ~ "." ~ "0" }}`). The lesson is general: test the output, not the template.

## What's Next

I'll keep using this space to publish write-ups on my projects, share notes on Rust, Linux, cloud architecture, and FinOps, and keep my resume up to date in both English and Portuguese.
