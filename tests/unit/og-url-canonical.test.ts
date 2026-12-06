import { describe, expect, it } from "vitest";
import { generateMetadata, generateStaticParams } from "@/app/[locale]/knowledge-hub/[slug]/page";

// 6 Dec 2026: archive duplicates (and the English event copies) named their original as canonical, but
// og:url still named the copy, so a share of the copy and of the original counted as two pages.
describe("Knowledge Hub article pages", () => {
  it("name the same URL as canonical and og:url", async () => {
    let pointed = 0;
    for (const { locale, slug } of generateStaticParams()) {
      const m = await generateMetadata({ params: Promise.resolve({ locale, slug }) });
      const canonical = m.alternates?.canonical;
      const og = (m.openGraph as { url?: string } | undefined)?.url;
      if (!canonical || !og) continue;
      if (canonical !== `https://www.fimmick.com/${locale}/knowledge-hub/${slug}`) pointed += 1;
      // zh-hans fallback pages keep their source URL as canonical (CP1b-pinned); og:url follows it already.
      expect(og, `${locale} ${slug}`).toBe(canonical);
    }
    expect(pointed).toBeGreaterThanOrEqual(13);
  }, 60_000);
});
