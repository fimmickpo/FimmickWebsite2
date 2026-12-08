/**
 * The site search index for one locale, /search-index/{locale}.json (lib/search): built once at build time and
 * fetched by the search page (app/[locale]/search) only when a visitor searches, so the page itself stays small.
 */
import { searchIndex } from "@/lib/search";
import { locales, type Locale } from "@/lib/i18n";

export const dynamic = "force-static";
export const dynamicParams = false;

export function generateStaticParams() {
  return locales.map((locale) => ({ file: `${locale}.json` }));
}

export async function GET(_request: Request, { params }: { params: Promise<{ file: string }> }) {
  const locale = (await params).file.replace(/\.json$/, "") as Locale;
  if (!(locales as readonly string[]).includes(locale)) return new Response("Not found", { status: 404 });
  return Response.json(await searchIndex(locale), {
    headers: { "cache-control": "public, max-age=0, must-revalidate" },
  });
}
