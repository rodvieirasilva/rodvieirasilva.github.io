---
language: en
stream: posts
title: "Building ai-utils: Technology-Agnostic Engineering Checklists for AI Coding Agents"
slug: ai-utils-engineering-checklists
date: 2026-12-10
extra:
  image: static/posts/covers/posts-ai-utils-engineering-checklists.png
tags: ai, agents, checklists, mise, gitleaks, mcp
description: How I started ai-utils to codify repeatable, stack-independent engineering checklists for Frontend, Backend, CLI, TUI, and Desktop projects — ready for both human engineers and AI coding agents.
---

Every time I start a new project — or modernize an older repository — the same foundational details come back around: accessibility, dark/light theming, stripping test IDs from release builds, structured log levels, `mise` task runners, Gitleaks in CI, version stamps linked to GitHub releases, and making the project easy for AI agents to work with.

Instead of repeating those reminders from memory in every prompt, I started **[ai-utils](projects-ai-utils.html)** ([rodvieirasilva/ai-utils](https://github.com/rodvieirasilva/ai-utils)) — a public, modular repository for reusable AI agent instructions, prompt templates, portable skills (`SKILL.md`), and helper scripts.

Here is what we built in this first iteration and the engineering principles behind it.

## 1. Five Stack-Independent Engineering Checklists

Rather than tying rules to a single framework, we created five technology-agnostic guides under `instructions/` that work both when scaffolding a new repo and when auditing an existing one:

- **Frontend (`frontend-checklist.md`):** Splitting business/service rules from UI, design systems and reusable components, WCAG 2.1 AA accessibility, phone and tablet compatibility, dark/light theming, localization (i18n/l10n), PWA readiness, SEO (`robots.txt`, `sitemap.xml`, OG images, `llms.txt`, WebMCP), avoiding N+1 network waterfalls and excessive re-renders, CPU/memory leak profiling, stripping `data-testid` from minified release builds, and a 15-type frontend test catalog.
- **Backend (`backend-checklist.md`):** Separating domain services from transport/storage, OpenAPI specs with interactive Swagger UI docs, committed runnable API request files (`.http` / Hurl / Bruno), frontend-friendly aggregated/batch endpoints to prevent N+1 waterfalls, versioned reversible database migrations, Prometheus/OpenTelemetry RED & USE `/metrics`, trusted reverse-proxy headers (leaving SSL/TLS termination to upstream proxies), and a 12-type backend test catalog.
- **CLI (`cli-checklist.md`):** Library-first design, POSIX/modern flags with a first-class `-o`/`--output json` (and `--json`) flag so AI agents never have to scrape human-formatted output, strict `stdout`/`stderr` separation, atomic file writes, `<cli> update` with a non-blocking outdated-version warning on startup, and an 11-type CLI test catalog.
- **TUI (`tui-checklist.md`):** Headless MVU state architecture, 100% keyboard-driven navigation with a `?` help overlay, `SIGWINCH` responsive resizing (`80×24` to ultrawide), `NO_COLOR`/ASCII fallbacks, panic-safe terminal restoration, file-based structured logs, `<app> update` with an outdated-version indicator, and PTY/snapshot E2E testing.
- **Desktop App (`desktop-app-checklist.md`):** Clean UI/service/OS-adapter separation, native accessibility and HiDPI/multi-monitor support, live OS dark/light mode, OS keychain storage, rotating log files, `<app> update` and `<app> version` commands with outdated-version indicators, offscreen UI tests, and signed packaging.

Since that first iteration the set has grown: a **Bash scripting** checklist for installers and automation, a **mobile app** checklist, and a **build & disk hygiene** guide for projects that build a lot and leave gigabytes behind.

## 2. How a Skill Is Structured

Every checklist is packaged as a portable skill: a folder with a `SKILL.md` that starts with YAML frontmatter (`name` and a `description` that tells the agent *when* to load it), then a "pick the guide" table, a workflow and a few rules.

The workflow is the part that makes it useful to an agent rather than just readable by a human:

1. **Find the files** - they live next to the `SKILL.md`, so the agent lists the directory instead of guessing.
2. **New project:** walk the sections in order while scaffolding, and don't defer testing or release items to "later".
3. **Existing project:** audit item by item, and for each unchecked item decide: fix now, open a tracked issue, or explicitly accept the risk with a one-line reason. Never silently skip.
4. **Report:** group findings by section, mark each item done / gap / accepted, and propose the smallest change that closes a gap.
5. **Stay generic:** the guides apply to any stack, so each item is translated into the framework in use.

That structure is itself the design principle: a checklist is only as good as the decision it forces you to make about each item.

## 3. Core Principles Shared Across Every Checklist

Across all five domains, a few non-negotiable habits show up everywhere:

- **Small files & externalized content:** Split large files early, keep long strings (templates, SQL, prompts, fixtures) in external files, and turn configurable constants into config/parameters/env vars with sensible defaults.
- **Strict quality gates:** Linter, opinionated formatter, automated code duplication checks, **≥ 80% minimum test coverage**, and zero unexpected warnings or errors in browser consoles or `stderr`.
- **Debuggability by design:** Structured logging with configurable log levels (`silent` through `debug`), where `debug` mode surfaces deep diagnostics like SQL query execution plans (`EXPLAIN`), IPC traces, or timing breakdowns without polluting production output.
- **Full release traceability:** Every artifact surfaces its semantic version, short Git commit SHA, and UTC build timestamp linked directly to the corresponding GitHub release or commit, backed by a documented `RELEASE.md`, standardized `mise` tasks, and CI with **Gitleaks** secret scanning (the same security discipline used in [setup-asus](projects-setup-asus.html) and [our Omarchy 4.6 setup](posts-omarchy-4-6-customizing-every-screen.html)).

## 4. Dual Agent Interface: MCP Server or `SKILL.md`

One design choice we baked into the Backend, CLI, and TUI checklists is supporting **both** ways AI agents interact with software today:

- **Built-in MCP server mode:** When a backend API or CLI can expose an MCP server directly (Streamable HTTP for backends, `stdio` for CLIs) on top of the same service layer, MCP-capable agents can use it natively with typed schemas and tool annotations — no extra skill required.
- **Portable `SKILL.md` setup:** For clients that prefer skills over MCP, shipping a concise `SKILL.md` gives the agent exact instructions on endpoints, `--output json` flags, `--dry-run`, authentication, and error handling.

## 5. A Small Quality-of-Life Touch: Repo Icon Auto-Detection

While setting up the repository in Orca ADE, we also added a crisp `512×512` circular **AI** PNG icon at `assets/icon.png` so project sidebars pick up a distinct repo icon automatically instead of falling back to a generic account avatar.

## 6. Installing the Skills

The repository is meant to be consumed by agents, not just read by people. `mise run skills` runs `scripts/install-skills.sh`, which symlinks every skill folder into the three places my tools look for them: OpenCode (`~/.config/opencode/skills`), Antigravity (`~/.gemini/config/skills`) and the shared agents directory (`~/.agents/skills`). The script is idempotent - it replaces its own links instead of duplicating them - and never touches a skill it does not own. `mise run mcp` does the same for the MCP servers, and `mise run test` runs the lint checks plus a Gitleaks scan of the git history.

Explore the full project write-up on the [ai-utils project page](projects-ai-utils.html) or browse the checklists directly on [GitHub](https://github.com/rodvieirasilva/ai-utils).
