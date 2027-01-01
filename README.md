# rodvieirasilva.github.io

Personal homepage, resume, and project portfolio of **Rodrigo Vieira da Silva**, built with **[Marmite](https://github.com/rochacbruno/marmite)**, styled with a **Blue Romantic** design system (midnight dark & moonlit light modes), and automated with **mise**, **Playwright**, **Gitleaks**, and **GitHub Actions**.

Live site: **[https://rodvieirasilva.github.io](https://rodvieirasilva.github.io)**

![Homepage Demo](docs/demo.gif)

## Stack & Features

- **Static Site Generator:** [Marmite](https://github.com/rochacbruno/marmite) (Rust, Tera templates, Markdown content, RSS/JSON feeds, sitemap, client-side search)
- **Design System:** **Blue Romantic** — deep midnight-sapphire dark theme and moonlit porcelain light theme with editorial serif (`Playfair Display`) + humanist sans (`Plus Jakarta Sans`) typography
- **Toolchain & Task Runner:** [mise](https://mise.jdx.dev/) (`marmite`, `node`, `gitleaks`)
- **Testing:** Build & content integrity tests (`node:test`) + Playwright headless Chromium E2E tests
- **Security:** Secret scanning with [Gitleaks](https://github.com/gitleaks/gitleaks)
- **Auto-Generated Media:** `mise run screenshot` and `mise run gif` using Playwright + `ffmpeg`
- **CI/CD:** GitHub Actions pipeline running Gitleaks, Marmite build, unit + E2E tests, and deploying directly to **GitHub Pages**

## Prerequisites

- [mise](https://mise.jdx.dev/)
- Chromium/Chrome (or Playwright Chromium) and `ffmpeg` (for generating the demo GIF)

## Quick Start

```bash
mise trust
mise install
mise run install
mise run dev
```

Open [http://127.0.0.1:8000](http://127.0.0.1:8000) in your browser.

## `mise` Commands

| Command | Description |
| --- | --- |
| `mise run install` | Install Node dependencies for tests and media scripts |
| `mise run build` | Build the static site into `./site` with internal link checks |
| `mise run dev` | Build, watch, and serve locally on `http://127.0.0.1:8000` |
| `mise run test` | Run build/content tests and Playwright E2E tests |
| `mise run test:unit` | Run build and content integrity tests |
| `mise run test:e2e` | Run Playwright end-to-end browser tests |
| `mise run gitleaks` | Scan the repository for leaked secrets |
| `mise run screenshot` | Capture `docs/screenshot.png` |
| `mise run gif` | Generate animated `docs/demo.gif` |
| `mise run media` | Generate both `docs/screenshot.png` and `docs/demo.gif` |

## Optional local OpenObserve telemetry

The site can send real-user monitoring (RUM) and browser logs to a self-hosted OpenObserve when it is reachable from the browser (i.e. inside the homelab LAN). On the public internet the endpoint does not resolve, the reachability probe fails quietly and nothing is sent — the page works exactly the same.

```bash
cp .env.example .env.local     # gitignored
# set OBSERVABILITY_RUM_TOKEN (Data -> Data sources -> Real User Monitoring)
mise run dev                  # http://127.0.0.1:8000
```

The deployed GitHub Pages build receives the RUM token from the `OBSERVABILITY_RUM_TOKEN` GitHub Actions secret, so opening https://rodvieirasilva.github.io from inside the LAN also reports. The token is a browser-visible RUM client token, not a server credential.

How it works:
- `scripts/stamp-observability.mjs` reads `OBSERVABILITY_*` from the environment, `.env` and `.env.local`, and writes the gitignored `templates/_observability.html` with `window.__OO_RUM_CONFIG__`.
- `static/observability.js` returns immediately unless a RUM token is configured and enabled; when enabled it first probes `http(s)://<OBSERVABILITY_SITE>/healthz` (or the HTTPS candidate `OBSERVABILITY_HTTPS_SITE` when the page itself is HTTPS, since browsers block mixed content) with a short timeout. Only if OpenObserve answers does it load the vendored SDKs (`static/vendor/openobserve-rum.js` and `openobserve-logs.js`, v0.4.4) and start sending events to `_rumdata` / `_rumlog`. Any failure is swallowed — telemetry can never break the page.
- It only runs from origins listed in `OBSERVABILITY_ALLOWED_ORIGINS` (default `http://127.0.0.1:8000,http://localhost:8000,https://rodvieirasilva.github.io`), which must also be allowed in OpenObserve's `ZO_CORS_ALLOWED_ORIGINS`.
- Custom events: `blog:view`, `blog:theme_toggle`, `blog:lang_toggle`, `blog:search_toggle`; context: `app`, `git_sha`, `release_datetime`, plus `service`/`env`/`version` on every event.

## Project Structure

```text
rodvieirasilva.github.io/
├── .github/workflows/deploy.yml   # CI/CD: Gitleaks, build, tests, E2E, GitHub Pages deploy
├── .gitleaks.toml                 # Gitleaks configuration
├── content/                       # Markdown pages, hero, and posts
│   ├── _hero.md
│   ├── projects.md
│   ├── resume.md
│   ├── about.md
│   └── 2026-12-09-welcome-to-my-new-home.md
├── docs/
│   ├── demo.gif                   # Auto-generated animated walkthrough
│   └── screenshot.png             # Auto-generated homepage screenshot
├── scripts/
│   ├── generate-media.mjs         # Playwright + ffmpeg screenshot/GIF generator
│   └── serve-site.mjs             # Local HTTP preview server for tests/media
├── static/
│   ├── avatar.jpg                 # GitHub avatar
│   ├── blue-romantic.css          # Blue Romantic design system stylesheet
│   └── blue-romantic.js           # Theme toggle, mobile menu, active tab highlight
├── templates/                     # Custom Marmite Tera templates
├── tests/
│   ├── unit/site.test.mjs         # Build & content integrity tests
│   └── e2e/site.spec.mjs          # Playwright E2E browser tests
├── marmite.yaml                   # Marmite site configuration
├── mise.toml                      # Tools and tasks managed by mise
└── package.json
```

## License

Apache-2.0 — see [LICENSE](LICENSE).
