import { execFileSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, "..");
const REPO_URL = "https://github.com/rodvieirasilva/rodvieirasilva.github.io";
const SITE_URL = "https://rodvieirasilva.github.io";

function git(args, fallback = "") {
  try {
    return execFileSync("git", args, {
      cwd: ROOT_DIR,
      encoding: "utf8",
      stdio: ["ignore", "pipe", "ignore"],
    }).trim();
  } catch {
    return fallback;
  }
}

const tag =
  process.argv[2] ||
  process.env.RELEASE_TAG ||
  git(["describe", "--tags", "--exact-match", "HEAD"], "") ||
  git(["describe", "--tags", "--abbrev=0"], "HEAD");

const prevTag = git(["describe", "--tags", "--abbrev=0", `${tag}^`], "");
const range = prevTag ? `${prevTag}..${tag}` : tag;

const rawLog = git([
  "log",
  "--no-merges",
  "--pretty=format:%H%x1f%h%x1f%s%x1f%ad",
  "--date=short",
  range,
]);

const commits = rawLog
  ? rawLog.split("\n").map((line) => {
      const [hash, shortHash, subject, date] = line.split("\x1f");
      return { hash, shortHash, subject, date };
    })
  : [];

const sections = [
  { title: "Features", match: /^feat(\(.+\))?!?:/i, items: [] },
  { title: "Fixes", match: /^fix(\(.+\))?!?:/i, items: [] },
  { title: "Documentation", match: /^docs(\(.+\))?!?:/i, items: [] },
  { title: "Other Changes", match: /.*/, items: [] },
];

for (const c of commits) {
  const bucket = sections.find((s) => s.match.test(c.subject));
  bucket.items.push(c);
}

const lines = [];
lines.push(`Deployed to [${SITE_URL}](${SITE_URL}).`);
lines.push("");

if (commits.length === 0) {
  lines.push("_No commits recorded for this release._");
} else {
  lines.push("## Commits");
  lines.push("");
  for (const section of sections) {
    if (section.items.length === 0) continue;
    lines.push(`### ${section.title}`);
    for (const c of section.items) {
      lines.push(`- ${c.subject} ([\`${c.shortHash}\`](${REPO_URL}/commit/${c.hash}))`);
    }
    lines.push("");
  }
}

if (prevTag) {
  lines.push(`**Full Changelog:** [${prevTag}...${tag}](${REPO_URL}/compare/${prevTag}...${tag})`);
} else {
  lines.push(`**Commits:** [${tag}](${REPO_URL}/commits/${tag})`);
}

process.stdout.write(lines.join("\n") + "\n");
