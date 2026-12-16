import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { notFoundChrome, notFoundChromeHtml } from "@/lib/v52/not-found-chrome";
import { NOT_FOUND_FONT_ROBOTO, notFoundDocument } from "@/lib/v52/not-found-document";
import { localeSheetNames, localeSheetsCss, prefixlessSheetNames, prefixlessSheetsCss } from "@/lib/v52/not-found-styles";
import { stripCssComments } from "../../scripts/v52/emit-not-found-styles.mjs";
import { applyLocaleNav, localeSwitchHref } from "@/lib/v52/locale-switch";
import { presentPublicHtml } from "@/lib/v52/public-surface";
import { tokens } from "../helpers/html-tokens";
import { publishedChrome, publishedMain } from "../helpers/published";

const PROBES = ["/zh-hant/platform/nope", "/zh-hant/knowledge-hub/nope", "/zh-hans/nope", "/en/nope", "/en/services/not-a-service", "/totally-unknown", "/x"];

function visible(html: string) {
  return html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, "").replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, "").replace(/<template\b[^>]*>[\s\S]*?<\/template>/gi, "");
}

describe("scan overflow stays outside the hero", () => {
  const css = readFileSync("app/styles/v52-pages.css", "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
  const scanRules = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].filter((rule) => rule[1].includes("scan-page") && /white-space:\s*normal/.test(rule[2]));

  it("wraps only the non-hero secondary link and its label", () => {
    expect(scanRules.map((rule) => rule[1].replace(/\s+/g, " ").trim())).toEqual([
      // R12 pruned the second selector (.new-unwired-label): no page renders that label.
      ":is(.v52-page.scan-page) a.btn.btn-secondary",
    ]);
  });

  it("does not match the active hero CTA or a pending-note", () => {
    for (const locale of ["en", "zh-hant"] as const) {
      const main = publishedMain(locale, "scan");
      const ctas = main.match(/<div class="hero-ctas">[\s\S]*?<\/div>/)?.[0] ?? "";
      expect(ctas).toContain("<a ");
      expect(ctas).toContain('class="btn btn-primary btn-lg"');
      expect(ctas).toContain('href="#geo-scan"');
      expect(ctas).toContain('class="btn btn-secondary"');
      expect(ctas).toContain('href="#results-call"');
      expect(ctas).not.toContain("disabled");
      // deck-v2 R2.4 n=40–42 SCAN-06 removes the pending-note paragraphs.
      expect(main).not.toContain('class="tbc"');
    }
    const selector = scanRules[0][1];
    expect(selector).not.toContain("#hero-cta");
    expect(selector).not.toContain(".tbc");
    expect(selector).not.toMatch(/(^|,)\s*\.btn[\s,{]/);
  });
});

describe("protected Hans property-tools hero", () => {
  const html = publishedMain("zh-hans", "products/ai-ops");
  const hero = html.slice(html.indexOf('class="hero-ctas"'), html.indexOf("</div>", html.indexOf('class="hero-ctas"')));

  // HELD: property-tools hero link requires a decision (Willy decision pending)
  it.skip("keeps the hero secondary scan link on the original English address", () => {
    expect(hero).toContain('href="/en/scan"');
    expect(hero).not.toContain("/zh-hans/scan");
  });

  it("keeps the approved non-hero links and the privacy repair", () => {
    // 30 Nov 2026 selling-page rewrite (Willy): the AI Ops page no longer offers the GEO scan; any scan link stays on /zh-hans.
    expect(html).not.toContain('href="/en/scan"');
    expect(html).toContain('href="/zh-hans/contact#book"');
    expect(publishedMain("zh-hans", "data-deletion")).toContain('href="/zh-hans/privacy"');
  });
});

describe("visible locale 404 document", () => {
  it("puts the seven probes outside template, script, and style", () => {
    for (const path of PROBES) {
      const html = notFoundDocument(path);
      expect(html).not.toContain("<template");
      expect(html).not.toContain("nf-starts");
      const seen = visible(html);
      const main = seen.match(/<main\b[\s\S]*?<\/main>/)?.[0] ?? "";
      expect(main).not.toContain("btn-primary");
      expect(main).not.toContain("btn-secondary");
      expect(seen).toContain('class="site-header"');
      expect(seen).toContain("<h1>");
      expect(seen).toContain('class="lead"');
      expect(seen.match(/<nav class="lang"/g)).toHaveLength(1);
      expect(seen.match(/<nav class="mm-lang"/g)).toHaveLength(1);
      expect(seen.match(/<nav class="nf-lang"/g)).toHaveLength(1);
      expect(seen.match(/<html\b[^>]*\blang="/)).not.toBeNull();
      const fallback = seen.match(/<nav class="nf-lang"[\s\S]*?<\/nav>/)?.[0] ?? "";
      const prefixed = path.startsWith("/en") || path.startsWith("/zh-hant") || path.startsWith("/zh-hans");
      for (const code of ["en", "zh-hant", "zh-hans"] as const) {
        const href = prefixed ? localeSwitchHref(path, code) : `/${code}`;
        expect(fallback).toContain(`href="${href}"`);
      }
    }
  });

  it("keeps the original locale body classes and does not restyle the shared header", () => {
    const html = notFoundDocument("/en/nope");
    expect(html).toContain('class="legacy-main"');
    expect(html).toContain('class="chips"');
    expect(html).toContain('class="chip"');
    expect(html).toContain('<a class="btn" href="/en">');
    expect(html).toContain('<em class="accent">find that page</em>');
    expect(html).toContain('class="nf__record"');
    for (const sheet of ["v52-chrome.css", "v52-pages.css"]) expect(readFileSync(`app/styles/${sheet}`, "utf8")).not.toContain("nf-lang");
    const prefixless = notFoundDocument("/x");
    expect(prefixless).toContain('class="btn-row"');
    expect(prefixless).toContain("English home");
    expect(prefixless).toContain("繁體中文首頁");
    expect(prefixless).toContain('lang="zh-Hant-HK">找不到此頁面');
  });

  it("defines --font-roboto so the shared token stack stays valid", () => {
    const token = readFileSync("app/styles/tokens.css", "utf8");
    expect(token).toMatch(/--font-sans:\s*var\(--font-roboto\),/);
    expect(token).not.toMatch(/var\(--font-roboto\s*,/);
    for (const path of ["/en/nope", "/zh-hant/platform/nope", "/zh-hans/nope", "/x"]) {
      const html = notFoundDocument(path);
      expect(html).toContain(`--font-roboto:${NOT_FOUND_FONT_ROBOTO}`);
      expect(html).not.toMatch(/--font-roboto:\s*var\(/);
    }
  });

  it("keeps its frozen copy of the chrome in step with the site chrome, without importing the catalog loader", () => {
    // The 404 document is a standalone string (no React, no ChromeBehavior), so it keeps the catalog's
    // chrome copy with its inline menu handlers. After the public pass and the locale nav it must equal
    // the site chrome (components/v52/LocaleChrome.tsx), apart from those handlers.
    const noHandlers = (html: string) => html.replace(/\sonclick="[^"]*"/g, "");
    for (const locale of ["en", "zh-hant", "zh-hans"] as const) {
      const nf = notFoundChrome(locale);
      expect(notFoundChromeHtml[locale]).toBe(nf.header + nf.footer);
      const site = publishedChrome(locale);
      expect(tokens(`<div class="v52-chrome">${noHandlers(applyLocaleNav(presentPublicHtml(nf.header, locale), `/${locale}`))}</div>`)).toEqual(tokens(site.header));
      expect(tokens(`<div class="v52-chrome">${presentPublicHtml(nf.footer, locale)}</div>`)).toEqual(tokens(site.footer));
    }
    expect(readFileSync("lib/v52/not-found-document.ts", "utf8")).not.toContain("v52/catalog");
    const closure = spawnSync(process.execPath, ["scripts/v52/prove-404-closure.mjs"], {
      encoding: "utf8",
      env: { ...process.env, CLOSURE_SOURCE_ONLY: "1" },
    });
    expect(closure.status, closure.stdout + closure.stderr).toBe(0);
  });

  it("inlines the original stylesheets, without their comments, and does not read them at runtime", () => {
    const source = readFileSync("lib/v52/not-found-document.ts", "utf8");
    expect(source).not.toMatch(/readFileSync|node:fs|from "node:path"/);
    const read = (names: readonly string[]) => stripCssComments(names.map((name) => readFileSync(join("app/styles", name), "utf8")).join("\n"));
    expect(localeSheetsCss).toBe(read(localeSheetNames));
    expect(prefixlessSheetsCss).toBe(read(prefixlessSheetNames));
    expect(notFoundDocument("/en/nope")).toContain("--fs-micro: 0.8125rem");
    expect(notFoundDocument("/x")).toContain("--fs-micro: 0.8125rem");
    expect(notFoundDocument("/x")).not.toContain(".site-header {");
  });

  it("loses the required nodes when they are moved into a template", () => {
    const html = notFoundDocument("/en/nope").replace(/<body>([\s\S]*)<\/body>/, "<body><template>$1</template></body>");
    const seen = visible(html);
    expect(seen).not.toContain('class="site-header"');
    expect(seen).not.toContain("<h1>");
    expect(seen).not.toContain('<nav class="lang"');
    expect(seen).not.toContain('<nav class="mm-lang"');
  });
});
