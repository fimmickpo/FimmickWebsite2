import { mkdirSync, writeFileSync } from "node:fs";
import { chromium } from "playwright";
import { probeFailures, samplePassingReport } from "./assert-404-probe.mjs";

const phase = process.argv[2];
const base = process.argv[3] || "http://127.0.0.1:3102";
const dir = process.argv[4];
if (!phase || !dir) {
  console.error("usage: probe-404-catalog.mjs <phase> <base> <outdir>");
  process.exit(1);
}
mkdirSync(dir, { recursive: true });
const sample = samplePassingReport();
const browser = await chromium.launch({ args: ["--no-sandbox", "--disable-dev-shm-usage"] });
const out = { phase, chromium: browser.version(), head: process.env.GIT_HEAD || "", buildId: process.env.BUILD_ID || "", ordinary: [], fonts: [], clicks: [] };
for (const expected of sample.ordinary) {
  const context = await browser.newContext();
  const page = await context.newPage();
  const response = await page.goto(base + expected.path, { waitUntil: "domcontentloaded" });
  const status = response?.status() ?? 0;
  out.ordinary.push({ path: expected.path, status });
  console.log("ORD", expected.path, status);
  await context.close();
}
for (const expected of sample.fonts) {
  const links = sample.clicks.filter((click) => click.from === expected.path);
  const context = await browser.newContext({ javaScriptEnabled: false, viewport: { width: 390, height: 844 } });
  const page = await context.newPage();
  const response = await page.goto(base + expected.path, { waitUntil: "load" });
  await page.waitForFunction(() => getComputedStyle(document.querySelector("nav.nf-lang")).display === "flex");
  const fonts = await page.evaluate(() => {
    const family = (selector) => getComputedStyle(document.querySelector(selector)).fontFamily;
    return {
      body: family("body"),
      h1: family("h1"),
      nav: family("nav.nf-lang"),
      variable: getComputedStyle(document.documentElement).getPropertyValue("--font-roboto").trim(),
      h1Text: document.querySelector("h1").textContent.replace(/\s+/g, " ").trim(),
      lang: document.documentElement.lang,
      navCount: document.querySelectorAll("nav.lang, nav.mm-lang, nav.nf-lang").length,
    };
  });
  const shot = `${expected.path.replaceAll("/", "")}-390.png`;
  await page.screenshot({ path: `${dir}/${shot}` });
  out.fonts.push({
    path: expected.path,
    status: response?.status() ?? 0,
    expectLang: expected.expectLang,
    expectHeading: expected.expectHeading,
    screenshot: shot,
    ...fonts,
  });
  await context.close();
  for (const link of links) {
    const ctx = await browser.newContext({ javaScriptEnabled: false, viewport: { width: 390, height: 844 } });
    const fresh = await ctx.newPage();
    await fresh.goto(base + expected.path, { waitUntil: "domcontentloaded" });
    const anchor = fresh.locator("nav.nf-lang").getByRole("link", { name: link.text, exact: true });
    const [landing] = await Promise.all([
      fresh.waitForNavigation({ waitUntil: "domcontentloaded" }),
      anchor.click(),
    ]);
    out.clicks.push({
      from: expected.path,
      text: link.text,
      href: link.href,
      landed: new URL(fresh.url()).pathname,
      status: landing?.status() ?? 0,
      lang: await fresh.locator("html").getAttribute("lang"),
    });
    await ctx.close();
  }
}
await browser.close();
writeFileSync(`${dir}/results.json`, JSON.stringify(out, null, 2));
const failures = probeFailures(out);
for (const failure of failures) console.error(`FAIL ${failure}`);
if (failures.length) process.exit(1);
console.log(`PASS ${phase} probes ${out.fonts.length} clicks ${out.clicks.length}`);
