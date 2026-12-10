---
language: en
title: Many Equations
slug: manyequations
date: 2026-12-08
tags: typescript, react, firebase, math, pwa, playwright
description: Interactive web app to study, compute, plot, and share 47+ mathematical and physics equations — built on React 19, KaTeX, Chart.js, and Firebase Spark ($0/month) with full EN/PT-BR/ES localization and per-equation offline support.
extra:
  language: TypeScript
  repo_url: https://github.com/rodvieirasilva/manyequations
  home_url: https://manyequations.web.app
  image: static/projects/manyequations.png
  technologies: ["React 19", "TypeScript", "Vite", "Tailwind CSS v4", "TanStack Router", "TanStack Query", "KaTeX", "Chart.js", "mathjs", "Firebase", "Vitest", "Playwright"]
  featured: true
---

**Many Equations** is an open-source, interactive platform to **study, create, compute, plot, and share** mathematical and scientific equations — running at **$0/month on Firebase Spark Plan** with 47 built-in math and physics formulas, instant variable solving, interactive curves, likes/favorites, and per-equation offline support.

## Highlights

- **47 Built-In Equations (with Legacy 2011 Android Roots):** Includes classic math, geometry, finance, electricity, and **27 physics equations imported directly from the original 2011 Many Equations Android app** across kinematics, dynamics, hydrostatics, thermodynamics, and optics — all searchable by name, variable, formula, or `#tag`.
- **Instant Solver & Interactive Charts:** Expand any variable to solve for it safely via `mathjs` (no `eval`), plot curves with grouped X-axis range controls, **Swap X ⇄ Y**, and fixed sibling constants, and inspect localized SI/custom units.
- **Reactive Multi-Language UI & Content (`EN`, `PT-BR`, `ES`):** Switching language in the header updates every page, form, modal, toast, chart axis unit, search chip, equation title (e.g. *Quadratic Formula* → *Fórmula de Bhaskara* in `pt-BR`), variable name, and description without reloading — plus any-language description tags (`[lang=code]...[/lang]` or `<!-- lang:code -->...<!-- /lang -->`).
- **Favorites & Per-Equation Offline Mode:** Like/favorite equations with atomic Firestore `arrayUnion`/`arrayRemove` updates, or save individual equations offline (`localStorage` + Service Worker + Firestore IndexedDB persistence) and filter them via dedicated **Favorites** and **Offline** tabs.
- **AI & Social Sharing Ready:** Copy Markdown for LLMs, export JSON, embed Schema.org `MathSolver` JSON-LD, and share rich per-equation Open Graph preview cards.

## Modernization & Engineering Challenges (v2.0 → v2.1)

Rebuilding Many Equations from a legacy v1 web app (and reviving 34 formulas from a 2011 Eclipse/Android Java codebase) into a modern, zero-cost production SPA surfaced several real-world engineering challenges:

1. **Zero-Cost Per-Equation Open Graph Cards (No Cloud Functions):** Social crawlers don't execute SPAs, and Firebase Spark doesn't include paid Cloud Functions. We solved this at build time with `scripts/generate-og.mjs` (`sharp`), rendering a `1200×630` PNG card and static `/equations/<id>/index.html` metadata for every equation during GitHub Actions deploys.
2. **Schema-Compatible Multi-Language Content & Live Firestore Drift:** To preserve backward compatibility with existing Firestore documents (`createAt`, `updateAt`, `author_uid`, `mathValue`, `variables[].toCalc`), multi-language titles, descriptions, and variable names are encoded inside existing string fields using `<!-- lang:code -->...<!-- /lang -->` tags. During testing on production, we caught that live Firestore still held older unlocalized documents even though local E2E passed against demo fixtures — leading us to sync all 47 localized equations to Firestore and add an E2E test validating every catalog equation across `EN`, `PT-BR`, and `ES`.
3. **Reactive i18n Across Every Page & Chart Unit:** Switching locales initially missed secondary views (`New/Edit Equation`, `VariableFormModal`, Auth pages), search example chips, and Chart.js axis unit labels (missing `locale` in `useMemo` dependencies). Auditing every route and wiring `useLocale()` everywhere made language switching 100% instant without page reloads.
4. **KaTeX CSS Overflow & Mobile Viewport Traps:**
   - Setting `overflow-x: auto` on inline KaTeX badges caused browsers to compute `overflow-y: auto` (per the CSS Overflow spec), producing tiny vertical scrollbars on symbols with descenders/subscripts like `q_1` and `q_2`. Removing `overflow-x-auto` for inline mode eliminated the glitch.
   - Display formulas inside flex containers shrank to content width, causing `\sqrt{a^2 + b^2}` to trigger spurious horizontal scrollbars due to KaTeX SVG overhang — fixed by making display containers `w-full max-w-full text-center`.
   - Mobile (`390px`) and tablet (`768px`) Share dropdowns clipped off-screen until we computed dynamic left/right alignment from `getBoundingClientRect()` and verified viewport bounds in Playwright.
5. **Per-Equation Offline Storage & Accessible Cards:** Replacing a global "cache everything" button with per-equation offline storage + an **Offline** filter tab required refactoring `EquationCard` from a single `<Link>` wrapper to an `<article>` with sibling interactive controls so `<LikeButton>` and `<OfflineButton>` never trigger WCAG 2.1 AA `nested-interactive` violations.
6. **Keeping the Codebase Lean & Verifiable:** Eliminated a ~3,000-line generated `demo-equations.json` file by loading `src/data/demo-equations/*.json` directly via Vite `import.meta.glob`, split a 412-line E2E file into 5 focused Playwright specs (including real `context.setOffline(true)` offline tests), extracted large UI components so every file stays under 290 lines, stripped all `data-testid` attributes from production `dist/`, and enforced >=80% Vitest coverage, `knip`, `jscpd`, and `gitleaks` via `mise run verify`.

## Related Post

- [Rewriting Many Equations: From Angular 10 (2020) to React 19 and TanStack (2026)](posts-rewriting-many-equations-angular-to-react.html)
- [Back in Time: The First Versions of WhatsHide (2016) and Many Equations (2020)](posts-back-in-time-first-versions-whatshide-manyequations.html)
