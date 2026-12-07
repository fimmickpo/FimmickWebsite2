/**
 * The case records under /case-studies/{slug} (content/cases.ts), as listed on the /cases hub. Until 7 Dec 2026
 * no page listed them all: each was reached only through the three related records on an industry, service or
 * product page, so some had one link from the whole site and two had none. A record that a /cases page retells
 * (lib/v52/pages/cases-hub.ts sameCaseTitle) is left out, because the hub's card for that page already links it.
 */
import { cases } from "@/content/cases";
import type { CaseStudy } from "@/content/types";
import { v52MetaDoc } from "@/lib/v52/catalog";
import { migratedCaseSlugs } from "@/lib/v52/pages/cases";
import { sameCaseTitle } from "@/lib/v52/pages/cases-hub";

const kindOrder: Record<CaseStudy["kind"], number> = { "client-work": 0, "internal-application": 1, "recorded-demonstration": 2, "illustrative-sample": 3 };

export function caseLibrary(): CaseStudy[] {
  const pageTitles = migratedCaseSlugs().map((slug) => v52MetaDoc("en", `cases/${slug}`).title);
  return cases
    .filter((c) => !pageTitles.some((title) => sameCaseTitle(title, c.title.en)))
    .map((c, i) => ({ c, i }))
    .sort((a, b) => kindOrder[a.c.kind] - kindOrder[b.c.kind] || a.c.sector.en.localeCompare(b.c.sector.en) || a.i - b.i)
    .map(({ c }) => c);
}
