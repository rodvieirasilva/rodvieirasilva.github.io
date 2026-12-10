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

test("renders homepage, toggles theme & EN/PT-BR language, searches index, and navigates project posts", async () => {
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

    await page.goto(`${baseUrl}/index.html`, { waitUntil: "networkidle" });
    await page.waitForSelector(".br-hero-title");

    // Verify dynamic years of experience (currentYear - 2011)
    const expectedYears = String(new Date().getFullYear() - 2011);
    const renderedYears = await page.locator('[data-years-since="2011"]').first().textContent();
    assert.equal(renderedYears, expectedYears, "Years of experience should dynamically calculate now - 2011");

    // Verify avatar loaded cleanly
    const avatarLoaded = await page.evaluate(() => {
      const img = document.querySelector(".br-avatar");
      return Boolean(img && img.complete && img.naturalWidth > 0);
    });
    assert.ok(avatarLoaded, "GitHub avatar should load with naturalWidth > 0");

    // Verify Home hero avatar starts opaque, does NOT reveal on hover, and toggles ONLY on click
    await page.hover("#br-hero-avatar-toggle");
    const heroRevealedOnHover = await page.locator("#br-hero-avatar-toggle").evaluate((el) => el.classList.contains("is-revealed"));
    assert.equal(heroRevealedOnHover, false, "Home hero avatar should not reveal on hover");
    await page.click("#br-hero-avatar-toggle");
    const heroRevealedOnClick = await page.locator("#br-hero-avatar-toggle").evaluate((el) => el.classList.contains("is-revealed"));
    assert.equal(heroRevealedOnClick, true, "Home hero avatar should reveal on click");
    await page.click("#br-hero-avatar-toggle");
    const heroHiddenOnSecondClick = await page.locator("#br-hero-avatar-toggle").evaluate((el) => !el.classList.contains("is-revealed"));
    assert.equal(heroHiddenOnSecondClick, true, "Home hero avatar should hide on second click");

    // Verify theme toggle (dark -> light -> dark)
    assert.equal(await page.evaluate(() => document.documentElement.getAttribute("data-theme")), "dark");
    await page.click("#br-theme-toggle");
    assert.equal(await page.evaluate(() => document.documentElement.getAttribute("data-theme")), "light");
    await page.click("#br-theme-toggle");
    assert.equal(await page.evaluate(() => document.documentElement.getAttribute("data-theme")), "dark");

    // Verify Marmite integrated Fuse.js search modal & match snippets
    await page.click("#search-toggle");
    await page.waitForSelector("body.show #marmite-search-input");
    await page.fill("#marmite-search-input", "SoundThis");
    await page.waitForSelector("#marmite-search-bar-result li a", { timeout: 5000 });
    const searchResultsText = await page.locator("#marmite-search-bar-result").textContent();
    assert.match(searchResultsText || "", /SoundThis/);
    const snippetCount = await page.locator("#marmite-search-bar-result .search-match-snippet mark").count();
    assert.ok(snippetCount > 0, "Expected highlighted <mark> match snippets in search results");
    const innerOverflowY = await page.evaluate(() => getComputedStyle(document.getElementById("marmite-search-bar-result")).overflowY);
    assert.equal(innerOverflowY, "visible", "Inner search results list should not create a second scrollbar");
    await page.keyboard.press("Escape");

    // Verify language toggle EN -> PT-BR on Homepage
    assert.equal(await page.evaluate(() => document.documentElement.getAttribute("data-lang")), "en");
    await page.click("#br-lang-toggle");
    assert.equal(await page.evaluate(() => document.documentElement.getAttribute("data-lang")), "pt");
    assert.ok(await page.locator('[data-lang-block="pt"] h2:has-text("Olá, eu sou o Rodrigo")').isVisible());

    // Navigate to Resume while in PT-BR -> opens resume-pt.html
    await page.click('#br-nav-tabs a[data-tab-key="resume"]');
    await page.waitForURL("**/resume-pt.html");
    assert.match((await page.textContent("main")) || "", /Experiência Profissional/);

    // Toggle language back to EN directly from resume-pt.html -> redirects to resume.html
    await page.click("#br-lang-toggle");
    await page.waitForURL("**/resume.html");
    assert.match((await page.textContent("main")) || "", /Work Experience/);

    // Navigate to Projects and verify 6 EN cards per page (full 3x2 grid)
    await page.click('#br-nav-tabs a[data-tab-key="projects"]');
    await page.waitForURL("**/projects.html");
    const visibleEnCards = await page.locator('.br-project-card[data-item-lang="en"]').count();
    assert.equal(visibleEnCards, 9, `Expected 9 EN project cards on page 1, got ${visibleEnCards}`);
    const top6Titles = await page
      .locator('.br-project-card[data-item-lang="en"] .br-project-name')
      .evaluateAll((els) => els.slice(0, 6).map((el) => el.textContent.trim()));
    assert.deepEqual(top6Titles, ["WhatsHide", "Many Equations", "UBack", "mymessages", "SoundThis", "phonecam"]);

    // Verify Projects pagination works (Next -> projects-2.html)
    await page.click(".br-page-next");
    await page.waitForURL("**/projects-2.html");
    const page2Cards = await page.locator(".br-project-card").count();
    assert.ok(page2Cards > 0, "Expected project cards on projects-2.html");

    // Navigate back to page 1 and open WhatsHide project post
    await page.click(".br-page-prev");
    await page.waitForURL(/\/projects(-1)?\.html$/);
    await page.click('a.br-project-name[href*="projects-whatshide.html"]');
    await page.waitForURL("**/projects-whatshide.html");
    const bannerText = await page.locator(".br-project-banner").textContent();
    assert.match(bannerText || "", /Visit Project Home/);
    assert.match(bannerText || "", /View on GitHub/);
    assert.match(bannerText || "", /1,000\+ users/);

    // Navigate to Posts and verify only active language (EN) blog posts are visible (no projects, no EN+PT duplicates)
    await page.click('#br-nav-tabs a[data-tab-key="posts"]');
    await page.waitForURL("**/posts.html");
    const visibleEnPosts = await page.locator(".br-post-row:visible").count();
    assert.ok(visibleEnPosts >= 4, `Expected at least 4 visible EN blog posts (no projects or PT duplicates), got ${visibleEnPosts}`);
    const visiblePtPostsInEn = await page.locator('.br-post-row[data-item-lang="pt"]:visible').count();
    assert.equal(visiblePtPostsInEn, 0, "Expected zero visible PT posts while EN language is active");
    const projectLinksInPosts = await page.locator('.br-post-row a[href*="projects-"]').count();
    assert.equal(projectLinksInPosts, 0, "Expected zero project links in Posts page");

    // Verify About & Sobre pages render both profile photo and robot avatar loaded cleanly
    for (const aboutPath of ["/about.html", "/about-pt.html"]) {
      await page.goto(`${baseUrl}${aboutPath}`, { waitUntil: "networkidle" });
      await page.waitForSelector(".br-about-identity");
      const loadedImages = await page.locator(".br-about-identity img").evaluateAll((imgs) =>
        imgs.map((img) => ({
          src: img.getAttribute("src"),
          complete: img.complete,
          naturalWidth: img.naturalWidth,
        }))
      );
      assert.equal(loadedImages.length, 2, `Expected 2 identity images on ${aboutPath}`);
      for (const img of loadedImages) {
        assert.ok(img.complete && img.naturalWidth > 0, `Image failed to load on ${aboutPath}: ${JSON.stringify(img)}`);
      }
      // Verify hover reveals the photo behind the robot avatar and stays revealed after mouse leave
      await page.hover(".br-about-identity");
      await page.mouse.move(0, 0);
      await page.waitForTimeout(100);
      const isRevealed = await page.locator(".br-about-identity").evaluate((el) => el.classList.contains("is-revealed"));
      assert.equal(isRevealed, true, `Expected .br-about-identity.is-revealed to persist after mouse leave on ${aboutPath}`);
      // Clicking hides again, clicking a second time reveals again
      await page.click(".br-about-avatars");
      const hiddenAfterClick = await page.locator(".br-about-identity").evaluate((el) => !el.classList.contains("is-revealed"));
      assert.equal(hiddenAfterClick, true, `Expected click to hide robot reveal on ${aboutPath}`);
      await page.click(".br-about-avatars");
      const revealedAgain = await page.locator(".br-about-identity").evaluate((el) => el.classList.contains("is-revealed"));
      assert.equal(revealedAgain, true, `Expected second click to reveal again on ${aboutPath}`);
    }

    // Verify Resume & Currículo pages expose working Download PDF and Download .md links
    for (const resumeCheck of [
      { path: "/resume.html", pdf: "rodrigo-vieira-da-silva-resume-en.pdf", md: "rodrigo-vieira-da-silva-resume-en.md" },
      { path: "/resume-pt.html", pdf: "rodrigo-vieira-da-silva-resume-pt.pdf", md: "rodrigo-vieira-da-silva-resume-pt.md" },
    ]) {
      await page.goto(`${baseUrl}${resumeCheck.path}`, { waitUntil: "networkidle" });
      const pdfLink = page.locator(`.br-resume-downloads a[href*="${resumeCheck.pdf}"]`);
      const mdLink = page.locator(`.br-resume-downloads a[href*="${resumeCheck.md}"]`);
      assert.equal(await pdfLink.count(), 1, `Expected PDF download button on ${resumeCheck.path}`);
      assert.equal(await mdLink.count(), 1, `Expected Markdown download button on ${resumeCheck.path}`);
      const pdfRes = await page.request.get(`${baseUrl}/${resumeCheck.pdf}`);
      assert.equal(pdfRes.status(), 200);
      assert.match(pdfRes.headers()["content-type"] || "", /application\/pdf/);
      const mdRes = await page.request.get(`${baseUrl}/${resumeCheck.md}`);
      assert.equal(mdRes.status(), 200);
      assert.match(mdRes.headers()["content-type"] || "", /text\/markdown/);
    }

    // Verify header tab order stays consistent across every main page (EN & PT-BR)
    const expectedTabKeys = ["home", "projects", "posts", "resume", "about"];
    const expectedEnLabels = ["Home", "Projects", "Posts", "Resume", "About"];
    const expectedPtLabels = ["Início", "Projetos", "Posts", "Currículo", "Sobre"];
    const pagesToCheck = [
      "/index.html",
      "/projects.html",
      "/posts.html",
      "/resume.html",
      "/resume-pt.html",
      "/about.html",
      "/about-pt.html",
      "/archive.html",
      "/projects-whatshide.html",
    ];
    for (const p of pagesToCheck) {
      await page.goto(`${baseUrl}${p}`, { waitUntil: "networkidle" });
      const keys = await page
        .locator("#br-nav-tabs .br-tab")
        .evaluateAll((els) => els.map((el) => el.getAttribute("data-tab-key")));
      assert.deepEqual(keys, expectedTabKeys, `Unexpected nav tab key order on ${p}: ${JSON.stringify(keys)}`);
      const labels = await page
        .locator("#br-nav-tabs .br-tab")
        .evaluateAll((els) => els.map((el) => el.textContent.trim()));
      const activeLang = await page.locator("html").getAttribute("data-lang");
      assert.deepEqual(
        labels,
        activeLang === "pt" ? expectedPtLabels : expectedEnLabels,
        `Unexpected nav tab labels on ${p} (${activeLang}): ${JSON.stringify(labels)}`
      );
    }

    assert.deepEqual(pageErrors, []);
  } finally {
    await browser.close();
    server.close();
  }
});

test("registers and executes WebMCP tools via document.modelContext.registerTool", async () => {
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
    await page.addInitScript(() => {
      window.__webmcpTools = new Map();
      Object.defineProperty(document, "modelContext", {
        configurable: true,
        value: {
          registerTool(tool) {
            window.__webmcpTools.set(tool.name, tool);
          },
        },
      });
    });

    await page.goto(`${baseUrl}/index.html`, { waitUntil: "networkidle" });
    await page.waitForFunction(
      () => window.__webmcpTools && window.__webmcpTools.size >= 5,
      null,
      { timeout: 15000 }
    );

    const registeredNames = await page.evaluate(() => Array.from(window.__webmcpTools.keys()));
    assert.deepEqual(
      registeredNames.sort(),
      ["get_profile_and_resume", "list_projects", "search_site", "switch_language", "switch_theme"]
    );

    const searchRes = JSON.parse(
      await page.evaluate(() => window.__webmcpTools.get("search_site").execute({ query: "SoundThis" }))
    );
    assert.ok(searchRes.count >= 1, "WebMCP search_site should find SoundThis");

    const projectsRes = JSON.parse(
      await page.evaluate(() => window.__webmcpTools.get("list_projects").execute({ language: "en" }))
    );
    assert.ok(projectsRes.count >= 6, "WebMCP list_projects should return EN projects");

    const profileRes = JSON.parse(
      await page.evaluate(() => window.__webmcpTools.get("get_profile_and_resume").execute({}))
    );
    assert.equal(profileRes.yearsExperience, new Date().getFullYear() - 2011);

    const themeRes = JSON.parse(
      await page.evaluate(() => window.__webmcpTools.get("switch_theme").execute({ theme: "light" }))
    );
    assert.equal(themeRes.theme, "light");
  } finally {
    await browser.close();
    server.close();
  }
});
