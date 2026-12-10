import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright-core";
import { createSiteServer } from "./serve-site.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, "..");
const CONTENT_DIR = path.join(ROOT_DIR, "content");
const SITE_DIR = path.join(ROOT_DIR, "site");

function resolveChromiumExecutable() {
  if (process.env.CHROMIUM_PATH && fs.existsSync(process.env.CHROMIUM_PATH)) {
    return process.env.CHROMIUM_PATH;
  }
  const candidates = ["/usr/bin/chromium", "/usr/bin/chromium-browser", "/usr/bin/google-chrome"];
  return candidates.find((p) => fs.existsSync(p));
}

function cleanResumeMarkdown(sourcePath, headingTitle) {
  const raw = fs.readFileSync(sourcePath, "utf8");
  const withoutFrontmatter = raw.replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n*/, "");
  const currentYear = new Date().getFullYear();
  const resolvedYears = withoutFrontmatter.replace(
    /<span\s+data-years-since="(\d+)">\d+<\/span>/g,
    (_, startYear) => String(Math.max(0, currentYear - Number(startYear)))
  );
  return `# Rodrigo Vieira da Silva — ${headingTitle}\n\n${resolvedYears.trim()}\n`;
}

async function generateExports() {
  fs.mkdirSync(SITE_DIR, { recursive: true });

  const enMdPath = path.join(SITE_DIR, "rodrigo-vieira-da-silva-resume-en.md");
  const ptMdPath = path.join(SITE_DIR, "rodrigo-vieira-da-silva-resume-pt.md");
  fs.writeFileSync(enMdPath, cleanResumeMarkdown(path.join(CONTENT_DIR, "resume.md"), "Resume"), "utf8");
  fs.writeFileSync(ptMdPath, cleanResumeMarkdown(path.join(CONTENT_DIR, "resume-pt.md"), "Currículo"), "utf8");

  const server = createSiteServer();
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}`;

  const executablePath = resolveChromiumExecutable();
  const browser = await chromium.launch({
    headless: true,
    ...(executablePath ? { executablePath } : {}),
    args: ["--no-sandbox", "--disable-setuid-sandbox"],
  });

  try {
    const targets = [
      { url: `${baseUrl}/resume.html`, pdf: path.join(SITE_DIR, "rodrigo-vieira-da-silva-resume-en.pdf") },
      { url: `${baseUrl}/resume-pt.html`, pdf: path.join(SITE_DIR, "rodrigo-vieira-da-silva-resume-pt.pdf") },
    ];

    for (const target of targets) {
      const page = await browser.newPage({ viewport: { width: 1024, height: 1200 } });
      await page.goto(target.url, { waitUntil: "networkidle" });
      await page.emulateMedia({ media: "print" });
      await page.pdf({
        path: target.pdf,
        format: "A4",
        printBackground: true,
        margin: { top: "14mm", right: "14mm", bottom: "14mm", left: "14mm" },
      });
      await page.close();
    }
  } finally {
    await browser.close();
    server.close();
  }

  console.log("Generated resume exports (.md & .pdf) for EN and PT-BR");
}

await generateExports();
