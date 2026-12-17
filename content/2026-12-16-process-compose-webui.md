---
language: en
stream: posts
title: "How I Replaced Three process-compose TUIs with One Browser Tab"
slug: process-compose-webui
date: 2026-12-16
extra:
  mermaid: true
tags: homelab, process-compose, go, svelte, self-hosting, observability, mcp
description: From three process-compose terminals on a phone to one aggregating web UI - and what a blank screen taught me about end-to-end tests.
---

I was on the couch, phone in hand, with three process-compose TUIs open - one for the Moto G8 Power, one for the Ryzen NAS, one for the Dragonboard - and I still could not answer a simple question: **what is actually running right now?**

Worse: one of those TUIs showed a process as green `Running` while the service behind it was completely stuck. Green meant "the process exists", not "the process works".

That was the moment I stopped juggling terminals and wrote a web UI.

## Where this came from

The homelab moved houses before: from a DragonBoard to a rooted phone, described in [From DragonBoard to Moto G8 Power](posts-homelab-from-dragonboard-to-motog8power.html). Then the pieces multiplied - [phone-status](projects-phone-status.html) watching the phone, [mymessages](projects-mymessages.html) indexing messages on the Ryzen, process-compose supervising all of it on three different machines.

Every machine had its own terminal, its own process list and its own idea of "healthy".

## The TUI is great - until it isn't

process-compose's TUI is genuinely good. Keyboard shortcuts, logs, restart, a dependency graph - everything you need when you are sitting at one machine.

My homelab is the opposite of that:

- **Three hosts, three sessions.** Each TUI knows only its own machine.
- **The terminal is a phone.** Termux over SSH, a keyboard covering half the screen, no mouse.
- **No shared view.** To see the whole homelab I had to remember what I saw two tabs ago.
- **No history.** A process that crashed and recovered looks exactly like one that never crashed.
- **"Running" is a lie.** A process can be alive and useless.

## Looking for an alternative

I looked at what already existed. [Oxmgr](https://github.com/Vladimir-Urik/OxMgr) got the layout right - a process table grouped by namespace, a right drawer with logs, a dark, dense interface. [Arcane](https://github.com/getarcaneapp/arcane) got the look right - dark-first glass UI. [Dagu](https://github.com/dagu-org/dagu) I studied and deliberately did not copy: it is a workflow scheduler for jobs that finish, the wrong model for long-running services.

None of them replaces process-compose, because process-compose is the thing actually keeping the services alive. What was missing was not another supervisor - it was **a window into the supervisors I already had**. Their API already speaks HTTP; the missing piece was a browser.

## What I built

```mermaid
flowchart LR
  B["Browser<br/>phone or desktop"] --> W["process-compose-webui<br/>Go BFF :18081"]
  W --> P1["process-compose<br/>Moto G8"]
  W --> P2["process-compose<br/>Ryzen NAS"]
  W --> P3["process-compose<br/>Dragonboard"]
```

A small Go BFF serves the Svelte 5 + TanStack Query frontend and proxies each configured instance:

- **Config as code** - `config.yaml` lists instances (`id`, `label`, `api_url`, `token_env` or `no_auth`), with env and flag overrides.
- **One view for N hosts** - `/api/cluster` aggregates every instance in one call; the instance switcher narrows it, and `?instance=` makes the view shareable.
- **Per-instance everything** - drawer with Logs / Details / History, dependency graph, start/restart/stop, WebSocket bridges for live state and logs.
- **History** - process-compose has no history endpoint, so the BFF records state transitions per instance to a JSONL file. A crash that already recovered is still on screen.
- **Tokens stay server-side** - the browser never sees `X-PC-Token-Key`.
- **MCP aggregator** - the same server exposes every instance as MCP tools, so coding agents use one endpoint instead of three.

![Process table with two instances](static/posts/process-compose-webui/processes.png)

## The blank screen that no linter caught

The first build rendered a blank page. The console said it all:

> `Uncaught Error: No QueryClient was found in Svelte context. Did you forget to wrap your component with QueryClientProvider?`

The provider was there - but it was *inside* `App.svelte`'s template, while the queries were created in `App.svelte`'s own script. The script runs before the template, so every query was created outside the provider's context. Moving the provider into a root component above `App` fixed it.

What bothered me is that **every check was green**. `svelte-check` and `vite build` are static - they never execute the app. And the E2E test only did `curl` and grepped the HTML for a string: a single-page app always returns its shell, blank screen or not.

So I added the layer that was missing: Playwright journeys that open the real page and **fail on any unexpected `console.error`, `console.warn` or uncaught exception** - plus a headless DOM check in the shell-based E2E so even a machine without Playwright notices an empty render.

## Ports, health - and the N+1 trap

Two columns were lying for a different reason. The processes table showed `-` for Ports and Health because process-compose's list API simply does not include them. Ports live behind `/process/ports/{name}` - one call per process.

Doing that from the browser would be a textbook N+1: 30 processes, 30 requests, every refresh. The engineering guides I keep in `ai-utils` call this out explicitly, so the fix went the other way: a BFF endpoint fans out to the instances (cached for 30 seconds) and the browser makes **one** call per instance. The server does the N+1 once; the client never does.

Health turned out to be a mapping problem: the API exposes `is_ready` and `has_ready_probe`, not `health`. The column now shows the readiness the process-compose already knows.

## Running is not ready

The same lesson came back from the other side of the homelab. The mymessages service on the NAS looked green while it was stuck: `/healthz` returned a hardcoded `ok`. We changed `/readyz` to probe the database with a non-blocking lock and a trivial query, added a `[watchdog]` that exits after repeated failed probes, and configured readiness/liveness probes in process-compose. Now a hung process is restarted instead of being displayed as healthy.

A green dot is a claim. Probes make it mean something.

## What I learned

- **Aggregate on the server, not in the browser.** The browser should make one call, not N.
- **The URL is the router you already have.** Search, filter, drawer tab and log filter all live in the query string now - sharing a view is copying a link.
- **A build that passes is not an app that runs.** Test what the user sees, in a browser, and treat console errors as failures.
- **One source of truth per thing.** The logo is one SVG that generates every asset; the OpenAPI spec is generated from the route table.
- **"Running" needs a second opinion.** Readiness, liveness and a watchdog are cheap; debugging a silent hang is not.

## What is next

A fully backend-free mode - open the HTML, put the instances in the URL fragment and talk to the APIs directly - is possible in the UI, but process-compose does not send CORS headers (I verified: no `Access-Control-Allow-Origin`, and the preflight returns 404). It would need a CORS-enabled proxy in front, and WebSocket auth has the same problem, since browsers cannot send custom headers on a WebSocket. For now the BFF stays - it is one small binary.

The project is [process-compose-webui](projects-process-compose-webui.html), and the README has the full configuration reference.
