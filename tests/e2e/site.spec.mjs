import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { chromium } from "playwright-core";
import { createSiteServer } from "../../scripts/serve-site.mjs";

function resolveChromiumExecutable() {
  if (process.env.CHROMIUM_PATH && fs.existsSync(process.env.CHROMIUM_PATH)) {
    return process.env.CHROMIUM_PATH;
  }
  const candidates = ["/usr/bin/chromium", "/usr/bin/chromium-browser", "/usr/bin/google-chrome"];
  return candidates.find((p) => fs.existsSync(p));
}

test("renders homepage, loads GitHub avatar, toggles theme, and navigates all main tabs", async () => {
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
    const pageErrors = [];
    page.on("pageerror", (err) => pageErrors.push(err.message));

    await page.goto(`${baseUrl}/index.html`, { waitUntil: "load" });
    await page.waitForSelector(".br-hero-title");

    const titleText = await page.locator(".br-hero-title").textContent();
    assert.match(titleText || "", /Rodrigo Vieira da Silva/);

    // Verify avatar image loaded cleanly
    const avatarLoaded = await page.evaluate(() => {
      const img = document.querySelector(".br-avatar");
      return Boolean(img && img.complete && img.naturalWidth > 0);
    });
    assert.ok(avatarLoaded, "GitHub avatar should load with naturalWidth > 0");

    // Verify theme toggle switches between dark and light mode
    const initialTheme = await page.evaluate(() => document.documentElement.getAttribute("data-theme"));
    assert.equal(initialTheme, "dark");

    await page.click("#br-theme-toggle");
    const lightTheme = await page.evaluate(() => document.documentElement.getAttribute("data-theme"));
    assert.equal(lightTheme, "light");

    await page.click("#br-theme-toggle");
    const darkThemeAgain = await page.evaluate(() => document.documentElement.getAttribute("data-theme"));
    assert.equal(darkThemeAgain, "dark");

    // Navigate to Projects and open a project blog post card
    await page.click('#br-nav-tabs a[data-tab-url="projects.html"]');
    await page.waitForURL("**/projects.html");
    assert.match((await page.textContent("main")) || "", /SoundThis/);
    const cardCount = await page.locator(".br-project-card").count();
    assert.ok(cardCount >= 6, `Expected at least 6 project cards, got ${cardCount}`);

    // Open individual project blog post and verify redirect banner to Project Home & GitHub
    await page.click('a.br-project-name[href*="projects-whatshide.html"]');
    await page.waitForURL("**/projects-whatshide.html");
    const bannerText = await page.locator(".br-project-banner").textContent();
    assert.match(bannerText || "", /Visit Project Home/);
    assert.match(bannerText || "", /View on GitHub/);

    // Navigate to Resume
    await page.click('#br-nav-tabs a[data-tab-url="resume.html"]');
    await page.waitForURL("**/resume.html");
    assert.match((await page.textContent("main")) || "", /Markmonitor/);

    // Navigate to About
    await page.click('#br-nav-tabs a[data-tab-url="about.html"]');
    await page.waitForURL("**/about.html");
    assert.match((await page.textContent("main")) || "", /Barueri/);

    assert.deepEqual(pageErrors, []);
  } finally {
    await browser.close();
    server.close();
  }
});
