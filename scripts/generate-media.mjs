import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright-core";
import { createSiteServer } from "./serve-site.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, "..");
const DOCS_DIR = path.join(ROOT_DIR, "docs");

function resolveChromiumExecutable() {
  if (process.env.CHROMIUM_PATH && fs.existsSync(process.env.CHROMIUM_PATH)) {
    return process.env.CHROMIUM_PATH;
  }
  const candidates = ["/usr/bin/chromium", "/usr/bin/chromium-browser", "/usr/bin/google-chrome"];
  return candidates.find((p) => fs.existsSync(p));
}

async function withSiteBrowser(fn) {
  fs.mkdirSync(DOCS_DIR, { recursive: true });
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
    const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
    await fn(page, baseUrl);
  } finally {
    await browser.close();
    server.close();
  }
}

async function generateScreenshot() {
  const outPath = path.join(DOCS_DIR, "screenshot.png");
  await withSiteBrowser(async (page, baseUrl) => {
    await page.goto(`${baseUrl}/index.html`, { waitUntil: "networkidle" });
    await page.waitForTimeout(400);
    await page.screenshot({ path: outPath });
  });
  console.log(`Screenshot generated at ${outPath}`);
}

async function generateGif() {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "homepage-gif-"));
  const outPath = path.join(DOCS_DIR, "demo.gif");
  const palettePath = path.join(tmpDir, "palette.png");
  const concatListPath = path.join(tmpDir, "frames.txt");
  const frames = [];

  async function captureFrame(page, durationSec) {
    const idx = String(frames.length + 1).padStart(3, "0");
    const framePath = path.join(tmpDir, `frame-${idx}.png`);
    await page.screenshot({ path: framePath });
    frames.push({ path: framePath, duration: durationSec });
  }

  try {
    await withSiteBrowser(async (page, baseUrl) => {
      // 1. Homepage (Dark Blue Romantic)
      await page.goto(`${baseUrl}/index.html`, { waitUntil: "networkidle" });
      await page.waitForTimeout(350);
      await captureFrame(page, 1.8);

      // 2. Reveal the portrait behind the hero avatar (0.55s CSS transition)
      await page.click("#br-hero-avatar-toggle");
      for (let i = 0; i < 5; i++) {
        await captureFrame(page, 0.1);
      }
      await page.waitForTimeout(350);
      await captureFrame(page, 1.2);

      // 3. Switch to PT-BR on Homepage
      await page.click("#br-lang-toggle");
      await page.waitForTimeout(300);
      await captureFrame(page, 1.6);

      // 4. Open Integrated Search Modal and search for "SoundThis"
      await page.click("#search-toggle");
      await page.waitForSelector("body.show #marmite-search-input");
      await page.fill("#marmite-search-input", "SoundThis");
      await page.waitForSelector("#marmite-search-bar-result li a", { timeout: 5000 });
      await page.waitForTimeout(300);
      await captureFrame(page, 1.8);
      await page.keyboard.press("Escape");

      // 5. Switch back to EN, toggle Light Mode briefly, then visit Projects cards
      await page.click("#br-lang-toggle");
      await page.click('#br-nav-tabs a[data-tab-key="projects"]');
      await page.waitForLoadState("networkidle");
      await page.waitForTimeout(300);
      await captureFrame(page, 1.8);

      // 6. Open a Project Blog Post (WhatsHide)
      await page.click('a.br-project-name[href*="projects-whatshide.html"]');
      await page.waitForLoadState("networkidle");
      await page.waitForTimeout(300);
      await captureFrame(page, 1.8);

      // 7. Visit Resume
      await page.click('#br-nav-tabs a[data-tab-key="resume"]');
      await page.waitForLoadState("networkidle");
      await page.waitForTimeout(300);
      await captureFrame(page, 1.6);
    });

    const concatLines = frames.flatMap((f) => [
      `file '${f.path}'`,
      `duration ${f.duration}`,
    ]);
    concatLines.push(`file '${frames[frames.length - 1].path}'`);
    fs.writeFileSync(concatListPath, concatLines.join("\n") + "\n", "utf8");

    execFileSync(
      "ffmpeg",
      [
        "-y",
        "-f",
        "concat",
        "-safe",
        "0",
        "-i",
        concatListPath,
        "-vf",
        "fps=10,scale=960:-1:flags=lanczos,palettegen=stats_mode=diff",
        palettePath,
      ],
      { stdio: "inherit" }
    );

    execFileSync(
      "ffmpeg",
      [
        "-y",
        "-f",
        "concat",
        "-safe",
        "0",
        "-i",
        concatListPath,
        "-i",
        palettePath,
        "-lavfi",
        "fps=10,scale=960:-1:flags=lanczos[x];[x][1:v]paletteuse=dither=bayer:bayer_scale=3",
        outPath,
      ],
      { stdio: "inherit" }
    );

    console.log(`GIF generated at ${outPath}`);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
}

const args = new Set(process.argv.slice(2));
if (args.has("--screenshot")) {
  await generateScreenshot();
} else if (args.has("--gif")) {
  await generateGif();
} else {
  await generateScreenshot();
  await generateGif();
}
