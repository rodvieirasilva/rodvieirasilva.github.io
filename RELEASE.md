# Release & Update Process

This guide documents how to update content, verify changes locally, and publish a versioned release to **[https://rodvieirasilva.github.io](https://rodvieirasilva.github.io)**.

---

## 1. Updating Content

### Blog Posts (`stream: posts`, EN & PT-BR)
- Create Markdown files under `content/` using the `YYYY-MM-DD-slug.md` naming convention with `stream: posts` in frontmatter.
- Link English and Brazilian Portuguese pairs using `language: en` / `language: pt` and `translates: posts-<en-slug>` in frontmatter.

### Projects (`stream: projects`)
- Add paired EN and PT-BR write-ups under `content/projects/`:
  - `content/projects/YYYY-MM-DD-<slug>.md` (`language: en`)
  - `content/projects/YYYY-MM-DD-<slug>-pt.md` (`language: pt`, `translates: projects-<slug>`)
- Include `extra` metadata: `language`, `repo_url`, optional `home_url`, `image` (saved under `static/projects/`), `technologies` array, optional `badge`, and `featured: true|false`.
- Featured projects on the homepage are ordered by `date` descending (keep 6 featured projects for a full 3×2 grid).

### Resume, About & SEO
- Update `content/resume.md` and `content/resume-pt.md` (keep private phone numbers excluded).
- Update `content/about.md` and `content/about-pt.md` as needed.
- If adding major pages or featured projects, update `seo/llms.txt` accordingly.
- Note: years of experience are computed automatically (`now - 2011`) via `<span data-years-since="2011">` and `static/blue-romantic.js`.

---

## 2. Local Preview & Verification

Ensure tools and dependencies are installed via [mise](https://mise.jdx.dev/):

```bash
mise install
mise run install
```

Preview locally with live reload:

```bash
mise run dev
# Opens on http://127.0.0.1:8000
```

Run the full verification suite before committing:

```bash
# 1. Build (stamps release tag, commit SHA, UTC timestamp + Marmite build + internal link check)
mise run build

# 2. Unit/content/SEO tests + Playwright E2E (desktop, tablet, mobile, WCAG 2.1 AA, WebMCP, zero console warnings)
mise run test

# 3. Secret scan
mise run gitleaks
```

If visual changes affect the homepage or social card, regenerate media assets:

```bash
mise run media   # Regenerates static/og-card.png, docs/screenshot.png, and docs/demo.gif
```

---

## 3. Footer Build Provenance

Every build runs `scripts/stamp-release.mjs` before Marmite renders the templates, generating `templates/_build_info.html` (gitignored) with:

- **Release Tag:** Latest git tag (`git describe --tags --abbrev=0`, or `RELEASE_TAG` env var), linked to GitHub Releases.
- **Commit SHA:** Short commit hash (`git rev-parse --short HEAD`), linked to the exact GitHub commit.
- **Release Timestamp:** Build time in UTC ISO-8601 format (`YYYY-MM-DDTHH:MM:SSZ`).

---

## 4. Cutting a Release

1. Commit your verified changes to `master`:

```bash
git status
git add .
git commit -m "feat: describe your update"
```

2. Create an annotated SemVer tag (`vMAJOR.MINOR.PATCH`):

```bash
git tag -a v1.1.0 -m "v1.1.0: short summary of changes"
```

3. Push both `master` and the tag:

```bash
git push origin master
git push origin v1.1.0
```

---

## 5. Automated CI/CD Pipeline

Pushing to `master` or pushing a `v*` tag triggers `.github/workflows/deploy.yml`:

1. **`Gitleaks Secret Scan`** — scans full git history for leaked secrets.
2. **`Build & Test (Unit + E2E)`** — installs tools via `mise`, stamps footer build provenance (`tag`, `commit`, `UTC timestamp`), builds with Marmite (`--check-internal-links true`), runs unit tests and Playwright E2E/a11y/WebMCP tests, and uploads `./site`.
3. **`Deploy to GitHub Pages`** — deploys the verified artifact to `https://rodvieirasilva.github.io/`.
4. **`Create GitHub Release`** *(on `v*` tags only)* — runs `scripts/generate-release-notes.mjs` to auto-generate grouped commit release notes (`Features`, `Fixes`, `Documentation`, `Other Changes`, plus full changelog link) and publishes the GitHub Release. You can preview notes locally with `mise run release:notes`.

Monitor the run from the terminal:

```bash
gh run list --limit 5
gh run watch --exit-status
```

---

## 6. Rollback

To roll back to a previous release tag:

```bash
git revert <bad-commit-sha>
git push origin master
```

GitHub Actions will automatically verify and redeploy the reverted state to GitHub Pages.
