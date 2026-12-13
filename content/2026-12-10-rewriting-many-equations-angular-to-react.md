---
language: en
stream: posts
title: "Rewriting Many Equations: From Angular 10 (2020) to React 19 and TanStack (2026)"
slug: rewriting-many-equations-angular-to-react
date: 2026-12-10
extra:
  image: static/posts/covers/posts-rewriting-many-equations-angular-to-react.png
tags: angular, react, typescript, firebase, vite
description: Why I froze an Angular 10 and Firebase 7 equation app for six years, and how I rebuilt it in React 19, Vite, TanStack, Firebase 13 and Tailwind v4 without losing the legacy Firestore data model.
---

In July 2020 I scaffolded an Angular app to manage math equations: create, edit, view, search, solve variables, plot charts, sign in. I tagged 1.0.0 on 2020-09-05 and then stopped. Six years later, in December 2026, I rewrote it in React 19.

This is the story of Many Equations v2. The [Many Equations project page](projects-manyequations.html) covers the technical challenges in depth; this post is about why and how the rewrite happened.

## The 2020 App

The first commit (2020-07-27) is an Angular CLI 10.0.3 scaffold with the full stack of that moment: Angular 10.0.x, Angular Material, Flex Layout, `@angular/fire` 6 with Firebase 7 (Auth and Realtime Database), [CKEditor 5](https://ckeditor.com/ckeditor-5/) for rich text, CodeMirror 5 for the math editor, FontAwesome icons, [Algolia](https://www.algolia.com/) search, [Karma](https://karma-runner.github.io/) for unit tests, and Protractor for end-to-end tests. The routes were an equation CRUD (list, form, view) plus sign in, sign up, forgot password, and email verification, with an `AuthGuard` in front of the home page.

It worked. It just became impossible to maintain: Angular ships a major version every six months, Firebase had breaking releases, Protractor was deprecated, and every Material upgrade changed the theming again. The cost of keeping it alive grew faster than the value it delivered.

## The Rewrite

On 2026-12-04, one commit replaced the whole front end: 445 files changed, +17,565 / −10,278 lines. The new stack:

- **Framework:** React 19 + Vite, with TanStack Router for file-based routes and TanStack Query for server state.
- **UI:** Tailwind CSS v4, KaTeX for math rendering, Chart.js 4 for plots, TipTap 3 for rich text, Fuse.js for local search.
- **Data:** Firebase 13 with Firestore (replacing the AngularFire/Realtime Database pairing) — keeping the $0/month cost requirement on the free Spark plan.
- **Math:** mathjs 15, solving variables without `eval`.
- **Quality:** Vitest + Testing Library, Playwright, ESLint, Prettier, knip, jscpd, and a `mise run verify` task that runs everything.

v2.0.0 was tagged the same day, and v2.1.0 about an hour and a half later. The app is live at [manyequations.web.app](https://manyequations.web.app).

## The Compatibility Contract

A rewrite is easy to get wrong when it silently changes the data model. The hard constraint was that existing Firestore documents had to keep working: field names like `createAt`, `updateAt`, `author_uid`, `mathValue`, and `variables[].toCalc` stayed exactly as they were. Multi-language titles and descriptions were encoded inside existing string fields with `<!-- lang:code -->` tags instead of migrating the schema. Only with that contract in place could the UI be replaced safely.

Then the fun part started: EN/PT-BR/ES localization, per-equation offline mode, likes and favorites, kebab-case URLs, WCAG 2.1 AA checks, mobile E2E tests, PWA support, WebMCP tools, and 47 built-in equations — including 27 physics equations imported from the original 2011 Android app. The project has now been alive, in one form or another, for 15 years.

## The Architecture We Landed On

The new codebase is small enough to describe in a paragraph:

- `src/routes` - file-based TanStack Router routes: auth (`sign-in`, `sign-up`, `forgot-password`, `verify-email`), `equations` (list and detail), `equation` (view, form), plus the home and about pages.
- `src/lib` - the actual logic: `equations.ts` (repository over Firestore), `firebase.ts`, `i18n.ts`, `math-eval.ts`, `export-ai.ts` and `loose-label.ts`, each with its own test file.
- `src/hooks`, `src/components`, `src/types`, `src/data/demo-equations` - UI building blocks, shared types and the built-in equations that make demo mode possible.

There are 32 test files across unit and component levels, running on Vitest 5 with Testing Library and v8 coverage, plus Playwright for the E2E flows. `VITE_DEMO_MODE=true` runs the whole app locally with the built-in equations and no Firebase credentials - which is the difference between a repo someone can try in a minute and one they have to configure first.

## The Details That Made It Safe

The compatibility contract was not just field names. The Firestore rules and indexes went with the data model (`firestore.rules`, `firestore.indexes.json`), so the new client had to respect the same access rules the old one did. Only the last piece - the math - got a real upgrade: `mathjs` 15 evaluates scoped expressions and solves variables without `eval`, and the unit catalog carries 62 physical quantities and 63 SI units.

The AI-facing layer is the part that would have been science fiction in 2020: `public/llms.txt` for LLM agents, Schema.org `MathSolver` and `CreativeWork` JSON-LD on every equation page, "Copy as Markdown (AI)" and "Download JSON" exports, and deep-linkable calculator query parameters (`/equations/quadratic-formula?a=1&b=-5&c=6`).

## What I Learned

- **A rewrite needs a compatibility contract**, or it is just a new app with old data.
- **End-to-end tests are the real spec.** They proved the old behaviors survived the new framework.
- **The framework matters less than the data layer.** Keeping Firestore made the migration boring in the best way.
- **Six years of silence is fine.** The equations were waiting; the ideas were not stale, only the tooling.

## Related Pages

- Project: [Many Equations](projects-manyequations.html)
- Back in time: [the first versions of Many Equations](posts-back-in-time-manyequations.html)
- WhatsHide went through the same process: [from jQuery to Manifest V3](posts-modernizing-whatshide-chrome-extension.html)
