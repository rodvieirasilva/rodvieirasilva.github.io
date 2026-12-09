---
title: Many Equations
slug: manyequations-pt
date: 2026-12-08
language: pt
translates: projects-manyequations
tags: typescript, react, math, firebase, vite
description: Estude, crie, calcule, plote gráficos e compartilhe equações matemáticas e científicas com KaTeX, Chart.js e avaliação segura em mathjs.
extra:
  language: TypeScript
  home_url: https://manyequations.web.app
  image: static/projects/manyequations.png
  technologies: ["TypeScript", "React 19", "Vite", "Tailwind CSS", "TanStack Query", "TanStack Router", "KaTeX", "Chart.js", "mathjs", "Firebase"]
  featured: true
---

**Many Equations** é uma plataforma web interativa para estudar, criar, calcular, plotar gráficos e compartilhar equações matemáticas e científicas — disponível em [manyequations.web.app](https://manyequations.web.app).

## Destaques

- **Cálculo Seguro e Gráficos Interativos:** Avaliação de fórmulas em sandbox com `mathjs` (sem `eval()`), renderização em **KaTeX** e gráficos interativos com **Chart.js** adaptáveis a tema claro/escuro.
- **Busca Instantânea e Multilíngue (`EN`, `PT-BR`, `ES`):** Busca fuzzy no cliente com `fuse.js` por títulos, `#tags`, fórmulas e variáveis, além de catálogo com 62 grandezas físicas e 63 unidades do SI.
- **Criação, Fork e Deep Links:** Editor rich-text TipTap, slugs amigáveis, parâmetros de URL para cálculos diretos, JSON-LD `MathSolver` e exportação em Markdown/JSON.
