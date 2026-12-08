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
import { PRODUCT_SCREENS, firstScreen } from "@/lib/v52/demos/screens";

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

  it("no case page shows a visual today: the only screens a case reaches show a figure", () => {
    for (const slug of ["b2b-exporter", "education", "property"] as const) {
      expect(pickCaseVisual(slug), slug).toBeNull();
      expect(CaseVisual({ slug, locale: "en" }), slug).toBeNull();
    }
  });

  it("no case can reach a screen flagged showsFigure", () => {
    const flagged = new Set(Object.values(PRODUCT_SCREENS).flatMap((groups) => groups.flatMap((g) => g.screens)).filter((s) => s.showsFigure).map((s) => s.id));
    // Both approved GEO stills show a score; that is why b2b-exporter has no visual.
    expect(flagged.has("WA-GEO-01") && flagged.has("WA-GEO-02")).toBe(true);
    for (const slug of Object.keys(CASE_PRODUCTS) as Array<keyof typeof CASE_PRODUCTS>) {
      const pick = pickCaseVisual(slug);
      if (pick?.kind === "screen") expect(flagged.has(pick.screen.id), slug).toBe(false);
    }
    // Product and solution pages still use the flagged stills.
    expect(firstScreen("geo")?.showsFigure).toBe(true);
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
});
