---
language: en
title: Many Equations
slug: manyequations
date: 2026-12-08
tags: typescript, react, math, firebase, vite
description: Study, create, compute, plot, and share mathematical and scientific equations with KaTeX, Chart.js, and sandboxed mathjs evaluation.
extra:
  language: TypeScript
  home_url: https://manyequations.web.app
  image: static/projects/manyequations.png
  technologies: ["TypeScript", "React 19", "Vite", "Tailwind CSS", "TanStack Query", "TanStack Router", "KaTeX", "Chart.js", "mathjs", "Firebase"]
  featured: true
---

**Many Equations** is an interactive web platform to study, create, compute, plot, and share mathematical and scientific equations — live at [manyequations.web.app](https://manyequations.web.app).

## Highlights

- **Safe Math Evaluation & Charting:** Sandboxed formula execution with `mathjs` (zero `eval()`), live **KaTeX** rendering, and interactive **Chart.js** plotting across variables with light/dark adaptive themes.
- **Instant Fuzzy Search & Multi-Language (`EN`, `PT-BR`, `ES`):** Client-side `fuse.js` search across titles, `#tags`, formulas, and variables, plus 62 physical quantities and 63 SI units.
- **Authoring, Forking & Deep Links:** TipTap rich-text authoring, shareable kebab-case slugs, deep-linkable calculator query parameters, Schema.org `MathSolver` JSON-LD, and one-click Markdown/JSON export.
