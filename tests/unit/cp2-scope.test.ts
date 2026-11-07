import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { v52Catalog, v52Doc } from "@/lib/v52/catalog";
import { notFoundDocument } from "@/lib/v52/not-found-document";

const PROBES = ["/zh-hant/platform/nope", "/zh-hant/knowledge-hub/nope", "/zh-hans/nope", "/en/nope", "/en/services/not-a-service", "/totally-unknown", "/x"];

function visible(html: string) {
  return html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, "").replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, "").replace(/<template\b[^>]*>[\s\S]*?<\/template>/gi, "");
}

describe("scan overflow stays outside the hero", () => {
  const css = readFileSync("public/v52/scoped.css", "utf8");
  const scanRules = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].filter((rule) => rule[1].includes("scan-page") && /white-space:\s*normal/.test(rule[2]));

  it("wraps only the non-hero secondary link and its label", () => {
    expect(scanRules.map((rule) => rule[1].replace(/\s+/g, " ").trim())).toEqual([
      ":is(.v52-page.scan-page) a.btn.btn-secondary,:is(.v52-page.scan-page) a.btn.btn-secondary .new-unwired-label",
    ]);
  });

  it("does not match the hero button or a pending-note", () => {
    for (const locale of ["en", "zh-hant"] as const) {
      const main = v52Doc(locale, "scan").main;
      const hero = main.match(/<button\b[^>]*id="hero-cta"[^>]*>/)?.[0] ?? "";
      expect(hero).toContain('class="btn btn-primary btn-lg"');
      expect(hero.startsWith("<button")).toBe(true);
      expect(hero).not.toContain("btn-secondary");
      expect(main).toContain('class="tbc"');
    }
    const selector = scanRules[0][1];
    expect(selector).not.toContain("#hero-cta");
    expect(selector).not.toContain(".tbc");
    expect(selector).not.toMatch(/(^|,)\s*\.btn[\s,{]/);
  });
});

describe("protected Hans property-tools hero", () => {
  const html = v52Catalog().hans["products/property-tools"].main;
  const hero = html.slice(html.indexOf('class="hero-ctas"'), html.indexOf("</div>", html.indexOf('class="hero-ctas"')));

  it("keeps the hero secondary scan link on the original English address", () => {
    expect(hero).toContain('href="/en/scan"');
    expect(hero).not.toContain("/zh-hans/scan");
  });

  it("keeps the approved non-hero links and the privacy repair", () => {
    expect(html).toContain('btn-ondark btn-lg" href="/zh-hans/scan"');
    expect(html).toContain('href="/zh-hans/products"');
    expect(v52Catalog().hans["data-deletion"].main).toContain('href="/zh-hans/privacy"');
  });
});

describe("visible locale 404 document", () => {
  it("puts the seven probes outside template, script, and style", () => {
    for (const path of PROBES) {
      const html = notFoundDocument(path);
      expect(html).not.toContain("<template");
      const seen = visible(html);
      expect(seen).toContain('class="site-header"');
      expect(seen).toContain("<h1>");
      expect(seen.match(/<nav class="lang"/g)).toHaveLength(1);
      expect(seen.match(/<nav class="mm-lang"/g)).toHaveLength(1);
      expect(seen.match(/<html\b[^>]*\blang="/)).not.toBeNull();
    }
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
