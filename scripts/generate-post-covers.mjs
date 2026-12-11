// Generates a 1200x630 social cover for every post that has no image of its own,
// so og:image is never the generic site card (which contains the profile avatar).
//
// Requires: ImageMagick (magick) and the build output (mise run build).
// Usage: node scripts/generate-post-covers.mjs

import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const SITE = path.join(ROOT, "site");
const OUT = path.join(ROOT, "static", "posts", "covers");
const FONT_BOLD = "/usr/share/fonts/liberation/LiberationSans-Bold.ttf";
const FONT_REGULAR = "/usr/share/fonts/liberation/LiberationSans-Regular.ttf";

const manifest = JSON.parse(fs.readFileSync(path.join(SITE, "marmite.json"), "utf8"));

function pointsize(title) {
  if (title.length <= 55) return 68;
  if (title.length <= 90) return 56;
  if (title.length <= 130) return 46;
  return 38;
}

fs.mkdirSync(OUT, { recursive: true });
const made = [];

for (const post of manifest.posts) {
  if (post.stream !== "posts") continue;
  const htmlPath = path.join(SITE, `${post.slug}.html`);
  if (!fs.existsSync(htmlPath)) continue;
  const html = fs.readFileSync(htmlPath, "utf8");
  const ogImage = html.match(/<meta property="og:image" content="([^"]+)"/)?.[1] ?? "";
  if (!ogImage.endsWith("og-card.png")) continue; // already has its own image

  const title = post.title.replace(/"/g, "'");
  const target = path.join(OUT, `${post.slug}.png`);
  execFileSync("magick", [
    "-size", "1200x630", "gradient:#0b1026-#1b2a4a",
    "-fill", "#df3b09", "-draw", "rectangle 0,0 1200,8",
    "(",
    "-background", "none", "-fill", "#f2f5ff", "-font", FONT_BOLD,
    "-pointsize", String(pointsize(title)), "-size", "1010x430",
    `caption:${title}`,
    ")",
    "-gravity", "northwest", "-geometry", "+80+110", "-composite",
    "(",
    "-background", "none", "-fill", "#8ea2c9", "-font", FONT_REGULAR,
    "-pointsize", "26", "-size", "1010x40",
    "caption:Rodrigo Vieira da Silva · rodvieirasilva.github.io",
    ")",
    "-gravity", "southwest", "-geometry", "+80+60", "-composite",
    "-depth", "8", target,
  ]);
  made.push(post.slug);
}

if (made.length === 0) {
  console.log("every post already has its own og:image");
} else {
  console.log(`generated ${made.length} cover(s) in ${path.relative(ROOT, OUT)}:`);
  for (const slug of made) console.log(`  ${slug}.png`);
  console.log("reference them with `extra:\\n  image: static/posts/covers/<slug>.png` in the post frontmatter");
}
