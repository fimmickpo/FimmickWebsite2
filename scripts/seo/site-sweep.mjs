#!/usr/bin/env node
/**
 * Whole-site HTML sweep against a running build (default http://localhost:3100). Fetches every URL in
 * /sitemap.xml and checks, per page:
 *  - status 200 and one <h1>;
 *  - a non-empty <title> and meta description, neither shared with another sitemap page in the same
 *    locale, and on /en pages neither mostly Chinese (phase 7: Chinese articles also served at /en, as
 *    hreflang "en" and x-default, repeated their zh-hant page's title and description). The same words
 *    across locales are allowed: zh-Hant and zh-Hans often agree, and product names are not translated;
 *  - <link rel="canonical"> is the page's own URL on https://www.fimmick.com;
 *  - hreflang alternates: en, zh-Hant, zh-Hans and x-default present, each pointing at a sitemap URL,
 *    and reciprocal (the target lists this page back);
 *  - every JSON-LD block parses and has @context and @type, and every node typed Event or Article,
 *    nested ones included, has what Google requires of it (phase 8: an untyped @id reference is fine);
 *  - every <img> has an alt attribute (empty is allowed: decorative);
 *  - every internal link resolves: the path answers 200 (redirects followed, a 308 to a 200 is noted
 *    separately) and a #fragment names an id on the target page.
 * The same link check covers /llms.txt, /llms-full.txt and the three Knowledge Hub feeds.
 * Also counts inbound internal links per sitemap URL (from other pages' <main>, nav and footer left
 * out) and writes the weakest pages to --out, for internal-linking work.
 *
 *   npx next start -p 3100 &
 *   node scripts/seo/site-sweep.mjs [--base http://localhost:3100] [--out site-sweep.json]
 *
 * Prints problems grouped by kind and exits 1 if there are any.
 */
import { writeFileSync } from "node:fs";

const arg = (name, fallback) => (process.argv.includes(name) ? process.argv[process.argv.indexOf(name) + 1] : fallback);
const base = arg("--base", "http://localhost:3100");
const out = arg("--out", "");
const origin = "https://www.fimmick.com";

const sitemap = await (await fetch(`${base}/sitemap.xml`)).text();
const urls = [...new Set([...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1].replace(/&amp;/g, "&")))];
const norm = (p) => { try { return decodeURIComponent(p); } catch { return p; } };
const raw = new Map(urls.map((u) => [norm(u.replace(origin, "")), u.replace(origin, "")]));
const paths = [...raw.keys()];
const pathSet = new Set(paths);

const problems = [];
// What Google's rich-result checks ask of these types: required (Event: name, startDate, location),
// or recommended and present on every page of ours (Event image; Article headline, image,
// datePublished). Checked on every node, so a typed stub inside another node is caught.
const REQUIRED = { Event: ["name", "startDate", "location", "image"], Article: ["headline", "image", "datePublished"] };
const walkNodes = (value, fn) => {
  if (Array.isArray(value)) return value.forEach((v) => walkNodes(v, fn));
  if (!value || typeof value !== "object") return;
  fn(value);
  for (const v of Object.values(value)) walkNodes(v, fn);
};
const meta = new Map(); // sitemap path -> { title, description }
const report = (kind, page, detail) => problems.push({ kind, page, detail });
const decode = (s) => s.replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#x27;|&#39;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">");
const attr = (tag, name) => {
  const m = tag.match(new RegExp(`\\s${name}=("([^"]*)"|'([^']*)')`, "i"));
  return m ? decode(m[2] ?? m[3]) : null;
};

const pages = new Map(); // path -> { ids, hreflang, links }
async function pool(items, n, fn) {
  let i = 0;
  await Promise.all(Array.from({ length: n }, async () => { while (i < items.length) await fn(items[i++]); }));
}

await pool(paths, 8, async (path) => {
  const res = await fetch(base + raw.get(path), { redirect: "manual" });
  if (res.status !== 200) return report("status", path, String(res.status));
  const html = await res.text();
  const ids = new Set([...html.matchAll(/\sid="([^"]+)"/g)].map((m) => decode(m[1])));
  const h1 = (html.match(/<h1[\s>]/g) || []).length;
  if (h1 !== 1) report("h1", path, `${h1} <h1>`);
  const title = decode(html.match(/<title[^>]*>([^<]*)<\/title>/)?.[1] ?? "").trim();
  const description = decode(attr(html.match(/<meta[^>]*name="description"[^>]*>/)?.[0] ?? "", "content") ?? "").trim();
  if (!title) report("title", path, "no <title>");
  if (!description) report("description", path, "no meta description");
  meta.set(path, { title, description });

  const canonical = [...html.matchAll(/<link[^>]*rel="canonical"[^>]*>/g)].map((m) => attr(m[0], "href"));
  const want = origin + raw.get(path);
  if (canonical.length !== 1) report("canonical", path, `${canonical.length} canonical links`);
  else if (norm(canonical[0]) !== norm(want)) report("canonical", path, canonical[0]);

  const hreflang = {};
  for (const m of html.matchAll(/<link[^>]*hreflang=[^>]*>/gi)) hreflang[attr(m[0], "hreflang")] = attr(m[0], "href");
  // An alternate is required only where the same path exists in that locale (archive articles are
  // often published in one or two languages only); x-default goes with the English page.
  const rest = path.split("/").slice(2).join("/");
  for (const [lang, dir] of [["en", "en"], ["zh-Hant", "zh-hant"], ["zh-Hans", "zh-hans"], ["x-default", "en"]]) {
    if (!pathSet.has(`/${dir}${rest ? `/${rest}` : ""}`)) continue;
    if (!Object.keys(hreflang).some((k) => k.toLowerCase() === lang.toLowerCase())) report("hreflang-missing", path, lang);
  }
  for (const href of Object.values(hreflang)) {
    const p = norm(href.replace(origin, ""));
    if (!pathSet.has(p)) report("hreflang-target", path, href);
  }

  for (const m of html.matchAll(/<script type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)) {
    try {
      const data = JSON.parse(m[1]);
      const items = Array.isArray(data) ? data : data["@graph"] ? data["@graph"] : [data];
      if (!data["@context"] && !Array.isArray(data)) report("jsonld", path, "no @context");
      for (const item of items) if (!item["@type"]) report("jsonld", path, `item without @type: ${JSON.stringify(item).slice(0, 80)}`);
      walkNodes(data, (node) => {
        const type = [].concat(node["@type"] ?? []);
        for (const [t, fields] of Object.entries(REQUIRED)) {
          if (!type.includes(t)) continue;
          const missing = fields.filter((f) => !node[f]);
          if (missing.length) report("jsonld-required", path, `${t} without ${missing.join(", ")}`);
        }
      });
    } catch (e) {
      report("jsonld", path, `does not parse: ${e.message.slice(0, 80)}`);
    }
  }

  for (const m of html.matchAll(/<img\b[^>]*>/g)) if (attr(m[0], "alt") === null) report("img-alt", path, (attr(m[0], "src") || "").slice(0, 80));

  // Links in <main> only for the inbound count; all links for resolution.
  const main = html.match(/<main[\s\S]*<\/main>/)?.[0] ?? "";
  const links = [...html.matchAll(/<a\b[^>]*>/g)].map((m) => attr(m[0], "href")).filter((h) => h && (h.startsWith("/") || h.startsWith("#") || h.startsWith(origin)));
  const mainLinks = [...main.matchAll(/<a\b[^>]*>/g)].map((m) => attr(m[0], "href")).filter((h) => h && h.startsWith("/"));
  pages.set(path, { ids, hreflang, links, mainLinks });
});

// Every sitemap page is its own canonical, so a title or description shared by two of them in one
// locale is two pages competing for the same result.
const CJK = /[㐀-鿿豈-﫿]/g;
for (const [path, m] of meta) {
  if (!path.startsWith("/en/") && path !== "/en") continue;
  for (const field of ["title", "description"]) {
    const compact = m[field].replace(/\s/g, "");
    if ((compact.match(CJK) || []).length > compact.length * 0.3) report(`en-${field}-chinese`, path, m[field].slice(0, 60));
  }
}
for (const field of ["title", "description"]) {
  const groups = Object.groupBy([...meta].filter(([, m]) => m[field]), ([p, m]) => `${p.split("/")[1]} ${m[field]}`);
  for (const [text, list] of Object.entries(groups)) {
    if (list.length > 1) report(`duplicate-${field}`, list[0][0], `shared with ${list.slice(1).map(([p]) => p).join(", ")}: ${text.slice(text.indexOf(" ") + 1, text.indexOf(" ") + 61)}`);
  }
}

// hreflang reciprocity
for (const [path, page] of pages) {
  for (const href of Object.values(page.hreflang)) {
    const p = norm(href.replace(origin, ""));
    const other = pages.get(p);
    if (!other || p === path) continue;
    const back = Object.values(other.hreflang).map((h) => norm(h.replace(origin, "")));
    if (!back.includes(path)) report("hreflang-reciprocal", path, `${p} does not list it back`);
  }
}

// Link resolution
const targets = new Map(); // target path -> Set of source pages
for (const [path, page] of pages) {
  for (const raw of page.links) {
    const href = raw.startsWith(origin) ? raw.slice(origin.length) || "/" : raw.startsWith("#") ? path + raw : raw;
    if (!targets.has(href)) targets.set(href, new Set());
    targets.get(href).add(path);
  }
}
// The files written for machines (phase 5): llms.txt and llms-full.txt for AI assistants, the Knowledge
// Hub feeds for readers. Their links go through the same resolution as page links. llms.txt links to the
// host that served it, the feeds to the canonical origin.
for (const file of ["/llms.txt", "/llms-full.txt", "/en/knowledge-hub/feed.xml", "/zh-hant/knowledge-hub/feed.xml", "/zh-hans/knowledge-hub/feed.xml"]) {
  const res = await fetch(base + file);
  if (!res.ok) {
    report("machine-file", file, `status ${res.status}`);
    continue;
  }
  const text = decode(await res.text());
  const found = [...text.matchAll(/(?:https?:\/\/[^\s)<>"\]]+)/g)].map((m) => m[0].replace(/[.,;:]+$/, ""));
  let own = 0;
  for (const url of found) {
    const prefix = url.startsWith(origin) ? origin : url.startsWith(base) ? base : "";
    if (!prefix) continue;
    own += 1;
    const href = url.slice(prefix.length) || "/";
    if (!targets.has(href)) targets.set(href, new Set());
    targets.get(href).add(file);
  }
  if (!own) report("machine-file", file, "no links to this site");
}

const status = new Map();
const fetched = new Map(); // path -> ids (for pages outside the sitemap)
await pool([...new Set([...targets.keys()].map((h) => h.split("#")[0].split("?")[0]))], 8, async (p) => {
  if (pathSet.has(norm(p))) return status.set(p, 200);
  const res = await fetch(base + p, { redirect: "manual" });
  let code = res.status;
  if (code >= 300 && code < 400) {
    const final = await fetch(base + p);
    code = final.ok ? `${res.status}→200` : `${res.status}→${final.status}`;
  } else if (code === 200) {
    fetched.set(p, new Set([...(await res.text()).matchAll(/\sid="([^"]+)"/g)].map((m) => decode(m[1]))));
  }
  status.set(p, code);
});
for (const [href, sources] of targets) {
  const p = href.split("#")[0].split("?")[0];
  const code = status.get(p);
  const first = [...sources].slice(0, 3).join(", ") + (sources.size > 3 ? ` +${sources.size - 3}` : "");
  if (code !== 200) {
    report(String(code).startsWith("30") && String(code).endsWith("200") ? "link-redirect" : "link-broken", href, `${code} from ${first}`);
    continue;
  }
  const frag = href.includes("#") ? decodeURIComponent(href.split("#")[1]) : "";
  if (frag && frag !== "top") {
    const ids = pages.get(norm(p))?.ids ?? fetched.get(p);
    if (ids && !ids.has(frag)) report("link-anchor", href, `no id "${frag}" (from ${first})`);
  }
}

// Inbound links (from other pages' <main>)
const inbound = new Map(paths.map((p) => [p, new Set()]));
for (const [path, page] of pages) {
  for (const h of page.mainLinks) {
    const p = norm(h.split("#")[0].split("?")[0]);
    if (p !== path && inbound.has(p)) inbound.get(p).add(path);
  }
}
const weak = [...inbound].map(([p, s]) => ({ path: p, inbound: s.size })).sort((a, b) => a.inbound - b.inbound);

const byKind = Object.groupBy(problems, (p) => p.kind);
for (const [kind, list] of Object.entries(byKind)) {
  console.log(`\n${kind}: ${list.length}`);
  for (const p of list.slice(0, 15)) console.log(`  ${p.page}  ${p.detail}`);
}
console.log(`\n${paths.length} pages; ${problems.length} problem(s); ${weak.filter((w) => w.inbound === 0).length} page(s) with no inbound link from another page's <main>`);
if (out) writeFileSync(out, JSON.stringify({ problems, weak }, null, 2));
process.exit(problems.filter((p) => p.kind !== "link-redirect").length ? 1 : 0);
