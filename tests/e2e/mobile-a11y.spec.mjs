import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { chromium } from "playwright-core";
import AxeBuilder from "@axe-core/playwright";
import { createSiteServer } from "../../scripts/serve-site.mjs";

function resolveChromiumExecutable() {
  if (process.env.CHROMIUM_PATH && fs.existsSync(process.env.CHROMIUM_PATH)) {
    return process.env.CHROMIUM_PATH;
  }
  const candidates = ["/usr/bin/chromium", "/usr/bin/chromium-browser", "/usr/bin/google-chrome"];
  return candidates.find((p) => fs.existsSync(p));
}

async function assertNoA11yViolations(page, contextLabel) {
  // Evaluate the settled state: a theme toggle animates colors for ~180ms and
  // axe can otherwise snapshot mid-transition and report false contrast errors.
  await page.addStyleTag({
    content: "*, *::before, *::after { transition: none !important; animation: none !important; }",
  });
  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    .analyze();

  if (results.violations.length > 0) {
    const summary = results.violations
      .map(
        (v) =>
          `[${v.impact}] ${v.id}: ${v.help} (${v.nodes.length} node(s): ${v.nodes
            .slice(0, 3)
            .map((n) => n.target.join(" "))
            .join(", ")})`
      )
      .join("\n");
    assert.fail(`Accessibility violations in ${contextLabel}:\n${summary}`);
  }
}

async function assertNoHorizontalOverflow(page, label) {
  const metrics = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }));
  assert.ok(
    metrics.scrollWidth <= metrics.innerWidth,
    `Horizontal overflow on ${label}: scrollWidth=${metrics.scrollWidth} > innerWidth=${metrics.innerWidth}`
  );
}

test("mobile (390x844), tablet (768x1024), WCAG 2.1 AA accessibility, and zero browser warnings/errors", async () => {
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

  const consoleIssues = [];
  const pageErrors = [];

  function attachListeners(page, label) {
    page.on("pageerror", (err) => pageErrors.push(`[${label}] pageerror: ${err.message}`));
    page.on("console", (msg) => {
      const type = msg.type();
      if (type === "error" || type === "warning") {
        consoleIssues.push(`[${label}] console.${type}: ${msg.text()}`);
      }
    });
  }

  try {
    // 1. Mobile (390x844) checks
    const mobileCtx = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const mobilePage = await mobileCtx.newPage();
    attachListeners(mobilePage, "mobile");

    await mobilePage.goto(`${baseUrl}/index.html`, { waitUntil: "networkidle" });
    await assertNoHorizontalOverflow(mobilePage, "mobile Home");
    await assertNoA11yViolations(mobilePage, "mobile Home (dark)");

    // Stars & RVS ASCII art visible on mobile
    const asciiBox = await mobilePage.locator(".br-hero-ascii").boundingBox();
    assert.ok(asciiBox && asciiBox.width > 50 && asciiBox.height > 20, "RVS ASCII art should be visible on mobile");
    const starsVisible = await mobilePage.locator(".br-hero-stars").first().isVisible();
    assert.ok(starsVisible, "Header stars should be visible on mobile");

    // Theme switcher inside 390px viewport and functional
    const themeBtnBox = await mobilePage.locator("#br-theme-toggle").boundingBox();
    assert.ok(themeBtnBox && themeBtnBox.x >= 0 && themeBtnBox.x + themeBtnBox.width <= 390, "Theme toggle must fit inside 390px viewport");
    await mobilePage.click("#br-theme-toggle");
    assert.equal(await mobilePage.evaluate(() => document.documentElement.getAttribute("data-theme")), "light");
    await assertNoA11yViolations(mobilePage, "mobile Home (light)");
    await mobilePage.click("#br-theme-toggle");
    assert.equal(await mobilePage.evaluate(() => document.documentElement.getAttribute("data-theme")), "dark");

    // Search modal on mobile: inside viewport, locks body scroll, single scroll container
    await mobilePage.click("#search-toggle");
    await mobilePage.waitForSelector("body.show #marmite-search-input");
    await mobilePage.fill("#marmite-search-input", "Rust");
    await mobilePage.waitForSelector("#marmite-search-bar-result li a", { timeout: 5000 });
    const searchBox = await mobilePage.locator(".marmite-search-bar").boundingBox();
    assert.ok(
      searchBox && searchBox.y >= 0 && searchBox.x >= 0 && searchBox.x + searchBox.width <= 390 && searchBox.y + searchBox.height <= 844,
      `Search modal must fit within 390x844 mobile viewport, got ${JSON.stringify(searchBox)}`
    );
    const bodyOverflow = await mobilePage.evaluate(() => getComputedStyle(document.body).overflow);
    assert.equal(bodyOverflow, "hidden", "Background body scroll should be locked while search modal is open");
    const innerListOverflow = await mobilePage.evaluate(() => getComputedStyle(document.getElementById("marmite-search-bar-result")).overflowY);
    assert.equal(innerListOverflow, "visible", "Search results inner list must not create a double scrollbar");
    await assertNoA11yViolations(mobilePage, "mobile Search Modal");
    await mobilePage.keyboard.press("Escape");

    // Mobile menu toggle & navigation to paginated Projects page 2
    await mobilePage.click("#br-menu-toggle");
    assert.ok(await mobilePage.locator("#br-nav-tabs.is-open").isVisible(), "Mobile menu should open");
    await mobilePage.goto(`${baseUrl}/projects-2.html`, { waitUntil: "networkidle" });
    await assertNoHorizontalOverflow(mobilePage, "mobile projects-2.html");

    // Verify Previous arrow button stays single-line and inside 390px viewport
    const prevBtn = mobilePage.locator(".br-page-prev");
    const prevBox = await prevBtn.boundingBox();
    assert.ok(prevBox && prevBox.height <= 46 && prevBox.x >= 0 && prevBox.x + prevBox.width <= 390, `Previous button should stay single-line on mobile, got ${JSON.stringify(prevBox)}`);

    // Resume & Posts on mobile (tables/cards must not overflow)
    for (const path of ["/resume.html", "/posts.html"]) {
      await mobilePage.goto(`${baseUrl}${path}`, { waitUntil: "networkidle" });
      await assertNoHorizontalOverflow(mobilePage, `mobile ${path}`);
    }
    await mobileCtx.close();

    // 2. Tablet (768x1024) checks
    const tabletCtx = await browser.newContext({ viewport: { width: 768, height: 1024 } });
    const tabletPage = await tabletCtx.newPage();
    attachListeners(tabletPage, "tablet");
    for (const path of ["/index.html", "/projects.html", "/resume.html", "/posts.html"]) {
      await tabletPage.goto(`${baseUrl}${path}`, { waitUntil: "networkidle" });
      await assertNoHorizontalOverflow(tabletPage, `tablet ${path}`);
    }
    await assertNoA11yViolations(tabletPage, "tablet Posts");
    await tabletCtx.close();

    // 3. Desktop (1280x800) WCAG 2.1 AA checks across main pages
    const desktopCtx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    const desktopPage = await desktopCtx.newPage();
    attachListeners(desktopPage, "desktop");
    for (const path of ["/index.html", "/projects.html", "/resume.html", "/about.html", "/projects-whatshide.html"]) {
      await desktopPage.goto(`${baseUrl}${path}`, { waitUntil: "networkidle" });
      await assertNoHorizontalOverflow(desktopPage, `desktop ${path}`);
      await assertNoA11yViolations(desktopPage, `desktop ${path}`);
    }
    await desktopCtx.close();

    assert.deepEqual(pageErrors, [], `Unexpected page errors:\n${pageErrors.join("\n")}`);
    assert.deepEqual(consoleIssues, [], `Unexpected browser console warnings/errors:\n${consoleIssues.join("\n")}`);
  } finally {
    await browser.close();
    server.close();
  }
});
