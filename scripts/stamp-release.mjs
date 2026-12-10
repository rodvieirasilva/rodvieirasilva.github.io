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

const tagHtml = tag.startsWith("v") && !tag.endsWith("-dev")
  ? `<a href="${REPO_URL}/releases/tag/${tag}" target="_blank" rel="noopener">${tag}</a>`
  : `<span>${tag}</span>`;

const commitHtml = fullCommit
  ? `<a href="${REPO_URL}/commit/${fullCommit}" target="_blank" rel="noopener">${commit}</a>`
  : `<span>${commit}</span>`;

const html = `<div class="br-build-meta" data-release-tag="${tag}" data-release-commit="${commit}" data-release-timestamp="${timestamp}">
  <span>Release ${tagHtml}</span>
  <span aria-hidden="true">·</span>
  <span>Commit ${commitHtml}</span>
  <span aria-hidden="true">·</span>
  <time datetime="${timestamp}">${timestamp}</time>
</div>
`;

fs.writeFileSync(OUT_PATH, html, "utf8");
console.log(`Stamped build info: ${tag} (${commit}) @ ${timestamp}`);
