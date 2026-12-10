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

test("generates required EN and PT-BR pages, feeds, search index, and manifest", () => {
  const requiredFiles = [
    "index.html",
    "posts.html",
    "projects.html",
    "resume.html",
    "resume-pt.html",
    "rodrigo-vieira-da-silva-resume-en.pdf",
    "rodrigo-vieira-da-silva-resume-pt.pdf",
    "rodrigo-vieira-da-silva-resume-en.md",
    "rodrigo-vieira-da-silva-resume-pt.md",
    "about.html",
    "about-pt.html",
    "archive.html",
    "languages.html",
    "posts.rss",
    "posts.json",
    "projects.rss",
    "projects.json",
    "sitemap.xml",
    "robots.txt",
    "llms.txt",
    "favicon.ico",
    "site.webmanifest",
    "marmite.json",
    "urls.json",
    "static/avatar.jpg",
    "static/profile-photo.png",
    "static/og-card.png",
    "static/favicon.svg",
    "static/favicon-32x32.png",
    "static/apple-touch-icon.png",
    "static/blue-romantic.css",
    "static/blue-romantic.js",
    "static/search.js",
    "static/search_index.json",
  ];

  for (const file of requiredFiles) {
    assert.ok(
      fs.existsSync(path.join(SITE_DIR, file)),
      `Missing expected output file: ${file}`
    );
  }
});

test("marmite.json contains expected EN and PT-BR pages and project blog posts", () => {
  const manifest = JSON.parse(readSiteFile("marmite.json"));
  assert.equal(manifest.config.name, "Rodrigo Vieira da Silva");
  assert.equal(manifest.config.url, "https://rodvieirasilva.github.io");
  assert.equal(manifest.config.enable_search, true);
  assert.equal(manifest.config.search_show_matches, true);

  const pageSlugs = manifest.pages.map((p) => p.slug);
  assert.ok(pageSlugs.includes("resume"));
  assert.ok(pageSlugs.includes("resume-pt"));
  assert.ok(pageSlugs.includes("about"));
  assert.ok(pageSlugs.includes("about-pt"));

  const projectPosts = manifest.posts.filter((p) => p.stream === "projects");
  assert.ok(projectPosts.length >= 12, `Expected EN + PT-BR project posts, got ${projectPosts.length}`);
  assert.ok(projectPosts.some((p) => p.slug === "projects-soundthis"));
  assert.ok(projectPosts.some((p) => p.slug === "projects-soundthis-pt"));
  assert.ok(projectPosts.some((p) => p.slug === "projects-whatshide"));
  assert.ok(projectPosts.some((p) => p.slug === "projects-whatshide-pt"));

  const regularPosts = manifest.posts.filter((p) => p.stream === "posts");
  assert.ok(
    regularPosts.some((p) => p.slug === "posts-welcome-to-my-new-home-on-the-web"),
    "Expected the welcome post in the posts stream"
  );
  const postsHtml = readSiteFile("posts.html");
  assert.match(postsHtml, /href="\/posts-[a-z0-9-]+\.html"/);
  assert.doesNotMatch(postsHtml, /projects-whatshide\.html/);
  assert.doesNotMatch(postsHtml, /projects-soundthis\.html/);

  const archiveHtml = readSiteFile("archive.html");
  assert.match(archiveHtml, /posts-welcome-to-my-new-home-on-the-web\.html/);
  assert.doesNotMatch(archiveHtml, /projects-whatshide\.html/);
  assert.doesNotMatch(archiveHtml, /projects-soundthis\.html/);

  const projectsHtml = readSiteFile("projects.html");
  assert.match(projectsHtml, /projects-whatshide\.html/);
  assert.doesNotMatch(projectsHtml, /posts-welcome-to-my-new-home-on-the-web\.html/);
  assert.doesNotMatch(projectsHtml, /posts-omarchy-4-6-customizing-every-screen\.html/);
});

test("integrated search_index.json indexes EN, PT-BR, projects, and resume", () => {
  const index = JSON.parse(readSiteFile("static/search_index.json"));
  assert.ok(Array.isArray(index) && index.length >= 20, `Expected >= 20 indexed entries, got ${index.length}`);
  const slugs = new Set(index.map((item) => item.slug));
  assert.ok(slugs.has("resume"), "Expected resume in search_index.json");
  assert.ok(slugs.has("resume-pt"), "Expected resume-pt in search_index.json");
  assert.ok(slugs.has("projects-soundthis"), "Expected projects-soundthis in search_index.json");
  assert.ok(slugs.has("projects-pje-fluxo-pt"), "Expected projects-pje-fluxo-pt in search_index.json");
});

test("homepage and projects stream render project cards with images, techs, TCC quotes, and clean footer", () => {
  const indexHtml = readSiteFile("index.html");
  assert.match(indexHtml, /Rodrigo Vieira da Silva/);
  assert.match(indexHtml, /static\/avatar\.jpg/);
  assert.match(indexHtml, /static\/profile-photo\.png/);
  assert.match(indexHtml, /projects-soundthis\.html/);
  assert.match(indexHtml, /projects-soundthis-pt\.html/);
  assert.match(indexHtml, /static\/projects\/soundthis\.png/);
  assert.match(indexHtml, /linkedin\.com\/in\/rodrigo-v-6b35002a/);
  const aboutHtml = readSiteFile("about.html");
  const aboutPtHtml = readSiteFile("about-pt.html");
  assert.match(aboutHtml, /Lotfi A\. Zadeh/);
  assert.match(aboutHtml, /Shakespeare/);
  assert.match(aboutHtml, /Proverbs 19:8/);
  assert.match(aboutPtHtml, /Provérbios 19:8/);
  assert.doesNotMatch(indexHtml, /Built with.*Blue Romantic/);

  const whatshidePost = readSiteFile("projects-whatshide.html");
  assert.match(whatshidePost, /Visit Project Home/);
  assert.match(whatshidePost, /View on GitHub/);
  assert.match(whatshidePost, /static\/projects\/whatshide\.png/);

  const whatshidePtPost = readSiteFile("projects-whatshide-pt.html");
  assert.match(whatshidePtPost, /Visitar Página do Projeto/);
  assert.match(whatshidePtPost, /Ver no GitHub/);

  const fuzzyPost = readSiteFile("projects-compiler-with-fuzzy.html");
  assert.doesNotMatch(fuzzyPost, /\\"/, "Descriptions must not contain escaped quotes");
  assert.doesNotMatch(fuzzyPost, /br-project-banner-desc">"/, "Banner descriptions must not have literal surrounding quotes");
});

test("SEO artifacts (llms.txt, robots.txt, sitemap.xml, favicon.ico, OG & Twitter cards, canonical, JSON-LD) are valid", () => {
  const llms = readSiteFile("llms.txt");
  assert.match(llms, /Rodrigo Vieira da Silva/);
  assert.match(llms, /sitemap\.xml/);

  const robots = readSiteFile("robots.txt");
  assert.match(robots, /Sitemap:\s*https:\/\/rodvieirasilva\.github\.io\/sitemap\.xml/);

  const sitemap = readSiteFile("sitemap.xml");
  assert.match(sitemap, /https:\/\/rodvieirasilva\.github\.io\/resume\.html/);

  const faviconStat = fs.statSync(path.join(SITE_DIR, "favicon.ico"));
  assert.ok(faviconStat.size > 1000, `Expected non-empty favicon.ico, got ${faviconStat.size} bytes`);

  const indexHtml = readSiteFile("index.html");
  assert.doesNotMatch(indexHtml, /Welcome to Marmite/i, "Homepage must not contain default 'Welcome to Marmite' title");
  assert.match(indexHtml, /<title>Rodrigo Vieira da Silva — Computer Engineer/);
  const projectsHtml = readSiteFile("projects.html");
  assert.match(projectsHtml, /<title>Projects \| Rodrigo Vieira da Silva<\/title>/);
  const postsHtml = readSiteFile("posts.html");
  assert.match(postsHtml, /<title>Posts \| Rodrigo Vieira da Silva<\/title>/);
  assert.match(indexHtml, /<link rel="canonical" href="https:\/\/rodvieirasilva\.github\.io\/">/);
  assert.match(indexHtml, /property="og:image" content="https:\/\/rodvieirasilva\.github\.io\/static\/og-card\.png"/);
  assert.match(indexHtml, /name="twitter:card" content="summary_large_image"/);
  assert.match(indexHtml, /"@type": "Person"/);
  assert.match(indexHtml, /rel="manifest" href="\/site\.webmanifest"/);
  assert.match(indexHtml, /class="br-build-meta"/);
  assert.match(indexHtml, /data-release-tag="v\d+\.\d+\.\d+[^"]*"/);
  assert.match(indexHtml, /data-release-commit="[0-9a-f]{7,}|local"/);
  assert.match(indexHtml, /data-release-timestamp="\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z"/);
});

test("EN and PT-BR resume pages include experience without exposing private phone numbers", () => {
  for (const file of ["resume.html", "resume-pt.html"]) {
    const html = readSiteFile(file);
    for (const keyword of ["Markmonitor", "Galileu Hub", "Economatica", "TRF3", "FACENS", "USP/Esalq"]) {
      assert.match(html, new RegExp(keyword), `Expected ${keyword} in ${file}`);
    }
    assert.doesNotMatch(html, /99777-?1897/, `Personal phone number must not appear in ${file}`);
  }

  for (const pdfFile of ["rodrigo-vieira-da-silva-resume-en.pdf", "rodrigo-vieira-da-silva-resume-pt.pdf"]) {
    const buf = fs.readFileSync(path.join(SITE_DIR, pdfFile));
    assert.ok(buf.length > 5000, `Expected non-empty PDF: ${pdfFile}`);
    assert.equal(buf.subarray(0, 5).toString("ascii"), "%PDF-", `Expected valid PDF header in ${pdfFile}`);
  }
  const enMd = readSiteFile("rodrigo-vieira-da-silva-resume-en.md");
  const ptMd = readSiteFile("rodrigo-vieira-da-silva-resume-pt.md");
  assert.doesNotMatch(enMd, /^---/, "Exported EN resume .md should not include YAML frontmatter");
  assert.doesNotMatch(ptMd, /^---/, "Exported PT resume .md should not include YAML frontmatter");
  assert.match(enMd, /Markmonitor/);
  assert.match(ptMd, /Markmonitor/);
  assert.doesNotMatch(enMd, /99777-?1897/);
  assert.doesNotMatch(ptMd, /99777-?1897/);
});

test("project dates are unique so pagination order is deterministic", () => {
  const projectsDir = path.resolve(__dirname, "../../content/projects");
  const dateToProjects = new Map();
  const projectToDates = new Map();

  for (const file of fs.readdirSync(projectsDir).filter((f) => f.endsWith(".md"))) {
    const raw = fs.readFileSync(path.join(projectsDir, file), "utf8");
    const frontmatter = raw.match(/^---\n([\s\S]*?)\n---/);
    assert.ok(frontmatter, `Missing frontmatter in ${file}`);
    const date = frontmatter[1].match(/^date:\s*(\S+)/m)?.[1];
    const slug = frontmatter[1].match(/^slug:\s*(\S+)/m)?.[1];
    const translates = frontmatter[1].match(/^translates:\s*(\S+)/m)?.[1];
    assert.ok(date && slug, `Missing date or slug in ${file}`);

    const project = translates ? translates.replace(/^projects-/, "") : slug;
    if (!dateToProjects.has(date)) dateToProjects.set(date, new Set());
    dateToProjects.get(date).add(project);
    if (!projectToDates.has(project)) projectToDates.set(project, new Set());
    projectToDates.get(project).add(date);
  }

  for (const [date, projects] of dateToProjects) {
    assert.equal(projects.size, 1, `Date ${date} is shared by ${[...projects].join(", ")}; equal dates make page order nondeterministic`);
  }
  for (const [project, dates] of projectToDates) {
    assert.equal(dates.size, 1, `${project} has different EN/PT dates: ${[...dates].join(", ")}`);
  }
});

test("every post has social preview metadata (og:image, og:title, description)", () => {
  const manifest = JSON.parse(readSiteFile("marmite.json"));
  const posts = manifest.posts.filter((p) => p.stream === "posts");
  assert.ok(posts.length > 0, "Expected posts in the manifest");

  for (const post of posts) {
    const html = readSiteFile(`${post.slug}.html`);
    assert.match(
      html,
      /<meta property="og:image" content="https:\/\/[^"]+"/,
      `${post.slug} is missing an absolute og:image`
    );
    assert.match(html, /<meta property="og:title" content="[^"]+"/, `${post.slug} is missing og:title`);
    assert.match(html, /<meta name="description" content="[^"]+"/, `${post.slug} is missing a description`);
  }
});
