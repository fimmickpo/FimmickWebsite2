#!/usr/bin/env node
/**
 * Lab vitals per page template and locale, with Playwright's Chromium only (nothing downloaded).
 * A mid-range phone: 390x844, 4x CPU slowdown, 1.6 Mbps down / 750 kbps up / 150 ms RTT.
 * Each page loads RUNS times (default 3) in a fresh context with a cold cache; the median is reported.
 *
 *   npx next start -p 3100 &
 *   node scripts/perf/template-vitals.mjs [--base http://localhost:3100] [--runs 3] [--out vitals.json] [--locales zh-hant,zh-hans]
 *   node scripts/perf/template-vitals.mjs --paths /en/services/seo-aeo,/en/services/crm-sales --runs 9
 *
 * --paths measures just those pages (any page, not only the templates below) and ignores --locales.
 *
 * Reported per page: LCP (ms) and its element, CLS, TBT (sum of long-task time over 50 ms, up to LCP+5 s),
 * LoAF (sum of Long Animation Frame blockingDuration from FCP to the same end point; reported, not gated; n/a without LoAF support),
 * TTFB, transferred bytes (all requests, and JS only), and the request count.
 * Budgets (exit 1 when a median misses one): LCP 2500 ms, CLS 0.1, TBT 300 ms.
 */
import fs from "node:fs";
import { chromium } from "playwright";
import { loafBlockingAfter } from "./loaf.mjs";

const arg = (name, fallback) => (process.argv.includes(name) ? process.argv[process.argv.indexOf(name) + 1] : fallback);
const base = arg("--base", "http://localhost:3100");
const runs = Number(arg("--runs", "3"));
const out = arg("--out", "");
const locales = arg("--locales", "en,zh-hant,zh-hans").split(",");
const budget = { lcp: 2500, cls: 0.1, tbt: 300 };

// One page per template, in each locale.
const templates = {
  home: "",
  "products hub": "/products",
  product: "/products/geo",
  "solutions hub": "/solutions",
  solution: "/solutions/content-production",
  "services hub": "/services",
  service: "/services/seo-aeo",
  "case study": "/cases/property",
  article: "/knowledge-hub",
  contact: "/contact",
};
const only = arg("--paths", "");
const pages = only
  ? only.split(",").map((path) => ({ template: "page", locale: path.split("/")[1], path }))
  : locales.flatMap((locale) => Object.entries(templates).map(([template, path]) => ({ template, locale, path: `/${locale}${path}` })));

const median = (xs) => [...xs].sort((a, b) => a - b)[Math.floor(xs.length / 2)];

/** Installed before any page script: collects LCP, layout shifts and long tasks. */
const observe = () => {
  window.__v = { lcp: 0, lcpEl: "", cls: 0, tasks: [], fcp: 0, loaf: null };
  new PerformanceObserver((l) => {
    for (const e of l.getEntries()) {
      window.__v.lcp = e.startTime;
      const el = e.element;
      window.__v.lcpEl = el ? `${el.tagName.toLowerCase()}${el.className && typeof el.className === "string" ? "." + el.className.split(" ")[0] : ""}` : "";
    }
  }).observe({ type: "largest-contentful-paint", buffered: true });
  new PerformanceObserver((l) => {
    for (const e of l.getEntries()) if (!e.hadRecentInput) window.__v.cls += e.value;
  }).observe({ type: "layout-shift", buffered: true });
  new PerformanceObserver((l) => {
    for (const e of l.getEntries()) window.__v.tasks.push([e.startTime, e.duration]);
  }).observe({ type: "longtask", buffered: true });
  new PerformanceObserver((l) => {
    for (const e of l.getEntries()) if (e.name === "first-contentful-paint") window.__v.fcp = e.startTime;
  }).observe({ type: "paint", buffered: true });
  if (PerformanceObserver.supportedEntryTypes.includes("long-animation-frame")) {
    window.__v.loaf = [];
    new PerformanceObserver((l) => {
      for (const e of l.getEntries()) window.__v.loaf.push({ startTime: e.startTime, blockingDuration: e.blockingDuration });
    }).observe({ type: "long-animation-frame", buffered: true });
  }
};

const browser = await chromium.launch();
const rows = [];
for (const p of pages) {
  const samples = [];
  for (let i = 0; i < runs; i++) {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true });
    const page = await context.newPage();
    const cdp = await context.newCDPSession(page);
    await cdp.send("Network.enable");
    await cdp.send("Network.emulateNetworkConditions", { offline: false, latency: 150, downloadThroughput: (1.6 * 1024 * 1024) / 8, uploadThroughput: (750 * 1024) / 8 });
    await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });
    let bytes = 0;
    let js = 0;
    let requests = 0;
    cdp.on("Network.loadingFinished", (e) => {
      bytes += e.encodedDataLength;
      requests += 1;
    });
    const types = new Map();
    cdp.on("Network.responseReceived", (e) => types.set(e.requestId, e.type));
    cdp.on("Network.loadingFinished", (e) => {
      if (types.get(e.requestId) === "Script") js += e.encodedDataLength;
    });
    await page.addInitScript(observe);
    await page.goto(base + p.path, { waitUntil: "load", timeout: 120_000 });
    // Let late paints, shifts and hydration tasks land, then stop counting.
    await page.waitForTimeout(5000);
    const v = await page.evaluate(() => {
      const nav = performance.getEntriesByType("navigation")[0];
      const end = window.__v.lcp + 5000;
      const tbt = window.__v.tasks.filter(([s]) => s < end).reduce((t, [, d]) => t + Math.max(0, d - 50), 0);
      return { lcp: Math.round(window.__v.lcp), lcpEl: window.__v.lcpEl, cls: Number(window.__v.cls.toFixed(3)), tbt: Math.round(tbt), ttfb: Math.round(nav.responseStart), fcp: window.__v.fcp, end, loaf: window.__v.loaf };
    });
    const { fcp, end, loaf, ...vitals } = v;
    vitals.loafBlocking = loaf ? Math.round(loafBlockingAfter(loaf, fcp, end)) : null;
    samples.push({ ...vitals, kb: Math.round(bytes / 1024), jsKb: Math.round(js / 1024), requests });
    await context.close();
  }
  const row = {
    template: p.template,
    locale: p.locale,
    path: p.path,
    lcp: median(samples.map((s) => s.lcp)),
    lcpEl: samples[0].lcpEl,
    cls: median(samples.map((s) => s.cls)),
    tbt: median(samples.map((s) => s.tbt)),
    loafBlocking: samples.some((s) => s.loafBlocking === null) ? null : median(samples.map((s) => s.loafBlocking)),
    ttfb: median(samples.map((s) => s.ttfb)),
    kb: median(samples.map((s) => s.kb)),
    jsKb: median(samples.map((s) => s.jsKb)),
    requests: median(samples.map((s) => s.requests)),
  };
  row.over = ["lcp", "cls", "tbt"].filter((k) => row[k] > budget[k]);
  rows.push(row);
  console.log(
    `${p.path.padEnd(34)} LCP ${String(row.lcp).padStart(5)} ms (${row.lcpEl})  CLS ${row.cls}  TBT ${row.tbt} ms  LoAF ${row.loafBlocking === null ? "n/a" : row.loafBlocking + " ms"}  TTFB ${row.ttfb} ms  ${row.kb} KB (JS ${row.jsKb} KB, ${row.requests} req)${row.over.length ? "  OVER: " + row.over.join(",") : ""}`,
  );
}
await browser.close();
if (out) fs.writeFileSync(out, JSON.stringify({ base, runs, budget, rows }, null, 2));
const over = rows.filter((r) => r.over.length);
console.log(over.length ? `${over.length} page(s) over budget` : "all pages within budget");
process.exit(over.length ? 1 : 0);
