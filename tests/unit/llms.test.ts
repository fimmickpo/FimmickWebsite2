import { describe, expect, it } from "vitest";
import { GET } from "@/app/llms.txt/route";
import { publishedMain } from "../helpers/published";

const TITLE_CASE = "AI Solutions for the AI Age";
const SENTENCE_CASE = "AI solutions for the AI age";

async function llmsBody() {
  const response = await GET(
    new Request("https://www.fimmick.com/llms.txt", {
      headers: { host: "www.fimmick.com", "x-forwarded-proto": "https" },
    }),
  );
  expect(response.headers.get("content-type")).toContain("text/plain");
  return response.text();
}

describe("/llms.txt tagline", () => {
  it("keeps every English tagline in Title Case", async () => {
    const body = await llmsBody();
    const hits = [...body.matchAll(/AI solutions for the AI age/gi)].map((match) => match[0]);

    expect(hits.length).toBeGreaterThan(0);
    expect(hits.every((hit) => hit === TITLE_CASE)).toBe(true);
    expect(body).not.toContain(SENTENCE_CASE);
    expect(body).toContain(
      "now builds AI Solutions for the AI Age.",
    );
  });
});

describe("/llms.txt uses published copy", () => {
  /** Visible text of every English and Traditional page in the catalog, entities decoded. */
  async function siteText() {
    const { v52Catalog } = await import("@/lib/v52/catalog");
    const cat = v52Catalog();
    const html = Object.entries(cat.pages).flatMap(([id, page]) => (["en", "zh-hant"] as const).map((locale) => `${page[locale].title} ${page[locale].description} ${publishedMain(locale, id)}`)).join(" ");
    return html.replace(/<[^>]+>/g, " ").replace(/&amp;/g, "&").replace(/&#39;|&#x27;|&rsquo;/g, "'").replace(/ /g, " ").replace(/\s+/g, " ");
  }

  it("takes every product, solution, service, case, seminar and contact description from the site, in both languages", async () => {
    const body = await llmsBody();
    const site = await siteText();
    const checked = body
      .split("\n")
      // The AI Transformation workstream pages are not catalog pages; their lines are checked below.
      .filter((line) => !/\/ai-transformation\/[^)]/.test(line))
      .map((line) => line.match(/^- \[[^\]]+\]\([^)]*\/(products|cases|solutions|services|ai-transformation|seminars|contact|zh-hant\))[^)]*\)[:：](.+)$/))
      .filter((match): match is RegExpMatchArray => Boolean(match))
      .map((match) => match[2].trim())
      .filter((text) => !text.startsWith("An overview of FIMMICK"));
    expect(checked.length).toBeGreaterThanOrEqual(64);
    // Meta descriptions can join whole sentences from separate paragraphs (content/v52/meta-descriptions.json),
    // so each sentence must appear on the site.
    const sentences = (text: string) => text.match(/[^.!?。！？]+[.!?。！？]+["”’)]*|[^.!?。！？]+$/g)?.map((part) => part.trim()).filter(Boolean) ?? [text];
    const missing = checked
      .map((text) => text.replace(/^為 AI 時代而設的 AI 方案。/, ""))
      .filter((text) => !site.includes(text) && !sentences(text).every((sentence) => site.includes(sentence)));
    expect(missing).toEqual([]);
  });

  it("has no Cantonese and no retired claims", async () => {
    const body = await llmsBody();
    for (const word of ["嘅", "唔", "我哋", "搵", "咗", "俾", "傾", "喺", "同埋"]) expect(body, word).not.toContain(word);
    for (const claim of ["organising every enquiry", "replies by email", "how named AI assistants answer", "Threads、Instagram"]) expect(body, claim).not.toContain(claim);
  });
});

describe("/llms.txt lists the legacy sitemap pages from their own metadata", () => {
  it("names each industry, business function and workstream page as its metadata does", async () => {
    const { t } = await import("@/lib/i18n");
    const { industries } = await import("@/content/industries");
    const { businessFunctions, functionsHubCopy } = await import("@/content/functions");
    const { workstreams } = await import("@/content/transformation");
    const body = await llmsBody();
    const origin = "https://www.fimmick.com/en";
    for (const i of industries.filter((x) => !["property-real-estate", "healthcare-wellness"].includes(x.id))) {
      expect(body).toContain(`- [${t(i.seoTitle ?? i.name, "en")}](${origin}/industries/${i.id}): ${t(i.seoDescription ?? i.problem, "en")}`);
    }
    for (const id of ["property-real-estate", "healthcare-wellness"]) expect(body).toContain(`(${origin}/industries/${id})`);
    for (const f of businessFunctions) expect(body).toContain(`- [${t(f.name, "en")}](${origin}/functions/${f.id}): ${t(f.summary, "en")}`);
    expect(body).toContain(`(${origin}/functions): ${t(functionsHubCopy.lead, "en")}`);
    for (const w of workstreams) expect(body).toContain(`- [${t(w.name, "en")}](${origin}/ai-transformation/${w.id}): ${t(w.leadershipQuestion, "en")}`);
  });

  it("lists the GEO readiness scan and partners pages", async () => {
    const body = await llmsBody();
    expect(body).toContain("(https://www.fimmick.com/en/scan): ");
    expect(body).toContain("(https://www.fimmick.com/en/partners): ");
  });

  it("links only pages the site serves, not ones that redirect (phase 5 audit)", async () => {
    const { localeMoves } = await import("@/lib/redirects");
    const body = await llmsBody();
    const paths = [...body.matchAll(/\]\(https:\/\/www\.fimmick\.com\/(?:en|zh-hant|zh-hans)(\/[^)#?]*)\)/g)].map((m) => m[1]);
    const moved = new Set(localeMoves.map((m) => m.from));
    expect(paths.filter((p) => moved.has(p))).toEqual([]);
  });

  it("lists each page once", async () => {
    const body = await llmsBody();
    const urls = [...body.matchAll(/\]\((https:[^)]+)\)/g)].map((m) => m[1]);
    expect(urls.length - new Set(urls).size).toBe(0);
  });
});

describe("/llms.txt points to its companion", () => {
  it("links /llms-full.txt on the same host", async () => {
    const body = await llmsBody();
    expect(body).toContain("[llms-full.txt](https://www.fimmick.com/llms-full.txt)");
  });
});
