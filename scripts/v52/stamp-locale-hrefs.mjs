/**
 * Second pass over `.next/server/app` after `next build`.
 * The links are already written by the server render (LocaleChrome). This pass
 * repeats the same markup for the local and CI trees. Vercel runs `next build`
 * and does not run this file; the prerendered HTML is the served source.
 * The browser does not replace the header. It only updates the existing anchors when a query, hash, or client navigation changes the URL.
 */
import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const appDir = path.join(root, ".next/server/app");

function nav(className, pathname) {
  const codes = ["en", "zh-hant", "zh-hans"];
  const short = { en: "EN", "zh-hant": "繁", "zh-hans": "简" };
  const lang = { en: "en", "zh-hant": "zh-Hant", "zh-hans": "zh-Hans" };
  const parts = pathname.split("/").filter(Boolean);
  const locale = codes.includes(parts[0]) ? parts[0] : "en";
  const rest = "/" + parts.slice(1).join("/");
  const links = codes.map((code) => {
    const href = `/${code}${rest === "/" ? "" : rest}`;
    const current = code === locale ? ' aria-current="true"' : "";
    return `<a href="${href}" lang="${lang[code]}" hreflang="${lang[code]}"${current}>${short[code]}</a>`;
  }).join("");
  return `<nav class="${className}" aria-label="Language">${links}</nav>`;
}

function pagePath(file) {
  const rel = path.relative(appDir, file).replace(/\\/g, "/");
  const without = rel.replace(/\.html$/, "");
  if (without.endsWith("/index")) return "/" + without.slice(0, -"/index".length);
  return "/" + without;
}

function hrefs(block) {
  return [...block.matchAll(/href="([^"]*)"/g)].map((m) => {
    try { return decodeURIComponent(m[1]); } catch { return m[1]; }
  }).join(" ");
}

function stamp(html, pathname) {
  let next = html;
  for (const className of ["lang", "mm-lang"]) {
    const pattern = new RegExp(`<nav class="${className}"[\\s\\S]*?<\\/nav>`);
    const existing = next.match(pattern);
    const generated = nav(className, pathname);
    if (!existing || hrefs(existing[0]) === hrefs(generated)) continue;
    next = next.replace(pattern, generated);
  }
  return next;
}

let files = 0;
let changed = 0;
function walk(dir) {
  for (const name of fs.readdirSync(dir)) {
    const full = path.join(dir, name);
    if (fs.statSync(full).isDirectory()) walk(full);
    else if (name.endsWith(".html")) {
      files += 1;
      const pathname = pagePath(full);
      const html = fs.readFileSync(full, "utf8");
      const stamped = stamp(html, pathname);
      if (stamped !== html) {
        fs.writeFileSync(full, stamped);
        changed += 1;
      }
    }
  }
}

if (!fs.existsSync(appDir)) {
  console.error("no build output at .next/server/app");
  process.exit(1);
}
walk(appDir);
console.log(`stamped language links in ${changed} of ${files} html files`);
