import { describe, expect, it } from "vitest";
import { cases } from "@/content/cases";
import { relatedCases } from "@/content/relations";

// Phase 4 audit (8 Dec 2026): case pages took "the first three cases that share anything", so the
// cases listed early filled every rail and the later ones (automotive, public sector) were linked from
// no other case page.
describe("relatedCases", () => {
  it("returns up to three other cases, each sharing an industry, service or product", () => {
    for (const c of cases) {
      const more = relatedCases(c);
      expect(more.length).toBeLessThanOrEqual(3);
      for (const o of more) {
        expect(o.slug).not.toBe(c.slug);
        const shares = o.industries.some((i) => c.industries.includes(i)) || o.services.some((s) => c.services.includes(s)) || o.products.some((p) => c.products.includes(p));
        expect(shares, `${c.slug} → ${o.slug}`).toBe(true);
      }
    }
  });

  it("puts a case from the same industry ahead of one that only shares a service", () => {
    const c = cases.find((x) => x.slug === "property-management-resident-support")!;
    expect(relatedCases(c)[0].slug).toBe("real-estate-sales-follow-up");
  });

  it("links every case that shares anything with another case from at least one case page", () => {
    const linked = new Set(cases.flatMap((c) => relatedCases(c).map((o) => o.slug)));
    const connectable = cases.filter((c) => cases.some((o) => o !== c && relatedCases(o, cases.length).includes(c)));
    for (const c of connectable) expect(linked.has(c.slug), c.slug).toBe(true);
  });
});
