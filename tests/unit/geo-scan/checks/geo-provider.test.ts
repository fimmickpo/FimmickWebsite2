import { beforeEach, describe, expect, it, vi } from "vitest";
import { UNTRUSTED_FENCE, UNTRUSTED_SYSTEM_RULE, callOpenRouter } from "@/lib/v52/geo-scan/ai";
import { computeAuthority } from "@/lib/v52/geo-scan/authority/aggregator";
import { checkCitationDensity } from "@/lib/v52/geo-scan/checks/citationDensity";
import {
  checkFactualDensity,
  parseFactualUniqueness,
} from "@/lib/v52/geo-scan/checks/factualDensity";
import { checkTopicalAuthority } from "@/lib/v52/geo-scan/checks/topicalAuthority";
import type { AuthorityBreakdown, AuthorityTier } from "@/lib/v52/geo-scan/types";

vi.mock("@/lib/v52/geo-scan/authority/aggregator", () => ({
  computeAuthority: vi.fn(),
}));

vi.mock("@/lib/v52/geo-scan/ai", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/v52/geo-scan/ai")>();
  return { ...actual, callOpenRouter: vi.fn() };
});

const authority = (tier: AuthorityTier, finalScore: number): AuthorityBreakdown => ({
  layer1_tld: { baseScore: 0, category: "other" },
  layer2_signals: { signalScore: 0, signals: {} },
  layer3_industry: { score: 0, tier: "other", multiplier: 1 },
  layer4_regional: { score: 0, tier: "other" },
  layer5_dynamic: null,
  finalScore,
  tier,
  totalScore: finalScore,
  layer1Score: 0,
  layer2Score: 0,
  layer3Score: 0,
  layer4Score: 0,
});

const model = vi.mocked(callOpenRouter);
const authorityModel = vi.mocked(computeAuthority);

beforeEach(() => {
  model.mockReset();
  model.mockResolvedValue(JSON.stringify({ score: 60, claims: [] }));
  authorityModel.mockReset();
  authorityModel.mockResolvedValue(authority("tier1", 9));
});

describe("parseFactualUniqueness", () => {
  it.each([
    null,
    [],
    {},
    { score: NaN, claims: [] },
    { score: Infinity, claims: [] },
    { score: "50", claims: [] },
    { score: 50.1, claims: [] },
    { score: 50, claims: ["   "] },
    { score: 50, claims: ["x".repeat(501)] },
    { score: 50, claims: ["a", "b", "c", "d"] },
  ])("rejects malformed provider value %j", (value) => {
    expect(parseFactualUniqueness(value)).toBeNull();
  });

  it("accepts a neutral score and trims bounded claims", () => {
    expect(parseFactualUniqueness({ score: 50, claims: [" A ", "x".repeat(500)] })).toEqual({
      score: 50,
      claims: ["A", "x".repeat(500)],
    });
  });
});

describe("checkCitationDensity", () => {
  it("formats fractional scores without changing the raw assessment", async () => {
    authorityModel.mockResolvedValue(authority("other", 0));
    const html = `<p>${Array(699).fill("word").join(" ")}</p><a href="https://external.example/page">Source</a>`;
    const result = await checkCitationDensity(html, "https://example.com", {
      industry: "technology",
      region: "HK",
    });

    expect(result.details).toBe("Quality score 7.14/100");
    expect(result.geoDetails?.qualityScore).toBeCloseTo(7.142857142857143, 12);
    expect(result.status).toBe("fail");
  });

  it("keeps a below-30 score as warn when the displayed number rounds to 30", async () => {
    authorityModel.mockResolvedValue(authority("tier1", 9));
    const html =
      `<p>According to 10% ${Array(1994).fill("word").join(" ")}</p>` +
      [1, 2, 3, 4]
        .map((index) => `<a href="https://external.example/${index}">link</a>`)
        .join(" ");
    const result = await checkCitationDensity(html, "https://example.com", {
      industry: "technology",
      region: "HK",
    });

    expect(result.details).toBe("Quality score 30/100");
    expect(result.geoDetails?.qualityScore).toBeCloseTo(29.995002498750624, 10);
    expect(result.status).toBe("warn");
  });

  it("passes well-cited content and fails uncited content", async () => {
    const rich = `<html><body>
<p>According to <a href="https://nih.gov/study">NIH study</a>, 70% of adults...</p>
<p>The <a href="https://bloomberg.com/data">Bloomberg report</a> shows growth of 15%.</p>
<p>Research from <a href="https://reuters.com/article">Reuters</a> confirms trends.</p>
<p>Data source: <a href="https://worldbank.org/report">World Bank</a> (2024).</p>
<p>Statistics show 45% increase (source: <a href="https://statista.com">Statista</a>).</p>
<p>Lorem ipsum dolor sit amet consectetur adipiscing elit sed do eiusmod tempor.</p>
</body></html>`;
    expect(
      (await checkCitationDensity(rich, "https://example.com", {
        industry: "finance",
        region: "global",
      })).status,
    ).toBe("pass");

    authorityModel.mockClear();
    const poor = await checkCitationDensity(
      "<html><body><p>This page has no external links.</p></body></html>",
      "https://example.com",
      { industry: "finance", region: "global" },
    );
    expect(poor.status).toBe("fail");
    expect(authorityModel).not.toHaveBeenCalled();
    expect(poor.diagnostic).toEqual({ collection: "complete" });
  });

  it("normalizes citation URLs and aggregates duplicate domains once", async () => {
    const result = await checkCitationDensity(
      '<a href="https://NIH.gov:443/study#finding">one</a><a href="https://nih.gov/study">two</a>',
      "https://example.com",
      { industry: "finance", region: "global" },
    );

    expect(result.geoDetails?.totalLinks).toBe(2);
    expect(result.geoDetails?.authorityBreakdown).toEqual({
      tier1: 1,
      tier2: 0,
      tier3: 0,
      other: 0,
    });
    expect(result.geoDetails?.details).toEqual([
      expect.objectContaining({
        url: "https://nih.gov/study#finding",
        domain: "nih.gov",
      }),
    ]);
    expect(authorityModel).toHaveBeenCalledTimes(1);
    expect(authorityModel).toHaveBeenCalledWith("nih.gov", "finance", "global");
  });

  it("ignores inline script words and links when measuring visible citations", async () => {
    const html = `<html><head><script>${"var filler = 1; ".repeat(400)}</script></head><body><p>According to <a href="https://nih.gov/study">NIH</a> results improved for patients in trials.</p></body></html>`;
    const result = await checkCitationDensity(html, "https://example.com", {
      industry: "finance",
      region: "global",
    });
    expect(result.geoDetails?.citationsPerThousandWords).toBeGreaterThan(50);

    const scriptOnly = `<html><head><script>document.write('<a href="https://nih.gov/x">x</a>')</script></head><body><p>No sources here at all today.</p></body></html>`;
    expect(
      (
        await checkCitationDensity(scriptOnly, "https://example.com", {
          industry: "finance",
          region: "global",
        })
      ).geoDetails?.externalLinks,
    ).toBe(0);
  });

  it("degrades to a provider-fallback diagnostic when authority lookup rejects", async () => {
    authorityModel.mockRejectedValue(new Error("authority down"));
    const result = await checkCitationDensity(
      '<a href="https://nih.gov/study">NIH study</a>',
      "https://example.com",
      { industry: "finance", region: "global" },
    );
    expect(result.diagnostic).toEqual({ collection: "partial", reason: "provider-fallback" });
    expect(result.status).toBe("fail");
  });
});

describe("checkFactualDensity", () => {
  const factualHtml = `<html><body>
<p>In Q1 2024, revenue grew 23.4% to $4.2 billion, compared to $3.4 billion in Q1 2023.
The Harvard study in January 2024 included 12,000 participants across 15 countries.
Apple, Google, and Microsoft collectively hold 78% of the cloud market.</p>
</body></html>`;

  it("passes factual content and fences page text in the model prompt", async () => {
    model.mockResolvedValue(JSON.stringify({ score: 80, claims: ["Revenue grew"] }));
    const result = await checkFactualDensity(factualHtml, {
      industry: "finance",
      region: "US",
    });

    expect(result.status).toBe("pass");
    expect(result.diagnostic).toEqual({ collection: "complete" });
    expect(result.geoDetails?.uniquenessStatus).toBe("observed");
    const request = model.mock.calls[0]?.[0];
    expect(request?.messages[0]?.content).toBe(UNTRUSTED_SYSTEM_RULE);
    expect(request?.messages[1]?.content).toContain(UNTRUSTED_FENCE);
    expect(request?.responseFormat?.schema.properties).toHaveProperty("score");
  });

  it("keeps deterministic counts but never invents quality when the provider fails", async () => {
    model.mockRejectedValue(new Error("provider down"));
    const result = await checkFactualDensity(factualHtml, {
      industry: "finance",
      region: "US",
    });

    expect(result).toMatchObject({
      status: "fail",
      message: "factual_density_unavailable",
      diagnostic: { collection: "partial", reason: "provider-fallback" },
      geoDetails: {
        uniquenessScore: null,
        qualityScore: null,
        uniquenessStatus: "unavailable",
        uniqueClaims: [],
      },
    });
    expect(result.geoDetails?.numberDensity).toBeGreaterThan(0);
    expect(result.details).not.toMatch(/Quality score|NaN/);
  });

  it.each([
    "not JSON",
    "{}",
    '{"score":null,"claims":[]}',
    '{"score":"50","claims":[]}',
    '{"score":500,"claims":[]}',
    '{"score":50,"claims":["a","b","c","d"]}',
  ])("treats malformed provider output as unavailable: %s", async (response) => {
    model.mockResolvedValue(response);
    const result = await checkFactualDensity(factualHtml, {
      industry: "finance",
      region: "US",
    });
    expect(result.geoDetails).toMatchObject({
      uniquenessScore: null,
      qualityScore: null,
      uniquenessStatus: "unavailable",
    });
    expect(result.details).not.toContain("NaN");
  });

  it.each([0, 50, 100])("accepts valid neutral-range score %i", async (score) => {
    model.mockResolvedValue(JSON.stringify({ score, claims: [] }));
    const result = await checkFactualDensity(factualHtml, {
      industry: "finance",
      region: "US",
    });
    expect(result.geoDetails).toMatchObject({
      uniquenessScore: score,
      uniquenessStatus: "observed",
    });
    expect(Number.isFinite(result.geoDetails?.qualityScore)).toBe(true);
  });

  it("does not count CSS percentages or script config values as facts", async () => {
    const html = `<html><head><style>.a{width:100%}.b{height:50%}</style><script>var cfg={"year":2024,"build":2023};</script></head><body><p>We sell shoes.</p></body></html>`;
    const result = await checkFactualDensity(html, {
      industry: "finance",
      region: "US",
    });
    expect(result.status).toBe("fail");
    expect(result.geoDetails?.dateReferences).toBe(0);
  });
});

describe("checkTopicalAuthority", () => {
  const urls = [
    "https://example.com/guide/a",
    "https://example.com/guide/b",
    "https://example.com/about/c",
  ];

  it.each([
    ["empty", []],
    ["a bare string", "https://example.com/x"],
    ["undefined", undefined],
    ["an object", {}],
  ])("returns no-sitemap without calling the model for %s", async (_label, input) => {
    const result = await checkTopicalAuthority(input, "client", "technology");
    expect(result).toMatchObject({
      status: "warn",
      message: "topical_authority_no_sitemap",
      diagnostic: { collection: "unsupported", reason: "no-input" },
    });
    expect(model).not.toHaveBeenCalled();
  });

  it("does not ask the model to cluster a flat URL structure", async () => {
    const result = await checkTopicalAuthority(
      [
        "https://example.com/one",
        "https://example.com/two",
        "https://example.com/sitemap.xml",
      ],
      "client",
      "technology",
    );
    expect(result.message).toBe("topical_authority_unstructured");
    expect(model).not.toHaveBeenCalled();
  });

  it("uses fenced URL groups, strict schema and bounded output", async () => {
    const clusters = Array.from({ length: 10 }, (_, index) => ({
      topic: `topic-${index}`,
      pillarPageUrl: urls[0],
      clusterArticles: [
        { url: urls[0], title: "One" },
        { url: urls[1], title: "Two" },
        { url: urls[2], title: "Three" },
        { url: "https://example.com/guide/four", title: "Four" },
      ],
      completenessScore: 70,
      extra: "drop me",
    }));
    model.mockResolvedValue(JSON.stringify({ clusters }));

    const result = await checkTopicalAuthority(urls, "client", "technology");

    expect(result).toMatchObject({
      status: "pass",
      message: "topical_authority_pass",
      details: "5 clusters detected",
      diagnostic: { collection: "partial", reason: "inferred-only" },
    });
    expect(result.geoDetails?.detectedClusters).toHaveLength(5);
    expect(result.geoDetails?.detectedClusters[0]?.clusterArticles).toHaveLength(3);
    expect(result.geoDetails?.detectedClusters[0]).not.toHaveProperty("extra");
    const request = model.mock.calls[0]?.[0];
    expect(request?.messages[0]?.content).toBe(UNTRUSTED_SYSTEM_RULE);
    expect(request?.messages[1]?.content).toContain(UNTRUSTED_FENCE);
    expect(request?.maxTokens).toBeGreaterThanOrEqual(1500);
    expect(request?.signal).toBeInstanceOf(AbortSignal);
  });

  it("coerces hostile model fields and truncates long text", async () => {
    model.mockResolvedValue(
      JSON.stringify({
        clusters: [
          {
            topic: "<img src=x onerror=alert(1)>".padEnd(500, "!"),
            pillarPageUrl: 42,
            clusterArticles: "not-an-array",
            completenessScore: 70,
            unexpectedKey: "dropped",
          },
          ...Array.from({ length: 9 }, () => ({ topic: "filler" })),
        ],
      }),
    );
    const result = await checkTopicalAuthority(urls, "client", "technology");
    const first = result.geoDetails?.detectedClusters[0];
    expect(result.geoDetails?.detectedClusters).toHaveLength(5);
    expect(first?.topic.length).toBeLessThanOrEqual(300);
    expect(first).not.toHaveProperty("unexpectedKey");
    expect(first?.pillarPageUrl).toBe("");
    expect(first?.clusterArticles).toEqual([]);
    expect(first?.completenessScore).toBe(70);
  });

  it.each([
    ["rejection", () => model.mockRejectedValue(new Error("provider down"))],
    ["non-JSON reply", () => model.mockResolvedValue("I cannot help with that.")],
  ])("reports %s as unavailable rather than a content finding", async (_label, arrange) => {
    arrange();
    const result = await checkTopicalAuthority(urls, "client", "technology");
    expect(result).toMatchObject({
      status: "warn",
      message: "topical_authority_unavailable",
      diagnostic: { collection: "failed", reason: "provider-fallback" },
    });
  });
});
