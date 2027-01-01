import assert from "node:assert/strict";
import { readFile, readdir } from "node:fs/promises";
import { chromium, firefox } from "playwright";
import { preview } from "vite";
import { tools, stories, appPages } from "../src/data/catalogue.js";

const paths = [
  "/",
  "/resume/",
  ...tools.concat(stories, appPages).map((item) => item.href),
];
const files = await readdir("dist", { recursive: true });
const built = files
  .filter((x) => x.endsWith("index.html"))
  .map((x) => "/" + x.slice(0, -10));
assert.deepEqual(built.sort(), paths.slice().sort());
const sitemap = await readFile("dist/sitemap.xml", "utf8");
const server = await preview({
  preview: { host: "127.0.0.1", port: 4176, open: false },
});
const baseURL = server.resolvedUrls.local[0];
const browser = await (
  process.env.BROWSER === "firefox" ? firefox : chromium
).launch({ executablePath: process.env.CHROMIUM_PATH });
const problems = [];
const options = {
  baseURL,
  reducedMotion: "reduce",
  viewport: { width: 360, height: 800 },
};
try {
  const page = await browser.newPage(options);
  page.setDefaultTimeout(7000);
  page.on("pageerror", (error) => problems.push(error.message));
  page.on("console", (msg) => {
    if (msg.type() === "error") problems.push(msg.text());
  });
  page.on("requestfailed", (req) =>
    problems.push(req.url() + " " + req.failure().errorText),
  );
  const checked = new Set();
  assert.equal((await page.request.get("/no-such-address/")).status(), 404);
  for (const path of paths.concat("/404.html")) {
    assert.equal((await page.goto(path)).status(), 200, path);
    const canonical = await page
      .locator('[rel="canonical"]')
      .getAttribute("href");
    assert.equal(new URL(canonical).pathname, path);
    if (path !== "/404.html") assert(sitemap.includes(">" + canonical + "<"));
    assert(await page.title());
    assert(
      await page.locator('meta[name="description"]').getAttribute("content"),
    );
    const image = await page
      .locator('meta[property="og:image"]')
      .getAttribute("content");
    assert(files.includes(new URL(image).pathname.slice(1)));
    if (path === "/kindling/") await page.waitForSelector("article");
    await page.evaluate(() => document.fonts.ready);
    const links = await page
      .locator("a[href]")
      .evaluateAll((els) => els.map((el) => el.href));
    for (const url of links) {
      if (!url.startsWith(baseURL) || checked.has(url)) continue;
      const response = await page.request.get(url);
      assert.equal(response.status(), 200, url);
      const id = new URL(url).hash.slice(1);
      if (id) assert((await response.text()).includes('id="' + id + '"'), url);
      checked.add(url);
    }
    for (const width of [360, 768, 1440, 320]) {
      await page.setViewportSize({ width, height: 800 });
      assert(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
        path + " overflows " + width,
      );
    }
    if (path === "/") {
      assert.equal(await page.locator("[data-demo]").count(), 0);
      assert.equal(
        await page.locator(".story-card .project-art").count(),
        stories.length,
      );
      assert.equal(await page.locator(".systems .product-mark").count(), 2);
      assert(await page.locator('.intro a[href="/kindling/"]').isVisible());
      assert(
        await page.locator('.profile-links a[href="/resume/"]').isVisible(),
      );
      await page.locator(".tool-menu summary").press("Enter");
      await page.locator('.tool-menu a[href="/#tools"]').press("Enter");
      await page.waitForURL("**/#tools");
      assert(
        await page.locator(".featured-tool .open-tool").first().isVisible(),
      );
    }
    if (path === "/toronto-recreation/") {
      await page.waitForSelector(".place");
      assert.equal(
        await page.evaluate(() =>
          performance
            .getEntriesByType("resource")
            .some((x) => x.name.endsWith("programs.bin")),
        ),
        false,
      );
      await page.fill("#query", "High park");
      const highPark = page.getByText("High Park", { exact: true });
      await highPark.click();
      assert.match(await page.innerText("#detail"), /Bloor St W/i);
      await page.click("#detail .save");
      await page.click("#close");
      await page.reload();
      await page.waitForSelector(".place");
      await page.click("#saved");
      assert.equal(await page.innerText("#count"), "1 place");
      await page.click("#results .save");
      assert.equal(await page.innerText("#count"), "0 places");
      await page.click("#clear");
      await page.click("#plus");
      await page.click("#area");
      assert.match(await page.innerText("#count"), /in area/);
      await page.click("#fit");
      // Pin the clock to the fixture's publication day so this works between seasons.
      const { updated } = await (
        await page.request.get("/toronto-recreation/places.json")
      ).json();
      await page.clock.setFixedTime(new Date(updated + "T05:00:00Z"));
      await page.click('[data-mode="drop"]');
      await page.waitForSelector(".place b");
      await page.selectOption("#activity", "Swimming");
      await page.locator(".place").first().click();
      await page.waitForSelector(".sessions article");
      assert.match(await page.innerText(".sessions"), /swim|aquatic/i);
      await page.click("#close");
      await page.click('[data-mode="courses"]');
      await page.locator(".place").first().click();
      await page.waitForSelector(
        '.sessions a[href*="activecommunities.com/toronto/activity/search/detail/"]',
      );
      await page.click("#close");
      await page.clock.setFixedTime(new Date());
    }
    if (path === "/crew-scheduling/") {
      const state = () => page.getAttribute("#report", "data-state");
      assert.equal(await state(), "block");
      assert.match(await page.innerText("#alerts"), /0:30 short/);
      await page.fill("#in-start", "2026-11-13T08:00");
      assert.equal(await state(), "within");
      await page.click("#new");
      assert.equal(await state(), "incomplete");
      assert(
        await page
          .locator("form")
          .evaluate((form) =>
            [...new FormData(form).values()].every((v) => v === ""),
          ),
      );
      await page.selectOption("#in-mission", "other");
      assert.equal(await state(), "scope");
      await page.click("#example");
      await page.selectOption("#in-crew", "single");
      assert(await page.locator("#in-h24").isVisible());
      await page.selectOption("#in-long", "due");
      assert(await page.locator("#in-previousEnd").isVisible());
      await page.selectOption("#in-mode", "peak");
      assert.equal(await page.inputValue("#in-d7"), "");
      await page.selectOption("#in-fit", "no");
      assert.equal(await state(), "stop");
    }
    if (path.startsWith("/work/"))
      assert(await page.locator(".project-art").isVisible());
    if (path === "/work/payroll-to-ledger/") {
      await page.click("[data-payroll]");
      await page.keyboard.press("Enter");
      assert.equal(await page.getAttribute("[data-demo]", "data-step"), "2");
    }
    if (path === "/work/matching-desk/") {
      await page.click("[data-match]");
      await page.keyboard.press("Enter");
      await page.keyboard.press("Tab");
      await page.keyboard.press("Enter");
      assert.equal(await page.locator("[data-result=Accepted]").count(), 1);
      assert.equal(await page.locator("[data-result=Rejected]").count(), 1);
    }
    if (path === "/work/project-health/") {
      await page.locator("input[type=range]").press("End");
      assert.equal(await page.getAttribute("[data-demo]", "data-step"), "2");
    }
  }
  const plain = await browser.newPage({ ...options, javaScriptEnabled: false });
  for (const path of ["/", "/resume/", ...stories.map((item) => item.href)]) {
    await plain.goto(path);
    assert(await plain.locator("h1").isVisible(), path);
    await plain.locator(".site-nav summary").first().press("Enter");
    assert(await plain.locator('.site-nav a[href="/kindling/"]').isVisible());
  }
  await plain.close();
  await page.goto("/kindling/");
  await page.waitForFunction(
    async () =>
      (await navigator.serviceWorker.getRegistration())?.active?.state ===
      "activated",
  );
  await page.click("#add");
  await page.fill("#note", "Offline test");
  await page.click("form .primary");
  const note = page.locator("article").filter({ hasText: "Offline test" });
  await note.waitFor();
  await page.reload();
  await note.waitFor();
  await page.context().setOffline(true);
  await page.reload();
  await note.waitFor();
  assert(await page.locator(".site-brand").isVisible());
  await page.evaluate(() => document.fonts.ready);
  assert(
    await page.evaluate(() =>
      Array.from(document.fonts).some(
        (font) => font.family === "Plex" && font.status === "loaded",
      ),
    ),
  );
  assert.deepEqual(problems, []);
  console.log(
    paths.length,
    "pages, 404, links, story controls, no-script navigation and offline Kindling passed",
  );
} finally {
  await browser.close();
  await server.close();
}
