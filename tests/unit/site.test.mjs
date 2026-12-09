import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SITE_DIR = path.resolve(__dirname, "../../site");

function readSiteFile(relPath) {
  const fullPath = path.join(SITE_DIR, relPath);
  assert.ok(fs.existsSync(fullPath), `Expected generated file to exist: ${relPath}`);
  return fs.readFileSync(fullPath, "utf8");
}

test("generates required pages, feeds, sitemap, and manifest", () => {
  const requiredFiles = [
    "index.html",
    "projects.html",
    "resume.html",
    "about.html",
    "archive.html",
    "index.rss",
    "index.json",
    "sitemap.xml",
    "marmite.json",
    "urls.json",
    "static/avatar.jpg",
    "static/blue-romantic.css",
    "static/blue-romantic.js",
  ];

  for (const file of requiredFiles) {
    assert.ok(
      fs.existsSync(path.join(SITE_DIR, file)),
      `Missing expected output file: ${file}`
    );
  }
});

test("marmite.json contains expected site metadata, pages, and posts", () => {
  const manifest = JSON.parse(readSiteFile("marmite.json"));
  assert.equal(manifest.config.name, "Rodrigo Vieira da Silva");
  assert.equal(manifest.config.url, "https://rodvieirasilva.github.io");

  const pageSlugs = manifest.pages.map((p) => p.slug);
  assert.ok(pageSlugs.includes("projects"));
  assert.ok(pageSlugs.includes("resume"));
  assert.ok(pageSlugs.includes("about"));
  assert.ok(manifest.posts.length >= 1, "Expected at least one blog post");
});

test("homepage and portfolio include key projects and Blue Romantic theme", () => {
  const indexHtml = readSiteFile("index.html");
  assert.match(indexHtml, /Rodrigo Vieira da Silva/);
  assert.match(indexHtml, /static\/avatar\.jpg/);
  assert.match(indexHtml, /soundthis/);
  assert.match(indexHtml, /whatshide/);
  assert.match(indexHtml, /pje-fluxo/);

  const projectsHtml = readSiteFile("projects.html");
  for (const repo of ["soundthis", "mymessages", "phonecam", "whatshide", "pje-fluxo", "uback"]) {
    assert.match(projectsHtml, new RegExp(repo), `Expected project ${repo} on projects.html`);
  }
});

test("resume page includes work history and education without exposing private phone numbers", () => {
  const resumeHtml = readSiteFile("resume.html");
  for (const keyword of ["Markmonitor", "Galileu Hub", "Economatica", "TRF3", "FACENS", "USP/Esalq"]) {
    assert.match(resumeHtml, new RegExp(keyword), `Expected ${keyword} in resume.html`);
  }
  assert.doesNotMatch(resumeHtml, /99777-?1897/, "Personal phone number must not appear in public HTML");
});
