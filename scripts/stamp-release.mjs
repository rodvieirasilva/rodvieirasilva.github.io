import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, "..");
const OUT_PATH = path.join(ROOT_DIR, "templates", "_build_info.html");
const REPO_URL = "https://github.com/rodvieirasilva/rodvieirasilva.github.io";

function git(args, fallback = "") {
  try {
    return execFileSync("git", args, { cwd: ROOT_DIR, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim();
  } catch {
    return fallback;
  }
}

const tag = process.env.RELEASE_TAG || git(["describe", "--tags", "--abbrev=0"], "v0.0.0-dev");
const commit = git(["rev-parse", "--short", "HEAD"], "local");
const fullCommit = git(["rev-parse", "HEAD"], "");
const timestamp = new Date().toISOString().replace(/\.\d{3}Z$/, "Z");

// Marmite's template preprocessor rewrites `.<digit>` (e.g. `v1.0.0` -> `v1[0].0`)
// across raw template text. Splitting dots into Tera string concatenations avoids it.
const teraSafe = (s) => `{{ "${s.replaceAll('"', '\\"').replaceAll(".", '" ~ "." ~ "')}" }}`;

const safeTag = teraSafe(tag);
const safeCommit = teraSafe(commit);
const safeFullCommit = teraSafe(fullCommit);
const safeTimestamp = teraSafe(timestamp);

const tagHtml = tag.startsWith("v") && !tag.endsWith("-dev")
  ? `<a href="${REPO_URL}/releases/tag/${safeTag}" target="_blank" rel="noopener">${safeTag}</a>`
  : `<span>${safeTag}</span>`;

const commitHtml = fullCommit
  ? `<a href="${REPO_URL}/commit/${safeFullCommit}" target="_blank" rel="noopener">${safeCommit}</a>`
  : `<span>${safeCommit}</span>`;

const html = `<div class="br-build-meta" data-release-tag="${safeTag}" data-release-commit="${safeCommit}" data-release-timestamp="${safeTimestamp}">
  <span>Release ${tagHtml}</span>
  <span aria-hidden="true">·</span>
  <span>Commit ${commitHtml}</span>
  <span aria-hidden="true">·</span>
  <time datetime="${safeTimestamp}">${safeTimestamp}</time>
</div>
`;

fs.writeFileSync(OUT_PATH, html, "utf8");
console.log(`Stamped build info: ${tag} (${commit}) @ ${timestamp}`);
