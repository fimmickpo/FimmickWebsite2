import { beforeEach, describe, expect, it, vi } from "vitest";
import { callOpenRouter } from "@/lib/v52/geo-scan/ai";
import { computeAuthority } from "@/lib/v52/geo-scan/authority/aggregator";
import { checkHeadingStructure } from "@/lib/v52/geo-scan/checks/headingStructure";
import {
  createPublicUrlFetcher,
  type PublicUrlFetch,
} from "@/lib/v52/geo-scan/public-url";
import {
  GeoScanError,
  normalizeGeoScanInput,
  runGeoScan,
} from "@/lib/v52/geo-scan/run";
import type { AuthorityBreakdown } from "@/lib/v52/geo-scan/types";
import { GEO_SCAN_USER_AGENT } from "@/lib/v52/geo-scan/user-agent";

vi.mock("@/lib/v52/geo-scan/ai", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/v52/geo-scan/ai")>();
  return { ...actual, callOpenRouter: vi.fn() };
});

vi.mock("@/lib/v52/geo-scan/authority/aggregator", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/v52/geo-scan/authority/aggregator")>();
  return { ...actual, computeAuthority: vi.fn() };
});

vi.mock("@/lib/v52/geo-scan/checks/headingStructure", async (importOriginal) => {
  const actual =
    await importOriginal<typeof import("@/lib/v52/geo-scan/checks/headingStructure")>();
  return { ...actual, checkHeadingStructure: vi.fn(actual.checkHeadingStructure) };
});

const PAGE = "https://example.com";
const TODAY = new Date().toISOString().slice(0, 10);

const authority = (): AuthorityBreakdown => ({
  layer1_tld: { baseScore: 10, category: "government" },
  layer2_signals: { signalScore: 5, signals: {} },
  layer3_industry: { score: 10, tier: "tier1", multiplier: 2 },
  layer4_regional: { score: 10, tier: "tier1" },
  layer5_dynamic: null,
  finalScore: 9,
  tier: "tier1",
  totalScore: 9,
  layer1Score: 10,
  layer2Score: 5,
  layer3Score: 10,
  layer4Score: 10,
});

const filler = (count = 150) => Array(count).fill("signal").join(" ");

function richHtml(): string {
  return `<!doctype html><html><head>
<meta name="description" content="A practical guide to GEO readiness, structured data, citations and extractable content for AI search.">
<link rel="canonical" href="https://example.com/">
<meta property="article:modified_time" content="${TODAY}">
<script type="application/ld+json">${JSON.stringify({
    "@context": "https://schema.org",
    "@type": ["Organization", "FAQPage"],
    name: "Example",
    dateModified: TODAY,
    mainEntity: [
      { "@type": "Question", name: "What is GEO?" },
      { "@type": "Question", name: "Why citations matter?" },
      { "@type": "Question", name: "How is content extracted?" },
    ],
  })}</script>
</head><body>
<h1>GEO readiness guide</h1>
<h2>What is GEO readiness?</h2>
<p>GEO readiness is the practice of making public pages easy for AI systems to quote. In 2026, adoption grew 42% compared to 27% in 2024, according to the <a href="https://nih.gov/study">NIH study</a>. Our benchmark tracked 1200 teams across 15 markets in 2025.</p>
<p>${filler()}</p>
<ul><li>Structured data</li><li>Clear citations</li></ul>
<h2>How does structured data help?</h2>
<p>Structured data is a machine-readable description of the organisation and its services. Harvard University compared 2024-2026 results and found a 35% improvement across 18 sectors in the <a href="https://reuters.com/report">Reuters report</a>.</p>
<p>${filler()}</p>
<ul><li>Entity markup</li><li>FAQ schema</li></ul>
<h2>Why citation quality matters?</h2>
<p>Citation quality depends on clear references and verifiable statistics. According to the 2025 review, 64% of teams cited primary research and 22% used government data in 2026.</p>
<p>${filler()}</p>
<ul><li>Authoritative links</li><li>Source summaries</li></ul>
<p>${Array.from({ length: 10 }, (_, index) => `<a href="/resource/${index}">Resource ${index}</a>`).join(" ")}</p>
</body></html>`;
}

const LLMS_TXT =
  "# Example\n> Summary\n## Pages\n- [One](https://example.com/guide/a)\n- [Two](https://example.com/guide/b)\n- [Three](https://example.com/guide/c)\n";

const SITEMAP_XML = `<urlset>${Array.from(
  { length: 10 },
  (_, index) => `<url><loc>https://example.com/guide/page-${index}</loc></url>`,
).join("")}</urlset>`;

function richFetcher(onPage?: () => Response) {
  const pageCalls = { count: 0 };
  const fetcher = vi.fn<PublicUrlFetch>(async (input, init) => {
    const url = String(input);
    const agent = new Headers(init?.headers).get("user-agent");
    if (url === PAGE) {
      if (agent === GEO_SCAN_USER_AGENT) {
        pageCalls.count += 1;
        return onPage?.() ?? new Response(richHtml(), {
          status: 200,
          headers: { "content-type": "text/html; charset=utf-8" },
        });
      }
      return new Response(richHtml(), {
        status: 200,
        headers: { "content-type": "text/html; charset=utf-8" },
      });
    }
    if (url.endsWith("/robots.txt")) {
      return new Response("User-agent: GPTBot\nAllow: /\n", { status: 200 });
    }
    if (url.endsWith("/llms.txt")) return new Response(LLMS_TXT, { status: 200 });
    if (url.endsWith("/sitemap.xml")) return new Response(SITEMAP_XML, { status: 200 });
    if (url.endsWith("/.well-known/mcp.json")) return new Response("{}", { status: 200 });
    return new Response("Not Found", { status: 404 });
  });
  return { fetcher, pageCalls };
}

const model = vi.mocked(callOpenRouter);
const authorityModel = vi.mocked(computeAuthority);

beforeEach(() => {
  model.mockReset();
  model.mockImplementation(async ({ messages }) => {
    const prompt = messages.map((message) => message.content).join(" ");
    if (prompt.includes("factual uniqueness")) {
      return JSON.stringify({ score: 80, claims: ["Adoption grew"] });
    }
    if (prompt.includes("topical clusters")) {
      return JSON.stringify({
        clusters: Array.from({ length: 5 }, (_, index) => ({
          topic: `topic ${index}`,
          pillarPageUrl: "https://example.com/guide/page-0",
          clusterArticles: [0, 1, 2].map((article) => ({
            url: `https://example.com/guide/page-${article}`,
            title: `Page ${article}`,
          })),
          completenessScore: 80,
        })),
      });
    }
    throw new Error("unexpected model prompt");
  });
  authorityModel.mockReset();
  authorityModel.mockResolvedValue(authority());
  vi.mocked(checkHeadingStructure).mockClear();
});

describe("normalizeGeoScanInput", () => {
  it("normalizes the URL and applies confirmed defaults", () => {
    expect(
      normalizeGeoScanInput({ url: " example.com/path?q=1#top " }),
    ).toMatchObject({
      requestedUrl: "https://example.com/path?q=1#top",
      baseUrl: "https://example.com",
      domain: "example.com",
      industry: "general_b2c",
      region: "global",
    });
  });

  it("trims and accepts supported context values including legacy labels", () => {
    expect(
      normalizeGeoScanInput({
        url: "https://example.com./",
        industry: " Healthcare ",
        region: " SG ",
      }),
    ).toMatchObject({ industry: "medical", region: "SG" });
  });

  it.each([
    [{ url: "" }, "INVALID_INPUT"],
    [{ url: "not-a-valid-url" }, "INVALID_INPUT"],
    [{ url: "ftp://example.com" }, "INVALID_INPUT"],
    [{ url: "https://user:pass@example.com" }, "INVALID_INPUT"],
    [{ url: "http://127.0.0.1" }, "INVALID_INPUT"],
    [{ url: "http://[::1]" }, "INVALID_INPUT"],
    [{ url: "https://example.com", industry: "space" }, "INVALID_INPUT"],
    [{ url: "https://example.com", region: "MARS" }, "INVALID_INPUT"],
    [{ url: "https://example.com", sitemapUrls: "nope" }, "INVALID_INPUT"],
  ])("rejects invalid input %j", (input, code) => {
    expect(() => normalizeGeoScanInput(input)).toThrow(GeoScanError);
    try {
      normalizeGeoScanInput(input);
    } catch (error) {
      expect((error as GeoScanError).code).toBe(code);
    }
  });
});

describe("runGeoScan deterministic path", () => {
  it("returns a full all-pass scan from one page fetch and injected safe fetcher", async () => {
    const { fetcher, pageCalls } = richFetcher();

    const result = await runGeoScan({ url: PAGE }, { fetcher });

    expect(pageCalls.count).toBe(1);
    expect(result).toMatchObject({
      requestedUrl: "https://example.com/",
      url: PAGE,
      domain: "example.com",
      industry: "general_b2c",
      region: "global",
      score: 100,
      grade: "A+",
      accessDenied: false,
      assessed: 20,
      total: 20,
      fixes: [],
    });
    expect(result.buckets).toEqual({
      core: { earned: 45, max: 45 },
      extended: { earned: 30, max: 30 },
      geo: { earned: 25, max: 25 },
    });
    expect(Object.values(result.checks).every((check) => check.status === "pass")).toBe(true);
    expect(result.checks.c17_citation_density.geoDetails).toBeDefined();
    expect(result.checks.c18_factual_density.geoDetails).toBeDefined();
    expect(result.checks.c19_topical_authority.geoDetails).toBeDefined();
    expect(result.checks.c20_chunkability.geoDetails).toBeDefined();
  });

  it("does not grade a core outage as a confirmed website failure", async () => {
    const { fetcher } = richFetcher();
    const withRobotsOutage = vi.fn<PublicUrlFetch>(async (input, init) => {
      if (String(input).endsWith("/robots.txt")) {
        return new Response("server error", { status: 500 });
      }
      return fetcher(input, init);
    });

    const result = await runGeoScan({ url: PAGE }, { fetcher: withRobotsOutage });

    expect(result.score).toBeNull();
    expect(result.grade).toBeNull();
    expect(result.assessed).toBe(19);
    expect(result.checks.c1_robots.diagnostic).toEqual({
      collection: "failed",
      reason: "fetch-failed",
    });
    expect(result.fixes.map((fix) => fix.key)).not.toContain("c1_robots");
  });

  it("isolates a throwing check and keeps other findings", async () => {
    const { fetcher } = richFetcher();
    vi.mocked(checkHeadingStructure).mockImplementationOnce(() => {
      throw new Error("parser failure");
    });

    const result = await runGeoScan({ url: PAGE }, { fetcher });

    expect(result.checks.c10_headings).toEqual({
      status: "fail",
      message: "check_error",
      diagnostic: { collection: "failed", reason: "parse-failed" },
    });
    expect(result.checks.c11_faq.status).toBe("pass");
    expect(result.score).toBeNull();
    expect(result.assessed).toBe(19);
  });
});

describe("runGeoScan provider degradation", () => {
  it("leaves c18/c19 unassessed when OpenRouter is unavailable and rescales GEO", async () => {
    model.mockRejectedValue(new Error("OPENROUTER_API_KEY is not set"));
    const { fetcher } = richFetcher();

    const result = await runGeoScan({ url: PAGE }, { fetcher });

    expect(result.checks.c18_factual_density).toMatchObject({
      status: "fail",
      message: "factual_density_unavailable",
      diagnostic: { collection: "partial", reason: "provider-fallback" },
    });
    expect(result.checks.c19_topical_authority).toMatchObject({
      status: "warn",
      message: "topical_authority_unavailable",
      diagnostic: { collection: "failed", reason: "provider-fallback" },
    });
    expect(result.assessed).toBe(18);
    expect(result.score).toBe(100);
    expect(result.grade).toBe("A+");
    expect(result.fixes.map((fix) => fix.key)).not.toContain("c18_factual_density");
    expect(result.fixes.map((fix) => fix.key)).not.toContain("c19_topical_authority");
  });

  it("treats malformed provider output as unassessed rather than a content failure", async () => {
    model.mockResolvedValue("not JSON");
    const { fetcher } = richFetcher();

    const result = await runGeoScan({ url: PAGE }, { fetcher });

    expect(result.checks.c18_factual_density.message).toBe("factual_density_unavailable");
    expect(result.checks.c19_topical_authority.message).toBe("topical_authority_unavailable");
    expect(result.assessed).toBe(18);
    expect(result.score).not.toBeNull();
  });
});

describe("runGeoScan request boundary and access denial", () => {
  it("maps a network failure to SCAN_UNREACHABLE", async () => {
    const fetcher = vi.fn<PublicUrlFetch>(async () => {
      throw new Error("network down");
    });
    await expect(runGeoScan({ url: PAGE }, { fetcher })).rejects.toMatchObject({
      code: "SCAN_UNREACHABLE",
    });
  });

  it.each([
    ["non-HTML", new Response("{}", { status: 200, headers: { "content-type": "application/json" } })],
    ["server error", new Response("down", { status: 503, headers: { "content-type": "text/html" } })],
    ["empty HTML", new Response("   ", { status: 200, headers: { "content-type": "text/html" } })],
  ])("maps %s page to SCAN_PAGE_UNAVAILABLE", async (_label, page) => {
    const fetcher = vi.fn<PublicUrlFetch>(async () => page);
    await expect(runGeoScan({ url: PAGE }, { fetcher })).rejects.toMatchObject({
      code: "SCAN_PAGE_UNAVAILABLE",
    });
  });

  it("rejects a redirect to a private address before following it", async () => {
    const fetchImpl = vi
      .fn<PublicUrlFetch>()
      .mockResolvedValue(
        new Response(null, { status: 302, headers: { location: "http://169.254.169.254/latest" } }),
      );
    const fetcher = createPublicUrlFetcher({
      lookup: async () => [{ address: "93.184.216.34", family: 4 }],
      fetchImpl,
    });

    await expect(runGeoScan({ url: PAGE }, { fetcher })).rejects.toMatchObject({
      code: "INVALID_INPUT",
    });
    expect(fetchImpl).toHaveBeenCalledTimes(1);
  });

  it("rejects a hostname resolving to a private address before fetching", async () => {
    const fetchImpl = vi.fn<PublicUrlFetch>();
    const fetcher = createPublicUrlFetcher({
      lookup: async () => [{ address: "10.0.0.8", family: 4 }],
      fetchImpl,
    });

    await expect(
      runGeoScan({ url: "https://internal.example" }, { fetcher }),
    ).rejects.toMatchObject({ code: "INVALID_INPUT" });
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it.each([401, 403, 429])(
    "returns an ungraded access-denied result for HTTP %s",
    async (status) => {
      const fetcher = vi.fn<PublicUrlFetch>(async (input) => {
        if (String(input) === PAGE) {
          return new Response("denied", {
            status,
            headers: { "content-type": "text/html" },
          });
        }
        return new Response("Not Found", { status: 404 });
      });

      const result = await runGeoScan({ url: PAGE }, { fetcher });

      expect(result).toMatchObject({
        accessDenied: true,
        score: null,
        grade: null,
        assessed: 0,
        fixes: [],
      });
    },
  );
});
