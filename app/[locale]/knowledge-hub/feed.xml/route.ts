import { notFound } from "next/navigation";
import { isLocale, locales } from "@/lib/i18n";
import { knowledgeFeed } from "@/lib/knowledge-feed";
import { hubDescription, hubTitle } from "../hub";

/** RSS 2.0 for each locale's Knowledge Hub (lib/knowledge-feed.ts), prerendered at build. */
export const dynamic = "force-static";
export const dynamicParams = false;
export function generateStaticParams() {
  return locales.map((locale) => ({ locale }));
}

export async function GET(_request: Request, { params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const body = knowledgeFeed(locale, { title: `FIMMICK ${hubTitle(locale, 1)}`, description: hubDescription(locale, 1) });
  return new Response(body, { headers: { "Content-Type": "application/rss+xml; charset=utf-8" } });
}
