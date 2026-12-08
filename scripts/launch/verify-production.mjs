#!/usr/bin/env node
/**
 * Launch readiness: checks a running deployment's configuration from the outside, with plain HTTP
 * requests (no browser, no form is submitted, nothing is written).
 *
 *   BASE_URL=https://www.fimmick.com node scripts/launch/verify-production.mjs
 *   BASE_URL=https://<preview>.vercel.app node scripts/launch/verify-production.mjs --expect=review
 *   BASE_URL=http://localhost:3100 node scripts/launch/verify-production.mjs --expect=production --gtm=GTM-XXXXXXX
 *
 * --expect=production (default): indexable, robots allows crawling, no noindex anywhere.
 * --expect=review: the opposite, for a preview that must never be indexed.
 * --gtm=<id>: the Tag Manager container that must load exactly once per page (production only).
 * --sitemap-line=optional: do not fail when robots.txt has no Sitemap line (before domain cutover, runbook R1).
 *
 * Exit code 0 when every check passes; 1 otherwise. docs/launch/RUNBOOK.md says when to run it.
 */

const args = Object.fromEntries(process.argv.slice(2).map((a) => a.replace(/^--/, "").split("=")).map(([k, v = "true"]) => [k, v]));
const base = (process.env.BASE_URL || "http://localhost:3100").replace(/\/+$/, "");
const expect = args.expect === "review" ? "review" : "production";
const canonical = (process.env.CANONICAL_ORIGIN || "https://www.fimmick.com").replace(/\/+$/, "");
const gtm = args.gtm || "";
const sitemapLineOptional = args["sitemap-line"] === "optional";
const locales = ["en", "zh-hant", "zh-hans"];

const results = [];
const check = (name, ok, detail = "") => results.push({ name, ok: Boolean(ok), detail });

async function get(path, init = {}) {
  const res = await fetch(base + path, { redirect: "manual", headers: { "accept-language": "en", "user-agent": "fimmick-launch-check" }, ...init });
  const body = res.status >= 300 && res.status < 400 ? "" : await res.text();
  return { status: res.status, headers: res.headers, body, location: res.headers.get("location") || "" };
}

/** Follow redirects by hand and count the hops (a trailing-slash change is not one). */
async function hops(path) {
  let current = path;
  let count = 0;
  let res = await get(current);
  for (let n = 0; n < 5 && res.status >= 300 && res.status < 400; n++) {
    const next = new URL(res.location, base).pathname;
    if (next.replace(/\/+$/, "") !== current.replace(/\/+$/, "")) count++;
    current = next;
    res = await get(current);
  }
  return { final: current, status: res.status, hops: count };
}

const metaRobots = (html) => (html.match(/<meta[^>]+name="robots"[^>]*>/i) || [""])[0];
const canonicalOf = (html) => (html.match(/<link[^>]+rel="canonical"[^>]+href="([^"]+)"/i) || [, ""])[1];

// 1. The root sends the visitor to a locale home (temporary, by Accept-Language).
{
  const root = await get("/");
  check("/ redirects to /en (307)", root.status === 307 && /\/en\/?$/.test(new URL(root.location, base).pathname), `${root.status} → ${root.location}`);
}

// 2. Locale homes and a sample of key pages: status, indexability, canonical, headers, booking link, analytics.
const pages = locales.flatMap((l) => [`/${l}`, `/${l}/products`, `/${l}/services`, `/${l}/solutions`, `/${l}/contact`]);
for (const path of pages) {
  const res = await get(path);
  const robots = metaRobots(res.body);
  const noindex = /noindex/i.test(robots) || /noindex/i.test(res.headers.get("x-robots-tag") || "");
  check(`${path} returns 200`, res.status === 200, String(res.status));
  if (res.status !== 200) continue;
  check(`${path} ${expect === "production" ? "is indexable" : "is noindex"}`, expect === "production" ? !noindex : noindex, robots || res.headers.get("x-robots-tag") || "no robots meta");
  const href = canonicalOf(res.body);
  check(`${path} canonical is ${canonical}${path}`, href === canonical + path, href || "none");
  check(`${path} links mailto:business@fimmick.com`, res.body.includes("mailto:business@fimmick.com"));
  if (expect === "production") {
    check(`${path} sends Strict-Transport-Security`, /max-age=\d+/.test(res.headers.get("strict-transport-security") || ""), res.headers.get("strict-transport-security") || "missing");
    check(`${path} sends a Content-Security-Policy`, Boolean(res.headers.get("content-security-policy")), "");
    if (gtm) {
      const loads = res.body.split(`id=${gtm}`).length - 1 + (res.body.split(`'${gtm}'`).length - 1) + (res.body.split(`"${gtm}"`).length - 1);
      check(`${path} loads Tag Manager ${gtm} once`, loads >= 1 && res.body.split("gtm-loader").length - 1 <= 2, `${loads} reference(s)`);
    }
  }
  check(`${path} has no Calendly link`, !/calendly\.com/i.test(res.body));
}

// 3. robots.txt, sitemap.xml and llms.txt.
{
  const robots = await get("/robots.txt");
  check("/robots.txt returns 200", robots.status === 200, String(robots.status));
  const disallowAll = /^Disallow:\s*\/\s*$/im.test(robots.body);
  if (expect === "production") {
    check("robots.txt allows crawling", !disallowAll && /^Allow:\s*\/\s*$/im.test(robots.body));
    check("robots.txt keeps /api/ private", /^Disallow:\s*\/api\/\s*$/im.test(robots.body));
    const line = robots.body.match(/^Sitemap:\s*(\S+)/im)?.[1] || "";
    if (line || !sitemapLineOptional) check(`robots.txt lists ${canonical}/sitemap.xml`, line === `${canonical}/sitemap.xml`, line || "no Sitemap line (runbook R1)");
  } else check("robots.txt disallows everything", disallowAll);

  const sitemap = await get("/sitemap.xml");
  const locs = [...sitemap.body.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
  check("/sitemap.xml returns 200", sitemap.status === 200, String(sitemap.status));
  check(`sitemap lists URLs on ${canonical} only`, locs.length > 0 && locs.every((u) => u.startsWith(`${canonical}/`)), `${locs.length} URLs`);

  for (const file of ["/llms.txt", "/llms-full.txt"]) {
    const llms = await get(file);
    // The llms files link to the host that served them (app/llms.txt/route.ts), so on the live domain that is
    // the canonical origin, and on a preview or local build it is that build's own address.
    check(`${file} returns 200 and links pages on ${base}`, llms.status === 200 && llms.body.includes(`${base}/en/`), String(llms.status));
  }
}

// 4. Old links reach their page in one hop.
const moves = [
  ["/en/products/aiso", "/en/products/geo"],
  ["/en/products/website-cms", "/en/products/ai-website"],
  ["/en/products/customer-ops", "/en/products/crm-ops"],
  ["/en/case-studies", "/en/cases"],
  ["/en/workshop", "/en/seminars"],
  ["/zh-hk/contact", "/zh-hant/contact"],
];
for (const [from, to] of moves) {
  const r = await hops(from);
  check(`${from} → ${to} in one hop`, r.final.replace(/\/+$/, "") === to && r.status === 200 && r.hops === 1, `${r.hops} hop(s) to ${r.final} (${r.status})`);
}

// 5. A missing page answers 404, not 200.
{
  const missing = await get("/en/this-page-does-not-exist");
  check("an unknown path answers 404", missing.status === 404, String(missing.status));
}

const failed = results.filter((r) => !r.ok);
for (const r of results) console.log(`${r.ok ? "PASS" : "FAIL"}  ${r.name}${r.detail ? `  (${r.detail})` : ""}`);
console.log(`\n${base} (${expect}): ${results.length - failed.length}/${results.length} checks pass`);
process.exit(failed.length ? 1 : 0);
