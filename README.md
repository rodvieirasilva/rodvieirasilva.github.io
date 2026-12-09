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
