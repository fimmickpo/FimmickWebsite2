import { describe, expect, it } from "vitest";
import { GET } from "@/app/llms-full.txt/route";
import { publicPages } from "@/lib/pages";
import { v52Catalog, v52Route } from "@/lib/v52/catalog";
import { treeFaqItems } from "@/lib/v52/pages/tree";
import { v52RenderedTree } from "@/components/v52/V52PageBody";
import { concernFaqItems } from "@/content/credential";
import { howToStartCopy, howToStartFaqItems } from "@/content/how-to-start";

const origin = "https://www.fimmick.com";
const body = async () => (await GET(new Request(`${origin}/llms-full.txt`, { headers: { host: "www.fimmick.com" } }))).text();

describe("llms-full.txt", () => {
  it("is plain text that points back to llms.txt", async () => {
    const res = await GET(new Request(`${origin}/llms-full.txt`, { headers: { host: "www.fimmick.com" } }));
    expect(res.headers.get("content-type")).toContain("text/plain");
    const text = await res.text();
    expect(text.startsWith("# FIMMICK")).toBe(true);
    expect(text).toContain(`${origin}/llms.txt`);
  });

  it("lists every routed English offer page once, at its public address", async () => {
    const text = await body();
    const routed = new Set(publicPages().filter((p) => p.locales.includes("en")).map((p) => p.path));
    const offer = Object.keys(v52Catalog().pages).filter((id) => /^(products|solutions|services|cases)(\/|$)|^ai-transformation$|^scan$/.test(id) && routed.has(v52Route(id)));
    expect(offer.length).toBeGreaterThan(40);
    for (const id of offer) expect(text.split(`URL: ${origin}/en${v52Route(id)}\n`).length - 1, id).toBe(1);
    for (const url of text.matchAll(/^URL: https:\/\/www\.fimmick\.com\/en(\/\S*)$/gm)) expect(routed.has(url[1]), url[1]).toBe(true);
    expect(text).not.toContain("/services/ai-training");
  });

  it("carries the page's own FAQ, word for word, and nothing more", async () => {
    const text = await body();
    const pageFaq = [...Object.keys(v52Catalog().pages).flatMap((id) => treeFaqItems(v52RenderedTree(id, "en") ?? [])), ...concernFaqItems("en"), ...howToStartFaqItems("en")];
    const listed = [...text.matchAll(/^Q: (.*)\nA: (.*)$/gm)].map((m) => ({ question: m[1], answer: m[2] }));
    expect(listed.length).toBeGreaterThan(10);
    const known = new Set(pageFaq.map(({ question, answer }) => `${question}\n${answer}`));
    for (const item of listed) expect(known.has(`${item.question}\n${item.answer}`), item.question).toBe(true);
  });

  it("ends with How we work and the concerns that page answers", async () => {
    const text = await body();
    const at = text.indexOf("\n## How we work\n");
    expect(at).toBeGreaterThan(0);
    const section = text.slice(at);
    expect(section).toContain(`URL: ${origin}/en/about/how-we-work\n`);
    for (const { question, answer } of concernFaqItems("en")) expect(section).toContain(`Q: ${question}\nA: ${answer}\n`);
    expect(section.match(/^## /gm)).toHaveLength(1);
  });

  // 6 Dec 2026: /how-to-start's questions (its FAQPage JSON-LD since #85) join the file.
  it("lists How to start and its questions before How we work", async () => {
    const text = await body();
    const at = text.indexOf("\n## How to start\n");
    const end = text.indexOf("\n## How we work\n");
    expect(at).toBeGreaterThan(0);
    expect(end).toBeGreaterThan(at);
    const section = text.slice(at, end);
    expect(section).toContain(`URL: ${origin}/en/how-to-start\n`);
    expect(section).toContain(howToStartCopy.lead.en);
    const items = howToStartFaqItems("en");
    expect(items).toHaveLength(3);
    for (const { question, answer } of items) expect(section).toContain(`Q: ${question}\nA: ${answer}\n`);
  });

  it("uses no retired names, prices or internal draft markers", async () => {
    const text = await body();
    expect(text).not.toMatch(/\bAISO\b|AI Buyer OS|GEOAIMax|free GEO scan|WTIA|INTERNAL DRAFT|Confidential|機密|Not Approve|待確認|HK\$|US\$/);
  });
});
