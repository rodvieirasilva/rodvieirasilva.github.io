---
language: en
stream: posts
title: "pje-fluxo: Seeing a Judicial Workflow as a Graph"
slug: pje-fluxo-jbpm-visualizer
date: 2026-12-13
extra:
  image: static/posts/covers/posts-pje-fluxo-jbpm-visualizer.png
tags: javascript, jbpm, xml, pje, monaco, vis-network
description: A small browser tool that parses PJe's jBPM XML workflow definitions and draws them as an interactive graph next to a Monaco editor - built because reading a 5,000-line XML flow by hand is not a good use of anyone's afternoon.
---

In the Brazilian judicial system, a lot of process logic lives in **jBPM XML** files: the workflow definition of the PJe (*Processo Judicial Eletrônico*). They describe states, decisions, tasks and transitions - and they are read by machines and maintained by people. The problem is that a real workflow is thousands of lines of XML, and understanding it by scrolling means holding the whole graph in your head.

I wrote **pje-fluxo** to stop doing that: a browser tool that shows the XML on one side (Monaco Editor, the one from VS Code) and the flow as an interactive graph on the other (vis-network). Edit the XML, click update, and the graph redraws. It is at [rodvieirasilva/pje-fluxo](https://github.com/rodvieirasilva/pje-fluxo).

## What It Does

The parser reads the jBPM XML and maps each node type to a distinct visual shape:

- `start-state` and `end-state` - circles, the entry and exit of the flow
- `decision` - an ellipse, because a decision is where the flow forks
- `node`, `process-state` and `task-node` - boxes of different roles
- transitions - directed arrows between nodes

That mapping sounds trivial until you try it: the point of a good visualization is that you recognize the *kind* of node before you read its label. A decision being an ellipse is not decoration - it is the shape of the question.

The repository ships with `ANPREV.fluxo.xml`, a real judicial workflow, preloaded. Open the page and you are already looking at something real, instead of a hello-world.

## Why a Local Tool

A judicial workflow file can contain the names of internal states, task descriptions and routing rules of a real court process. Uploading that to some random online graph viewer is not something I would do, and I did not want anyone else to have to. pje-fluxo is a static page: the XML never leaves the browser. There is no backend, no telemetry, no account.

That also makes it easy to run: `mise run dev` starts a tiny local server, and the deployed page is just static files.

## How It Is Built

No framework, no build step beyond plain JavaScript:

- `src/parser.js` turns the XML into nodes and edges using `@xmldom/xmldom` - the same parser in tests and in the browser.
- Monaco Editor and vis-network are loaded as browser assets.
- `scripts/serve.mjs` is the local server; `mise` tasks wrap install, dev, tests, Gitleaks and the screenshot/GIF generation.

The tests are deliberately two-layered: unit tests (`node:test` + xmldom) for the parser, where the real logic lives, and a Playwright E2E test that opens the page, loads the example and checks the graph renders. The parser is the part that can silently break on an unusual XML; the E2E is the part that proves the user can still see it.

## What I Learned

- **A parser plus a renderer is a respectable product.** You do not need a framework to make a useful tool.
- **Shape is semantics.** Choosing the visual encoding is part of understanding the domain.
- **Local-first is a privacy feature.** For anything that touches judicial process data, it is the only acceptable default.
- **Two layers of tests, two kinds of trust.** Unit tests trust the logic; E2E trusts the experience.

It is a small tool, and it stays small on purpose. The project is on the [pje-fluxo page](projects-pje-fluxo.html).

## Related Pages

- Project: [pje-fluxo](projects-pje-fluxo.html)
- The site rebuild that also came from this repository era: [Welcome to My New Home on the Web](posts-welcome-to-my-new-home-on-the-web.html)
- [My resume](resume.html)
