import {
  createPublicUrlFetcher,
  fetchPublicUrl,
  type PublicUrlFetch,
} from "../public-url";
import { GEO_SCAN_USER_AGENT } from "../user-agent";

type ProviderFetch = (
  input: string | URL | Request,
  init?: RequestInit,
) => Promise<Response>;

export interface Layer2Deps {
  providerFetch?: ProviderFetch;
  fetchPublic?: PublicUrlFetch;
  httpsFetch?: PublicUrlFetch;
}

const httpsOnlyFetch = createPublicUrlFetcher({ allowedProtocols: ["https:"] });
const WIKIPEDIA_API = "https://en.wikipedia.org/api/rest_v1";
const TRANCO_API = "https://tranco-list.eu/api/ranks/domain";

function wikipediaUserAgent(): string {
  return process.env.WIKIPEDIA_USER_AGENT?.trim() || GEO_SCAN_USER_AGENT;
}

export interface SignalResult {
  signalScore: number;
  signals: {
    wikipediaPresence: boolean;
    wikipediaPageViews30d: number | null;
    wikidataQid: string | null;
    trancoRank: number | null;
    domainAgeYears: number | null;
    httpsEnforced: boolean;
    hasAboutPage: boolean;
    hasEditorialPolicy: boolean;
    hasAuthorBylines: boolean;
    fetchedAt: string;
  };
}

export async function scoreLayer2(
  domain: string,
  deps: Layer2Deps = {},
): Promise<SignalResult> {
  const providerFetch: ProviderFetch = deps.providerFetch ?? fetch;
  const fetchPublic = deps.fetchPublic ?? fetchPublicUrl;
  const httpsFetch = deps.httpsFetch ?? httpsOnlyFetch;
  const clean = domain.replace(/^www\./, "");
  const signals: SignalResult["signals"] = {
    wikipediaPresence: false,
    wikipediaPageViews30d: null,
    wikidataQid: null,
    trancoRank: null,
    domainAgeYears: null,
    httpsEnforced: false,
    hasAboutPage: false,
    hasEditorialPolicy: false,
    hasAuthorBylines: false,
    fetchedAt: new Date().toISOString(),
  };

  const wikipedia = (async () => {
    try {
      const response = await providerFetch(
        `${WIKIPEDIA_API}/page/summary/${encodeURIComponent(clean)}`,
        {
          headers: { "User-Agent": wikipediaUserAgent() },
          signal: AbortSignal.timeout(5000),
        },
      );
      if (response.ok) {
        signals.wikipediaPresence = true;
        return 2.0;
      }
    } catch {}
    return 0;
  })();

  const tranco = (async () => {
    try {
      const response = await providerFetch(`${TRANCO_API}/${clean}`, {
        signal: AbortSignal.timeout(5000),
      });
      if (response.ok) {
        const data = (await response.json()) as {
          ranks?: Array<{ rank: number }>;
        };
        const rank = data.ranks?.[0]?.rank ?? null;
        signals.trancoRank = rank;
        if (rank !== null) {
          if (rank < 1_000) return 2.5;
          if (rank < 10_000) return 2.0;
          if (rank < 100_000) return 1.0;
          if (rank < 1_000_000) return 0.5;
        }
      }
    } catch {}
    return 0;
  })();

  const about = (async () => {
    try {
      const response = await fetchPublic(`https://${clean}/about`, {
        signal: AbortSignal.timeout(4000),
      });
      if (response.ok) {
        signals.hasAboutPage = true;
        return 0.25;
      }
    } catch {}
    return 0;
  })();

  const editorial = (async () => {
    try {
      const response = await fetchPublic(`https://${clean}/editorial-policy`, {
        signal: AbortSignal.timeout(4000),
      });
      if (response.ok) {
        signals.hasEditorialPolicy = true;
        return 1.0;
      }
    } catch {}
    return 0;
  })();

  const https = (async () => {
    try {
      const response = await httpsFetch(`https://${clean}`, {
        signal: AbortSignal.timeout(6000),
      });
      signals.httpsEnforced = true;
      let delta = 0.5;
      const html = await response.text();
      if (/itemprop="author"|rel="author"|class="byline"|data-author/.test(html)) {
        signals.hasAuthorBylines = true;
        delta += 0.5;
      }
      return delta;
    } catch {}
    return 0;
  })();

  const deltas = await Promise.all([wikipedia, tranco, about, editorial, https]);
  return {
    signalScore: Math.min(10, deltas.reduce((sum, delta) => sum + delta, 0)),
    signals,
  };
}
