# AGENTS.md

Guidance for AI coding agents and contributors working on **`rodvieirasilva.github.io`**.

---

## 1. Stack & Essential Commands

- **Static Site Generator:** [Marmite](https://github.com/rochacbruno/marmite) `0.4.3` (Rust + Tera templates), configured in `marmite.yaml`.
- **Toolchain & Tasks:** Managed via [mise](https://mise.jdx.dev/) (`mise.toml`), Node 24, Playwright (`playwright-core` + `@axe-core/playwright`), and Gitleaks.
- **Deployment:** GitHub Actions (`.github/workflows/deploy.yml`) deploys `./site` to GitHub Pages on `master` and `v*` tags, and publishes GitHub Releases on `v*` tags.

```bash
mise run dev            # Stamp build metadata + build + serve with live reload (127.0.0.1:8000)
mise run build          # Stamp build metadata + Marmite build (--check-internal-links true) + copy seo/*
mise run test           # Full unit/content/SEO tests + Playwright E2E/WCAG 2.1 AA/WebMCP tests
mise run test:unit      # Fast unit/content/SEO tests only
mise run gitleaks       # Secret scan (must report 0 leaks)
mise run media          # Regenerate static/og-card.png, docs/screenshot.png, and docs/demo.gif
mise run release:notes  # Preview auto-generated grouped commit release notes
```

---

## 2. Content Architecture & Bilingual Rules (EN & PT-BR)

Every piece of content must be maintained as a paired **English (`en`)** and **Brazilian Portuguese (`pt`)** version linked via `translates:`.

- **Blog Posts (`stream: posts` → `/posts.html`, `/archive.html`, `/posts.rss`):**
  - Stored in `content/YYYY-MM-DD-<slug>.md` with `stream: posts`.
  - **Never** mix project write-ups into `posts.html` or `archive.html`.
- **Projects (`stream: projects` → `/projects.html`, `/projects.rss`):**
  - Stored in `content/projects/YYYY-MM-DD-<slug>.md` (EN) and `content/projects/YYYY-MM-DD-<slug>-pt.md` (PT-BR).
  - Home displays **exactly 6** `featured: true` projects in descending `date` order.
  - `/projects.html` displays **9 items per page** (`pagination: 18` in `marmite.yaml`, i.e., 9 EN + 9 PT-BR), starting with the 6 featured projects in the same priority order. A project only enters that top-6 when `featured: true` is set in its frontmatter - non-featured projects are listed after them.
- **Static Pages:**
  - `content/resume.md` & `content/resume-pt.md`
  - `content/about.md` & `content/about-pt.md`
  - `content/_hero.md` (EN Home intro; PT-BR Home intro lives in `templates/list.html`)
- **Natural PT-BR Style:**
  - Write idiomatic Brazilian Portuguese — avoid literal English calques (e.g., never use *baseado em* for location, *casos de borda*, *portão estrito*, *salvamento offline*, or *guarda contra*).
- **Privacy & Security:**
  - Never include personal phone numbers, private emails/tokens, or credentials in any public file.
  - Dynamic years of experience use `<span data-years-since="2011">15</span>` (computed automatically as `currentYear - 2011`).

---

## 3. Cross-Linking & Internal Linkability (Required)

Keep the site tightly interconnected so readers, search engines, and LLMs can naturally navigate between posts, projects, resume entries, and background:

1. **New Posts → Older Posts & Projects:**
   - Whenever adding a new blog post, link to related older posts and relevant project write-ups (and add a reciprocal link in the related project/post when helpful).
2. **Resume & About → Posts, Projects & Open-Source Contributions:**
   - Link relevant academic work, awards, skills, and technologies in `content/resume.md`, `content/resume-pt.md`, `content/about.md`, and `content/about-pt.md` to their dedicated project write-ups and blog posts (e.g., FACENS thesis → `projects-compiler-with-fuzzy.html`, UFSCar DB → `projects-dadostse-db-ufscar.html`, Omarchy → `projects-setup-asus.html` & `posts-omarchy-4-6-customizing-every-screen.html`).
   - Keep external open-source PRs (e.g., `jdx/mise`, `nushell`, `omacom/omarchy-pkgs`) and official institution/company homepages linked.
3. **Slug & Language Conventions (So Links Never Break):**
   - Regular blog posts (`stream: posts`): `posts-<slug>.html`
   - Project write-ups (`stream: projects`): `projects-<slug>.html` (PT-BR: `projects-<slug>-pt.html`)
   - Static pages: `resume.html` / `resume-pt.html`, `about.html` / `about-pt.html`, `projects.html`, `posts.html`, `archive.html`
   - **Match languages:** English pages must link to English slugs; Portuguese pages must link to Portuguese slugs.
   - Always validate with `mise run build` (Marmite runs `--check-internal-links true` and warns on any broken internal link).

---

## 4. Marmite, Tera & UI Gotchas

- **Do not use `static/custom.css` or `static/custom.js`:** Marmite overwrites them with empty stubs. Custom assets are `static/blue-romantic.css`, `static/blue-romantic.js`, and `static/webmcp.js`.
- **Do not put SEO root files in `static/`:** Marmite overwrites `site/robots.txt` and `site/favicon.ico`. Keep them in `seo/` — `mise run build` copies `seo/*` into `site/` after Marmite runs.
- **Marmite dot-digit preprocessor bug:** Marmite rewrites `.<digit>` (e.g., `v1.0.0` → `v1[0].0`) in raw template text. `scripts/stamp-release.mjs` avoids this via Tera string concatenation (`{{ "v1" ~ "." ~ "0" ~ "." ~ "0" }}`); `scripts/stamp-observability.mjs` escapes dots inside JSON strings as `\u002e`.
- **Optional OpenObserve telemetry:** `scripts/stamp-observability.mjs` writes the gitignored `templates/_observability.html` (included from `templates/base.html`) with `window.__OO_RUM_CONFIG__`; `static/observability.js` stays inert without a RUM token and only probes/loads the SDK when the OpenObserve `/healthz` answers and the origin is allowlisted (defaults: local dev server + `https://rodvieirasilva.github.io`). The public GitHub Pages build gets the token from the `OBSERVABILITY_RUM_TOKEN` Actions secret — off-LAN visits fail the probe silently. Never commit `.env` / `.env.local` with the token, and never make telemetry able to break the page.
- **Tera engine limits:** `{% set %}` inside `{% if %}` is block-scoped (use `{% set_global %}` or inline expressions); `now()` and `| filter(...)` are not registered in Marmite's Tera build.
- **Social previews & sharing:** every post renders a LinkedIn share button (`templates/content.html`). The preview text and image come from the Open Graph tags: `og:title` (post title + site name), `description`, and `og:image`. Marmite uses the first image in the post body; if the post has none, set `extra.image` in the frontmatter. Never leave a post without an image: the fallback is `static/og-card.png`, which contains the profile avatar and looks wrong when shared. To create a title cover for a post without images, run `mise run covers` (generates `static/posts/covers/posts-<slug>.png` with `scripts/generate-post-covers.mjs`) and add:
  ```yaml
  extra:
    image: static/posts/covers/posts-<slug>.png
  ```
  `tests/unit/site.test.mjs` asserts every post has an absolute `og:image`, an `og:title` and a description. Twitter uses the same values through the `twitter:*` tags, and Facebook/LinkedIn read the Open Graph ones (`og:url`, `og:type`, `og:site_name`, `og:locale`, `article:published_time`, `article:author` are already emitted).
- **Navigation order:** Header tabs must remain in exact order: `Home · Projects · Posts · Resume · About` (`Início · Projetos · Posts · Currículo · Sobre`), enforced by `tests/e2e/site.spec.mjs`.
- **Footer:** Keep `Built with Marmite` (no "Blue Romantic" text in the footer) plus the auto-stamped release tag, commit SHA, and UTC timestamp (`templates/_build_info.html`, gitignored).

---

## 5. Playbook: Creating a New Post or Project

### Creating a New Blog Post (`stream: posts`)

1. **Create paired EN and PT-BR files** in `content/`:
   - EN: `content/YYYY-MM-DD-<en-slug>.md`
   - PT-BR: `content/YYYY-MM-DD-<pt-slug>.md`
2. **Required frontmatter:**
   ```yaml
   ---
   language: en          # or pt
   stream: posts
   title: "Post Title"
   slug: my-post-slug    # Marmite generates posts-my-post-slug.html
   date: YYYY-MM-DD
   translates: posts-my-en-slug  # PT-BR file only (include the `posts-` prefix)
   tags: rust, linux, cloud
   description: Concise 1–2 sentence summary for cards, search snippets, and SEO.
   ---
   ```
3. **Cross-link before finishing:**
   - Link to related older posts (`posts-<slug>.html`) and relevant projects (`projects-<slug>.html` / `projects-<slug>-pt.html`) matching the post's language.
   - Add a reciprocal link in the related project write-up or in `about.md` / `about-pt.md` when relevant.
4. **Quality & verification:**
   - Give the post a social image: use an image in the body, or `mise run covers` + `extra.image` (see the social-preview note in section 4).
   - Keep PT-BR idiomatic (no literal English calques) and never expose private data.
   - Run `mise run test && mise run gitleaks` (verifies `--check-internal-links true`, search index, E2E, WCAG 2.1 AA, and 0 secrets).

### Creating a New Project (`stream: projects`)

1. **Create paired EN and PT-BR files** in `content/projects/`:
   - EN: `content/projects/YYYY-MM-DD-<slug>.md`
   - PT-BR: `content/projects/YYYY-MM-DD-<slug>-pt.md`
2. **Add a preview screenshot** (when available) under `static/projects/<slug>.png`.
3. **Required frontmatter:**
   ```yaml
   ---
   title: Project Name
   slug: my-project          # PT-BR: my-project-pt -> projects-my-project-pt.html
   date: YYYY-MM-DD
   language: en              # or pt
   translates: projects-my-project  # PT-BR file only
   tags: rust, cli, linux
   description: Concise summary (avoid unescaped quotes).
   extra:
     language: Rust
     repo_url: https://github.com/rodvieirasilva/my-project
     home_url: https://example.com   # optional
     image: static/projects/my-project.png  # optional
     technologies: ["Rust", "SQLite", "Playwright"]
     badge: "1,000+ users"           # optional highlight pill
     archived: false                 # true for historical/unmaintained projects -> "Archived" pill
     since: "2010"                   # project origin year -> dynamic "N+ years" pill
     featured: false                 # true only for the top 6 Home projects
   ---
   ```
4. **Maintain featured & pagination priority:**
   - Home must keep **exactly 6** `featured: true` projects in descending `date` order.
   - If the new project is **not** featured, set its `date` earlier than the 6th featured project so `/projects.html` continues to lead with the 6 featured projects.
   - If promoting a new project into the top 6 featured slots, demote one existing featured project (`featured: false`), update the top-6 order assertion in `tests/e2e/site.spec.mjs`, and regenerate `docs/screenshot.png` & `docs/demo.gif` via `mise run media`.
5. **Cross-link & SEO:**
   - Link the new project from `content/resume.md` / `content/resume-pt.md` (Open-Source Contributions or relevant section) and `content/about.md` / `content/about-pt.md` if applicable.
   - Link any related blog post (`posts-<slug>.html`) from a `## Related Post` / `## Artigo Relacionado` section.
   - Add major/featured projects to `seo/llms.txt`.
6. **Verify:** Run `mise run test && mise run gitleaks`.

---

## 6. Verification & Release Workflow

Before committing or cutting a release (see `RELEASE.md` for full details):

1. Run `mise run test` (unit/SEO tests + Playwright desktop/tablet/mobile + WCAG 2.1 AA via `@axe-core/playwright` + zero console warnings/errors + WebMCP).
2. Run `mise run gitleaks` (must pass with 0 leaks).
3. Commit and push to `master` — GitHub Actions automatically verifies and deploys `./site` to GitHub Pages (updating the footer commit SHA and UTC timestamp).
4. **Version tagging (`vX.Y.Z`) is optional for regular posts:**
   - **New blog post or small content edit:** Pushing to `master` is enough to publish live; tagging is optional unless you want a dedicated GitHub Release and updated footer version tag.
   - **New feature, new project, or notable site change:** Recommended to create an annotated SemVer tag (`git tag -a vX.Y.Z -m "..."`) and push it (`git push origin vX.Y.Z`) so GitHub Actions publishes a GitHub Release with grouped commit notes via `scripts/generate-release-notes.mjs` and stamps the new tag in the footer.
