/**
 * The site search index (app/[locale]/search): one entry per public page in a locale (lib/pages publicPages),
 * with the title and description the page itself publishes. Each entry is read from that page's own
 * generateMetadata, matched to its path through the route table below, so a result never says more than the
 * page does and a page cannot be listed under words it does not use.
 */
import type { Metadata } from "next";
import { publicPages, type PublicPage } from "@/lib/pages";
import type { Locale } from "@/lib/i18n";
import type { SearchEntry, SearchKind } from "./types";

export type { SearchEntry, SearchKind };
import * as home from "@/app/[locale]/page";
import * as legal from "@/app/[locale]/[legal]/page";
import * as aboutSlug from "@/app/[locale]/about/[slug]/page";
import * as about from "@/app/[locale]/about/page";
import * as transformationSlug from "@/app/[locale]/ai-transformation/[slug]/page";
import * as transformation from "@/app/[locale]/ai-transformation/page";
import * as caseStudy from "@/app/[locale]/case-studies/[slug]/page";
import * as caseSlug from "@/app/[locale]/cases/[slug]/page";
import * as cases from "@/app/[locale]/cases/page";
import * as contact from "@/app/[locale]/contact/page";
import * as dataDeletion from "@/app/[locale]/data-deletion/page";
import * as eventSlug from "@/app/[locale]/events/[slug]/page";
import * as events from "@/app/[locale]/events/page";
import * as memberSlug from "@/app/[locale]/fimmick-ecosystem/[slug]/page";
import * as ecosystem from "@/app/[locale]/fimmick-ecosystem/page";
import * as functionSlug from "@/app/[locale]/functions/[slug]/page";
import * as functions from "@/app/[locale]/functions/page";
import * as growth from "@/app/[locale]/growth/page";
import * as howToStart from "@/app/[locale]/how-to-start/page";
import * as industrySlug from "@/app/[locale]/industries/[slug]/page";
import * as industries from "@/app/[locale]/industries/page";
import * as insights from "@/app/[locale]/insights/page";
import * as article from "@/app/[locale]/knowledge-hub/[slug]/page";
import * as category from "@/app/[locale]/knowledge-hub/category/[category]/page";
import * as knowledgeHub from "@/app/[locale]/knowledge-hub/page";
import * as partners from "@/app/[locale]/partners/page";
import * as capability from "@/app/[locale]/platform/[capability]/page";
import * as platformAgents from "@/app/[locale]/platform/agents/page";
import * as platformArchitecture from "@/app/[locale]/platform/architecture/page";
import * as platformGovernance from "@/app/[locale]/platform/governance/page";
import * as platformIntegrations from "@/app/[locale]/platform/integrations/page";
import * as platformMarketplace from "@/app/[locale]/platform/marketplace/page";
import * as platform from "@/app/[locale]/platform/page";
import * as platformPricing from "@/app/[locale]/platform/pricing/page";
import * as productSlug from "@/app/[locale]/products/[slug]/page";
import * as products from "@/app/[locale]/products/page";
import * as productWhatsapp from "@/app/[locale]/products/whatsapp-aigc/page";
import * as guides from "@/app/[locale]/resources/guides/page";
import * as resources from "@/app/[locale]/resources/page";
import * as videos from "@/app/[locale]/resources/videos/page";
import * as scan from "@/app/[locale]/scan/page";
import * as seminars from "@/app/[locale]/seminars/page";
import * as serviceSlug from "@/app/[locale]/services/[slug]/page";
import * as services from "@/app/[locale]/services/page";
import * as solutionSlug from "@/app/[locale]/solutions/[slug]/page";
import * as solutions from "@/app/[locale]/solutions/page";

type MetadataFn = (props: { params: Promise<Record<string, string>> }) => Promise<Metadata> | Metadata;
type PageModule = { generateMetadata?: unknown; metadata?: Metadata };

/**
 * Every page route under app/[locale] that publicPages lists, as its app-directory pattern. A static segment wins
 * over a dynamic one ("/platform/pricing" before "/platform/[capability]"). Not listed: the catch-all 404, the
 * Knowledge Hub page-2+ lists (not in publicPages), the draft pages (lib/draft-paths.mjs) and the search page.
 */
export const SEARCH_ROUTES: [pattern: string, module: PageModule][] = [
  ["/", home],
  ["/[legal]", legal],
  ["/about/[slug]", aboutSlug],
  ["/about", about],
  ["/ai-transformation/[slug]", transformationSlug],
  ["/ai-transformation", transformation],
  ["/case-studies/[slug]", caseStudy],
  ["/cases/[slug]", caseSlug],
  ["/cases", cases],
  ["/contact", contact],
  ["/data-deletion", dataDeletion],
  ["/events/[slug]", eventSlug],
  ["/events", events],
  ["/fimmick-ecosystem/[slug]", memberSlug],
  ["/fimmick-ecosystem", ecosystem],
  ["/functions/[slug]", functionSlug],
  ["/functions", functions],
  ["/growth", growth],
  ["/how-to-start", howToStart],
  ["/industries/[slug]", industrySlug],
  ["/industries", industries],
  ["/insights", insights],
  ["/knowledge-hub/[slug]", article],
  ["/knowledge-hub/category/[category]", category],
  ["/knowledge-hub", knowledgeHub],
  ["/partners", partners],
  ["/platform/[capability]", capability],
  ["/platform/agents", platformAgents],
  ["/platform/architecture", platformArchitecture],
  ["/platform/governance", platformGovernance],
  ["/platform/integrations", platformIntegrations],
  ["/platform/marketplace", platformMarketplace],
  ["/platform", platform],
  ["/platform/pricing", platformPricing],
  ["/products/[slug]", productSlug],
  ["/products", products],
  ["/products/whatsapp-aigc", productWhatsapp],
  ["/resources/guides", guides],
  ["/resources", resources],
  ["/resources/videos", videos],
  ["/scan", scan],
  ["/seminars", seminars],
  ["/services/[slug]", serviceSlug],
  ["/services", services],
  ["/solutions/[slug]", solutionSlug],
  ["/solutions", solutions],
];

const segments = (path: string) => path.split("/").filter(Boolean);
const dynamicName = (segment: string) => segment.match(/^\[(\w+)\]$/)?.[1] ?? null;

/** The page module and params for a locale-neutral path, or null when no route serves it. */
export function routeFor(path: string): { module: PageModule; params: Record<string, string> } | null {
  const parts = segments(path).map((part) => {
    try {
      return decodeURIComponent(part);
    } catch {
      return part;
    }
  });
  const ranked = [...SEARCH_ROUTES].sort(([a], [b]) => segments(a).filter(dynamicName).length - segments(b).filter(dynamicName).length);
  for (const [pattern, module] of ranked) {
    const want = segments(pattern);
    if (want.length !== parts.length) continue;
    const params: Record<string, string> = {};
    if (want.every((segment, i) => (dynamicName(segment) ? ((params[dynamicName(segment)!] = parts[i]), true) : segment === parts[i]))) return { module, params };
  }
  return null;
}

/** publicPages kind → the label group a result shows. */
const KIND: Record<string, SearchKind> = {
  home: "overview",
  hub: "overview",
  solution: "solution",
  product: "product",
  platform: "platform",
  capability: "platform",
  function: "solution",
  workstream: "service",
  service: "service",
  industry: "industry",
  case: "case",
  resource: "overview",
  category: "article",
  article: "article",
  event: "event",
  member: "company",
  about: "company",
  conversion: "start",
  legal: "policy",
};

const titleOf = (meta: Metadata): string => {
  const og = meta.openGraph?.title;
  if (typeof og === "string" && og) return og;
  const title = meta.title;
  if (typeof title === "string") return title;
  if (title && typeof title === "object" && "absolute" in title && title.absolute) return title.absolute;
  return "";
};

const clean = (text: string) =>
  text
    .replace(/\s*[|｜]\s*FIMMICK\s*$/, "")
    .replace(/\s*[|｜]\s*(?:Case|案例)\s*$/, "")
    .replace(/\s+/g, " ")
    .trim();

async function entryFor(page: PublicPage, locale: Locale): Promise<SearchEntry | null> {
  const route = routeFor(page.path);
  if (!route) throw new Error(`search: no route for ${page.path}`);
  const { generateMetadata, metadata } = route.module;
  const meta = typeof generateMetadata === "function" ? await (generateMetadata as MetadataFn)({ params: Promise.resolve({ locale, ...route.params }) }) : (metadata ?? {});
  const title = clean(titleOf(meta));
  if (!title) return null;
  const kind = KIND[page.kind];
  if (!kind) throw new Error(`search: no result group for kind "${page.kind}"`);
  return { t: title, d: typeof meta.description === "string" ? meta.description.replace(/\s+/g, " ").trim() : "", u: `/${locale}${page.path === "/" ? "" : page.path}`, k: kind };
}

/** Every public page in the locale, in publicPages order. */
export async function searchIndex(locale: Locale): Promise<SearchEntry[]> {
  const pages = publicPages().filter((page) => page.locales.includes(locale) && page.path !== "/search");
  const entries = await Promise.all(pages.map((page) => entryFor(page, locale)));
  return entries.filter((entry): entry is SearchEntry => entry !== null);
}
