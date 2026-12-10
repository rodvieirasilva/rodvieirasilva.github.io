import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright-core";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, "..");
const AVATAR_PATH = path.join(ROOT_DIR, "static", "avatar.jpg");
const OUT_PATH = path.join(ROOT_DIR, "static", "og-card.png");

function resolveChromiumExecutable() {
  if (process.env.CHROMIUM_PATH && fs.existsSync(process.env.CHROMIUM_PATH)) {
    return process.env.CHROMIUM_PATH;
  }
  const candidates = ["/usr/bin/chromium", "/usr/bin/chromium-browser", "/usr/bin/google-chrome"];
  return candidates.find((p) => fs.existsSync(p));
}

const avatarBase64 = fs.readFileSync(AVATAR_PATH).toString("base64");
const avatarDataUrl = `data:image/jpeg;base64,${avatarBase64}`;

const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      width: 1200px;
      height: 630px;
      background:
        radial-gradient(circle at 18% 12%, rgba(92, 134, 248, 0.32), transparent 45%),
        radial-gradient(circle at 86% 20%, rgba(171, 162, 255, 0.24), transparent 45%),
        linear-gradient(135deg, #071024 0%, #102450 52%, #244896 100%);
      color: #f4f8ff;
      font-family: system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
      position: relative;
      overflow: hidden;
      display: flex;
      align-items: center;
      padding: 64px 76px;
    }
    .stars {
      position: absolute;
      inset: 0;
      background-image:
        radial-gradient(2.5px 2.5px at 8% 18%, rgba(255,255,255,0.85), transparent),
        radial-gradient(2px 2px at 18% 72%, rgba(215,232,255,0.7), transparent),
        radial-gradient(3px 3px at 32% 14%, rgba(255,255,255,0.9), transparent),
        radial-gradient(2px 2px at 46% 82%, rgba(200,224,255,0.65), transparent),
        radial-gradient(2.5px 2.5px at 62% 22%, rgba(255,255,255,0.85), transparent),
        radial-gradient(2px 2px at 78% 14%, rgba(220,214,255,0.8), transparent),
        radial-gradient(3px 3px at 90% 34%, rgba(255,255,255,0.9), transparent),
        radial-gradient(2px 2px at 84% 78%, rgba(215,232,255,0.7), transparent);
    }
    .ascii {
      position: absolute;
      right: 54px;
      top: 44px;
      font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
      font-size: 16px;
      line-height: 1.25;
      color: rgba(235, 244, 255, 0.36);
      text-shadow: 0 0 14px rgba(154, 193, 255, 0.45);
      white-space: pre;
    }
    .card {
      position: relative;
      z-index: 2;
      display: flex;
      align-items: center;
      gap: 48px;
      width: 100%;
      padding: 46px 52px;
      border-radius: 28px;
      background: rgba(11, 22, 48, 0.72);
      border: 1px solid rgba(168, 200, 255, 0.28);
      box-shadow: 0 28px 64px rgba(3, 8, 22, 0.55);
    }
    .avatar {
      width: 196px;
      height: 196px;
      border-radius: 50%;
      border: 6px solid rgba(168, 200, 255, 0.45);
      object-fit: cover;
      flex-shrink: 0;
      box-shadow: 0 16px 36px rgba(3, 8, 22, 0.5);
    }
    .meta {
      display: flex;
      flex-direction: column;
      gap: 14px;
      min-width: 0;
    }
    .eyebrow {
      font-size: 18px;
      font-weight: 600;
      letter-spacing: 0.08em;
      text-transform: uppercase;
      color: #a8c8ff;
    }
    h1 {
      font-family: Georgia, "Times New Roman", serif;
      font-size: 54px;
      line-height: 1.1;
      color: #ffffff;
    }
    .tagline {
      font-size: 24px;
      color: #cfe0ff;
      line-height: 1.4;
    }
    .pills {
      display: flex;
      flex-wrap: wrap;
      gap: 10px;
      margin-top: 6px;
    }
    .pill {
      padding: 6px 14px;
      border-radius: 999px;
      font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
      font-size: 15px;
      color: #dce9ff;
      background: rgba(125, 174, 255, 0.16);
      border: 1px solid rgba(168, 200, 255, 0.3);
    }
    .url {
      margin-top: 8px;
      font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
      font-size: 18px;
      color: #9eb4dc;
    }
  </style>
</head>
<body>
  <div class="stars"></div>
  <pre class="ascii">      ✦      .        *       .
   .   ____    __     __   ____
      |  _ \\   \\ \\   / /  / ___|
  *   | |_) |   \\ \\ / /   \\___ \\
      |  _ &lt;     \\ V /     ___) |
   ✦  |_| \\_\\     \\_/     |____/</pre>
  <div class="card">
    <img class="avatar" src="${avatarDataUrl}" alt="Rodrigo Vieira da Silva" />
    <div class="meta">
      <div class="eyebrow">Portfolio · Resume · Writing</div>
      <h1>Rodrigo Vieira da Silva</h1>
      <div class="tagline">Computer Engineer · Full Stack · Cloud, Systems &amp; AI</div>
      <div class="pills">
        <span class="pill">Rust</span>
        <span class="pill">Python</span>
        <span class="pill">TypeScript</span>
        <span class="pill">AWS / GCP</span>
        <span class="pill">EN &amp; PT-BR</span>
      </div>
      <div class="url">rodvieirasilva.github.io</div>
    </div>
  </div>
</body>
</html>`;

const executablePath = resolveChromiumExecutable();
const browser = await chromium.launch({
  headless: true,
  ...(executablePath ? { executablePath } : {}),
  args: ["--no-sandbox", "--disable-setuid-sandbox"],
});

try {
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
  await page.setContent(html, { waitUntil: "load" });
  await page.screenshot({ path: OUT_PATH });
  console.log(`OG card generated at ${OUT_PATH}`);
} finally {
  await browser.close();
}
