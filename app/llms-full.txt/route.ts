/**
 * llms-full.txt: the companion to /llms.txt (llmstxt.org), with each offer page's own words in one file:
 * its title, address, meta description and the questions and answers shown on the page. Nothing here is
 * written for this file. The text is the page's catalog metadata and its visible FAQ, the same items the
 * page's FAQPage JSON-LD carries, so it never says more than the site does.
 */
import { publicPages } from "@/lib/pages";
import { v52Catalog, v52Description, v52MetaDoc, v52Route } from "@/lib/v52/catalog";
import { treeFaqItems } from "@/lib/v52/pages/tree";
import { v52RenderedTree } from "@/components/v52/V52PageBody";
import { ABOUT_META } from "@/content/company-meta";
import { concernFaqItems } from "@/content/credential";
import { howToStartCopy, howToStartFaqItems } from "@/content/how-to-start";

export const dynamic = "force-dynamic";

/** Host that served this request, so links resolve on that deployment (as /llms.txt does). */
function requestOrigin(request: Request): string {
  const url = new URL(request.url);
  const host = (request.headers.get("x-forwarded-host") ?? request.headers.get("host"))?.split(",")[0]?.trim();
  if (!host) return url.origin;
  const proto = request.headers.get("x-forwarded-proto")?.split(",")[0]?.trim() || url.protocol.replace(/:$/, "");
  return `${proto}://${host}`;
}

const SECTIONS: { title: string; match: (id: string) => boolean }[] = [
  { title: "Products", match: (id) => id === "products" || id.startsWith("products/") },
  { title: "Solutions", match: (id) => id === "solutions" || id.startsWith("solutions/") },
  { title: "Services", match: (id) => id === "services" || id.startsWith("services/") || id === "ai-transformation" },
  { title: "GEO readiness consultation", match: (id) => id === "scan" },
  { title: "Cases", match: (id) => id === "cases" || id.startsWith("cases/") },
];

const HUBS = new Set(["products", "solutions", "services", "cases"]);

/** The page name: the title without the brand suffix or a strapline after a dash. */
const pageName = (title: string) => title.replace(/\s*[|｜]\s*FIMMICK\s*$/, "").replace(/\s*[|｜]\s*Case\s*$/, "").split(/\s+[—–]\s+/)[0].trim();

const oneLine = (text: string) => text.replace(/\s+/g, " ").trim();

export function llmsFullText(origin: string): string {
  const routed = new Set(publicPages().filter((p) => p.locales.includes("en")).map((p) => p.path));
  const ids = Object.keys(v52Catalog().pages).filter((id) => routed.has(v52Route(id)));
  const out: string[] = [
    "# FIMMICK — full page text",
    "",
    `> The English offer pages of fimmick.com in one file, then How to start and How we work: each page's title, address, summary and the questions it answers. The short index and key facts are at ${origin}/llms.txt. Chinese pages are under /zh-hant/ and /zh-hans/.`,
  ];
  for (const section of SECTIONS) {
    // The section hub first, then its pages in catalog order.
    const pages = ids.filter(section.match).sort((a, b) => Number(HUBS.has(b)) - Number(HUBS.has(a)));
    if (!pages.length) continue;
    out.push("", `## ${section.title}`);
    for (const id of pages) {
      const meta = v52MetaDoc("en", id);
      out.push("", `### ${pageName(meta.title)}`, "", `URL: ${origin}/en${v52Route(id) === "/" ? "" : v52Route(id)}`, "", oneLine(v52Description(meta)));
      const tree = v52RenderedTree(id, "en");
      const faq = tree ? treeFaqItems(tree) : [];
      for (const { question, answer } of faq) out.push("", `Q: ${oneLine(question)}`, `A: ${oneLine(answer)}`);
    }
  }
  // How to start: the steps to an engagement and the questions asked before getting in touch.
  out.push("", "## How to start", "", `### ${howToStartCopy.title.en}`, "", `URL: ${origin}/en/how-to-start`, "", oneLine(howToStartCopy.lead.en));
  for (const { question, answer } of howToStartFaqItems("en")) out.push("", `Q: ${oneLine(question)}`, `A: ${oneLine(answer)}`);
  // How we work answers the common concerns (data, capacity, quality, value) as questions on the page.
  const howWeWork = ABOUT_META["/about/how-we-work"];
  out.push("", "## How we work", "", `### ${pageName(howWeWork.title.en)}`, "", `URL: ${origin}/en/about/how-we-work`, "", oneLine(howWeWork.description.en));
  for (const { question, answer } of concernFaqItems("en")) out.push("", `Q: ${oneLine(question)}`, `A: ${oneLine(answer)}`);
  return `${out.join("\n")}\n`;
}

export function GET(request: Request) {
  return new Response(llmsFullText(requestOrigin(request)), {
    headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "public, max-age=3600" },
  });
}
