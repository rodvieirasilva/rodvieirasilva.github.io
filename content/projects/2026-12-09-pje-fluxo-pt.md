---
title: pje-fluxo
slug: pje-fluxo-pt
date: 2026-12-02
language: pt
translates: projects-pje-fluxo
tags: javascript, jbpm, xml, pje
description: Editor e visualizador interativo em grafo de fluxos jBPM XML do PJe (Processo Judicial Eletrônico), com Monaco Editor e vis-network.
extra:
  archived: true
  language: JavaScript
  repo_url: https://github.com/rodvieirasilva/pje-fluxo
  image: static/projects/pje-fluxo.png
  technologies: ["JavaScript", "Monaco Editor", "vis-network", "jBPM XML", "Playwright", "mise", "GitHub Actions"]
  featured: false
---

**pje-fluxo** é um editor e visualizador interativo no navegador para definições de fluxos **jBPM XML** utilizadas no **PJe (Processo Judicial Eletrônico)**.

## Destaques

- **Monaco Editor** lado a lado com a renderização de grafos via **vis-network**.
- Mapeia automaticamente os tipos de nós jBPM (`start-state`, `end-state`, `decision`, `node`, `process-state`, `task-node`) para formatos visuais distintos e setas direcionadas.
- Já vem carregado com um fluxo judicial real de exemplo (`ANPREV.fluxo.xml`).
- Conta com testes unitários (`node:test` + `@xmldom/xmldom`), teste E2E com Playwright, varredura Gitleaks, tarefas `mise` para capturas/GIF e CI/CD no GitHub Actions.

## Artigo Relacionado

- [pje-fluxo: Enxergando um Fluxo Judicial como Grafo](posts-pje-fluxo-visualizador-jbpm.html)
