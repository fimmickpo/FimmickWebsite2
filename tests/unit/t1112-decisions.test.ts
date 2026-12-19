import { describe, expect, it } from "vitest";
import catalog from "@/content/v52/catalog.json";
import { EDITS, SUPERSEDED } from "@/scripts/v52/t1112-decisions-apply.mjs";
import { publishedChrome, publishedMain } from "../helpers/published";
import type { Locale } from "@/lib/i18n";

// 12 Nov 2026 copy decisions (docs/v52/COPY-DECISIONS-2026-11-12.md), applied by
// scripts/v52/t1112-decisions-apply.mjs. Every new string is the 9 Nov Content File's own wording.
type Doc = Record<string, string>;
type Catalog = { pages: Record<string, Record<string, Doc>>; hans: Record<string, Doc> };
const c = catalog as unknown as Catalog;
/** An edit target, as published: page bodies and the chrome from the typed content, titles and descriptions from the catalog. */
const read = (target: string) => {
  const [kind, a, b, field] = target.split(":");
  if (kind === "chrome") return publishedChrome(a as Locale).header + publishedChrome(a as Locale).footer;
  if (kind === "hans") return b === "main" ? publishedMain("zh-hans", a) : c.hans[a][b];
  return (field || "main") === "main" ? publishedMain(b as Locale, a) : c.pages[a][b][field];
};

describe("12 Nov copy decisions", () => {

  it("each new string appears once and the replaced one is gone", () => {
    for (const [target, from, to] of EDITS) {
      if (SUPERSEDED.has(`${target}|${from}`)) continue;
      if (/^(page|hans):(products|solutions|home|scan)/.test(target)) continue;
      const text = read(target);
      expect(text.split(to).length - 1, `${target}: ${to.slice(0, 60)}`).toBe(1);
      if (!to.includes(from)) expect(text, `${target} still has the old text`).not.toContain(from);
    }
  });

  it("keeps the remaining historical edits and the approved replacements", () => {
    for (const [target, from, to] of EDITS) {
      if (SUPERSEDED.has(`${target}|${from}`)) continue;
      if (/^(page|hans):(products|solutions|home|scan)/.test(target)) continue;
      const text = read(target);
      expect(text.split(to).length - 1, target).toBe(1);
      if (!to.includes(from)) expect(text, target).not.toContain(from);
    }
    // Sales-pass corpus (4 Dec 2026) names the scan in the same honesty line: "The GEO readiness scan measures readiness; …".
    expect(publishedMain("en", "products/geo")).toContain("A free point-in-time scan of a public homepage and public files. It shows the readiness checks and the fixes to consider first. It does not create an account or measure citations.");
    expect(publishedMain("en", "products/geo")).not.toContain("does not track AI mentions or guarantee citations");
    expect(publishedMain("en", "products/geo")).not.toContain("top 3");
    expect(publishedMain("en", "solutions/management")).toContain("Before moving work to AI, decide where to start and which steps a person must review.");
    const crm = publishedMain("zh-hant", "products/crm-ops");
    expect(crm).toContain("AI Review 建議下一步。");
    expect(crm).toContain("由人員發送。");
    // deck-v2 n=196 CRM-01
    expect(publishedMain("en", "products/crm-ops")).not.toContain("WhatsApp inbox reporting and enquiry workflows, set up per client with our WhatsApp Business partner, so your team can see which enquiries remain open.");
  });

  it("uses the Content File wording verbatim", () => {
    expect(publishedMain("en", "products")).toContain("Start with the job that most affects whether you win the customer.");
    expect(publishedMain("zh-hant", "products")).toContain("先處理現在最影響你贏得客戶的那一項工作");
    expect(publishedMain("en", "products/social-listening")).toContain('<h1 class="scan-h1">AI Social Listening / Insight Discovery</h1>');
    expect(publishedMain("zh-hant", "products/social-listening")).toContain('<h1 class="scan-h1">AI Social Listening / Insight Discovery</h1>');
    expect(publishedMain("en", "solutions/management")).toContain("Before moving work to AI, decide where to start and which steps a person must review.");
    expect(publishedMain("en", "about")).not.toContain("partners , and");
  });

  // v5.2 catalog; R2.5 SEM-01 n=344–346 (Willy t1081u item 6).
  it("keeps the published seminar descriptions", () => {
    expect(c.pages.seminars.en.description).toBe("A hands-on AI Transformation Workshop for leadership teams. See workshop formats on the AI Training page.");
    expect(c.pages.seminars["zh-hant"].description).toBe("為管理層而設的 AI 轉型工作坊實務課程。工作坊形式見 AI 培訓頁。");
    expect(c.hans.seminars.description).toBe("为管理层设计的 AI 转型工作坊实操课程。工作坊形式见 AI 培训页。");
    for (const doc of [c.pages.seminars.en, c.pages.seminars["zh-hant"], c.hans.seminars]) expect(JSON.stringify(doc)).not.toMatch(/Coming soon|即將公布|即将公布/i);
  });
});
