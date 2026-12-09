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

test("marmite.json contains expected site metadata, pages, and project blog posts", () => {
  const manifest = JSON.parse(readSiteFile("marmite.json"));
  assert.equal(manifest.config.name, "Rodrigo Vieira da Silva");
  assert.equal(manifest.config.url, "https://rodvieirasilva.github.io");

  const pageSlugs = manifest.pages.map((p) => p.slug);
  assert.ok(pageSlugs.includes("resume"));
  assert.ok(pageSlugs.includes("about"));

  const projectPosts = manifest.posts.filter((p) => p.stream === "projects");
  assert.ok(projectPosts.length >= 6, `Expected at least 6 project posts, got ${projectPosts.length}`);
  assert.ok(projectPosts.some((p) => p.slug === "projects-soundthis"));
  assert.ok(projectPosts.some((p) => p.slug === "projects-whatshide"));
  assert.ok(projectPosts.some((p) => p.slug === "projects-pje-fluxo"));
});

test("homepage and projects stream render project cards linking to posts and repos", () => {
  const indexHtml = readSiteFile("index.html");
  assert.match(indexHtml, /Rodrigo Vieira da Silva/);
  assert.match(indexHtml, /static\/avatar\.jpg/);
  assert.match(indexHtml, /projects-soundthis\.html/);
  assert.match(indexHtml, /projects-whatshide\.html/);
  assert.match(indexHtml, /projects-pje-fluxo\.html/);
  assert.match(indexHtml, /https:\/\/github\.com\/rodvieirasilva\/soundthis/);

  const projectsHtml = readSiteFile("projects.html");
  for (const repo of ["soundthis", "mymessages", "phonecam", "whatshide", "pje-fluxo", "uback"]) {
    assert.match(projectsHtml, new RegExp(repo), `Expected project ${repo} on projects.html`);
  }

  const whatshidePost = readSiteFile("projects-whatshide.html");
  assert.match(whatshidePost, /Visit Project Home/);
  assert.match(whatshidePost, /View on GitHub/);
});

test("resume page includes work history and education without exposing private phone numbers", () => {
  const resumeHtml = readSiteFile("resume.html");
  for (const keyword of ["Markmonitor", "Galileu Hub", "Economatica", "TRF3", "FACENS", "USP/Esalq"]) {
    assert.match(resumeHtml, new RegExp(keyword), `Expected ${keyword} in resume.html`);
  }
  assert.doesNotMatch(resumeHtml, /99777-?1897/, "Personal phone number must not appear in public HTML");
});
