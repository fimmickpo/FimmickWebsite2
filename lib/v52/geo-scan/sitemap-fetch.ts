export type SitemapFetcher = (url: URL, init: RequestInit) => Promise<Response>;

const MAX_URLS = 200;
const USER_AGENT = "FimmickWebsite2/1.0 (https://www.fimmick.com)";

function locs(xml: string): string[] {
  return (xml.match(/<loc>([^<]+)<\/loc>/g) ?? []).map((match) =>
    match.replace(/<\/?loc>/g, "").trim(),
  );
}

export async function fetchSitemapPageUrls(
  fetcher: SitemapFetcher,
  baseUrl: string,
  { timeoutMs }: { timeoutMs: number },
): Promise<string[]> {
  const signal = AbortSignal.timeout(timeoutMs);
  const init = { headers: { "User-Agent": USER_AGENT }, signal };
  const origin = new URL(baseUrl).origin;

  const root = await fetcher(new URL("/sitemap.xml", baseUrl), init);
  if (!root.ok) return [];
  const rootXml = await root.text();
  if (!/<sitemapindex[\s>]/i.test(rootXml)) return locs(rootXml).slice(0, MAX_URLS);

  const child = locs(rootXml).find((loc) => {
    try {
      return new URL(loc).origin === origin;
    } catch {
      return false;
    }
  });
  if (!child) return [];

  try {
    const response = await fetcher(new URL(child), init);
    if (!response.ok) return [];
    return locs(await response.text()).slice(0, MAX_URLS);
  } catch {
    return [];
  }
}
