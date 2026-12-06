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

describe("/llms.txt points to its companion", () => {
  it("links /llms-full.txt on the same host", async () => {
    const body = await llmsBody();
    expect(body).toContain("[llms-full.txt](https://www.fimmick.com/llms-full.txt)");
  });
});
