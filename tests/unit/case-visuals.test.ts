import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { CASE_PHOTOS, type CasePhoto } from "@/content/case-photos";
import { PRODUCT_VIDEOS } from "@/content/product-videos";
import { CaseVisual, pickCaseVisual } from "@/components/v52/media/CaseVisual";
import { CASE_PRODUCTS } from "@/lib/v52/case-products";
import { v52MetaDoc } from "@/lib/v52/catalog";
import { caseDetail } from "@/lib/v52/pages/cases";
import { toHans } from "@/lib/hans";
import { CaseDetail } from "@/components/v52/pages/CaseDetail";

const photo: CasePhoto = {
  case: "education",
  src: "/media/case-photos/test.jpg",
  width: 1200,
  height: 800,
  alt: { en: "A classroom", "zh-hant": "課室" },
  nonIdentifying: true,
  clientPermission: true,
  suppliedBy: "owner",
  suppliedOn: "2026-12-09",
};

describe("case visuals", () => {
  it("case photos are owner-supplied, non-identifying, and never generated", () => {
    const generated = readFileSync(join(process.cwd(), "content/photography.generated.json"), "utf8");
    for (const p of CASE_PHOTOS) {
      expect(p.nonIdentifying).toBe(true);
      expect(p.clientPermission).toBe(true);
      expect(existsSync(join(process.cwd(), "public", p.src))).toBe(true);
      expect(p.src.startsWith("/media/photography/")).toBe(false);
      expect(generated.includes(JSON.stringify(p.src))).toBe(false);
    }
  });

  it("case products are the ones each case names", () => {
    for (const [slug, keys] of Object.entries(CASE_PRODUCTS)) {
      const content = caseDetail(`cases/${slug}`, "en");
      if (!content || content.layout === "tess") throw new Error(`no en source content for ${slug}`);
      const section = content.sections.find((s) => s.heading === "Products / capabilities used");
      expect(section, slug).toBeTruthy();
      const text = JSON.stringify(section);
      for (const key of keys ?? []) {
        const name = (PRODUCT_VIDEOS as Record<string, { product: string }>)[key]?.product ?? v52MetaDoc("en", `products/${key}`).title.split(" | ")[0];
        expect(text, `${slug}: ${name}`).toContain(name);
      }
    }
  });

  it("CaseVisual shows the GEO screen for b2b-exporter and nothing for education", () => {
    const html = renderToStaticMarkup(CaseVisual({ slug: "b2b-exporter", locale: "en" }));
    expect(html).toContain("vl-feature");
    expect(html).not.toContain("fetchPriority");
    expect(html).toContain('loading="lazy"');
    expect(html).toMatch(/width="\d+"/);
    expect(html).toMatch(/height="\d+"/);
    expect(CaseVisual({ slug: "education", locale: "en" })).toBeNull();
    expect(CaseVisual({ slug: "property", locale: "zh-hans" })).toBeNull();
  });

  it("a supplied photo wins: lazy (below the fold), sized, zh-hans alt converted", () => {
    expect(pickCaseVisual("education", [])).toBeNull();
    const picked = pickCaseVisual("education", [photo]);
    expect(picked?.kind).toBe("photo");
    const html = renderToStaticMarkup(CaseVisual({ slug: "education", locale: "zh-hans", photos: [photo] }));
    expect(html).toContain('loading="lazy"');
    expect(html).not.toContain("fetchPriority");
    expect(html).toContain('width="1200"');
    expect(html).toContain('height="800"');
    expect(html).toContain(`alt="${toHans("課室")}"`);
    const en = renderToStaticMarkup(CaseVisual({ slug: "education", locale: "en", photos: [photo] }));
    expect(en).toContain('alt="A classroom"');
    // A photo for another case is ignored.
    expect(pickCaseVisual("property", [photo])).toBeNull();
  });

  it("the visual closes the last section, not the title area, in every layout", () => {
    for (const locale of ["en", "zh-hant", "zh-hans"] as const) {
      const content = caseDetail("cases/b2b-exporter", locale);
      if (!content) throw new Error(locale);
      const html = renderToStaticMarkup(CaseDetail({ content, locale, slug: "b2b-exporter" }));
      const visual = html.indexOf("vl-feature");
      expect(visual, locale).toBeGreaterThan(html.indexOf("</h1>"));
      expect(visual, locale).toBeGreaterThan(html.lastIndexOf("</h2>"));
      expect(visual, locale).toBeLessThan(html.indexOf("btn-primary"));
      expect(html.indexOf("vl-feature", visual + 1), locale).toBe(-1);
    }
  });
});
