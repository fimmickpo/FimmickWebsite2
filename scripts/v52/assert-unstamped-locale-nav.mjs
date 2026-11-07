/**
 * Reads Next's own prerendered HTML, before stamp-locale-hrefs.mjs runs.
 * Each desktop and mobile language nav must already contain EN, 繁 and 简
 * pointing at the same route. The post-build stamp is not the proof.
 */
import fs from "node:fs";
import path from "node:path";

const appDir = path.join(process.cwd(), ".next/server/app");
const pages = [
  ["en.html", "/en"],
  ["zh-hant.html", "/zh-hant"],
  ["zh-hans.html", "/zh-hans"],
  ["en/products/geo.html", "/en/products/geo"],
  ["zh-hant/products/geo.html", "/zh-hant/products/geo"],
  ["zh-hans/products/geo.html", "/zh-hans/products/geo"],
  ["en/contact.html", "/en/contact"],
  ["zh-hant/contact.html", "/zh-hant/contact"],
  ["zh-hans/contact.html", "/zh-hans/contact"],
  ["en/services.html", "/en/services"],
  ["zh-hant/services.html", "/zh-hant/services"],
  ["zh-hans/services.html", "/zh-hans/services"],
];

function nav(html, cls) {
  const start = html.indexOf(`<nav class="${cls}"`);
  if (start < 0) return null;
  const end = html.indexOf("</nav>", start);
  return end < 0 ? null : html.slice(start, end + "</nav>".length);
}

function hrefs(block) {
  return [...block.matchAll(/<a [^>]*href="([^"]+)"/g)].map((m) => m[1]);
}

const failures = [];
for (const [rel, route] of pages) {
  const file = path.join(appDir, rel);
  if (!fs.existsSync(file)) {
    failures.push(`${rel} missing`);
    continue;
  }
  const html = fs.readFileSync(file, "utf8");
  const parts = route.split("/").filter(Boolean);
  const rest = parts.slice(1).join("/");
  const expected = ["en", "zh-hant", "zh-hans"].map((code) => `/${code}${rest ? `/${rest}` : ""}`);
  for (const cls of ["lang", "mm-lang"]) {
    const block = nav(html, cls);
    const got = block ? hrefs(block) : [];
    if (got.join(" ") !== expected.join(" ")) failures.push(`${rel} ${cls}: ${got.join(" ") || "missing"} != ${expected.join(" ")}`);
  }
}

if (failures.length) {
  console.error("unstamped locale nav failed");
  for (const line of failures) console.error(line);
  process.exit(1);
}
console.log(`unstamped locale nav passed for ${pages.length} pages (before stamp-locale-hrefs.mjs)`);
