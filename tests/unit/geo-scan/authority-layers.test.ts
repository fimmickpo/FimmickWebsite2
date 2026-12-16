import { beforeEach, describe, expect, it, vi } from "vitest";
import { computeAuthority, getTier } from "@/lib/v52/geo-scan/authority/aggregator";
import { clearAuthorityCache } from "@/lib/v52/geo-scan/authority/cache";
import { scoreLayer1 } from "@/lib/v52/geo-scan/authority/layer1-tld";
import { scoreLayer2 } from "@/lib/v52/geo-scan/authority/layer2-signals";
import { scoreLayer3 } from "@/lib/v52/geo-scan/authority/layer3-industry";
import { scoreLayer4 } from "@/lib/v52/geo-scan/authority/layer4-regional";
import type { PublicUrlFetch } from "@/lib/v52/geo-scan/public-url";

type ProviderFetch = (
  input: string | URL | Request,
  init?: RequestInit,
) => Promise<Response>;

const providerFetch = vi.fn<ProviderFetch>();
const fetchPublic = vi.fn<PublicUrlFetch>();
const httpsFetch = vi.fn<PublicUrlFetch>();
const deps = { providerFetch, fetchPublic, httpsFetch };

beforeEach(() => {
  clearAuthorityCache();
  providerFetch.mockReset();
  fetchPublic.mockReset();
  httpsFetch.mockReset();
});

describe("Layer 1 TLD scoring", () => {
  it("scores government, academic, organization and commercial suffixes", () => {
    expect(scoreLayer1("nih.gov").baseScore).toBe(10);
    expect(scoreLayer1("army.mil").baseScore).toBe(10);
    expect(scoreLayer1("mit.edu").baseScore).toBe(9);
    expect(scoreLayer1("hkma.gov.hk").baseScore).toBe(9);
    expect(scoreLayer1("wikipedia.org").baseScore).toBe(6);
    expect(scoreLayer1("bloomberg.com").baseScore).toBe(3);
    expect(scoreLayer1("example.xyz").baseScore).toBe(2);
    expect(() => scoreLayer1("localhost")).not.toThrow();
  });
});

describe("Layer 2 external signals", () => {
  it("aggregates provider and site signals within a 10-point cap", async () => {
    providerFetch
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ title: "Bloomberg" }), { status: 200 }),
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ ranks: [{ rank: 500 }] }), { status: 200 }),
      );
    fetchPublic.mockResolvedValue(new Response("ok", { status: 200 }));
    httpsFetch.mockResolvedValue(
      new Response('<a rel="author" href="/team">Editor</a>', { status: 200 }),
    );

    const result = await scoreLayer2("bloomberg.com", deps);

    expect(result.signalScore).toBeCloseTo(6.75, 10);
    expect(result.signals).toMatchObject({
      wikipediaPresence: true,
      trancoRank: 500,
      httpsEnforced: true,
      hasAboutPage: true,
      hasEditorialPolicy: true,
      hasAuthorBylines: true,
    });
  });

  it("returns zero and does not throw when every signal source fails", async () => {
    providerFetch.mockRejectedValue(new Error("provider down"));
    fetchPublic.mockRejectedValue(new Error("no site"));
    httpsFetch.mockRejectedValue(new Error("no https"));

    const result = await scoreLayer2("unknown.example", deps);
    expect(result.signalScore).toBe(0);
    expect(result.signals.wikipediaPresence).toBe(false);
    expect(result.signals.httpsEnforced).toBe(false);
  });

  it("marks HTTPS without inventing author bylines", async () => {
    providerFetch.mockResolvedValue(new Response("Not Found", { status: 404 }));
    fetchPublic.mockResolvedValue(new Response("Not Found", { status: 404 }));
    httpsFetch.mockResolvedValue(new Response("<p>No byline</p>", { status: 200 }));

    const result = await scoreLayer2("example.com", deps);
    expect(result.signalScore).toBe(0.5);
    expect(result.signals.httpsEnforced).toBe(true);
    expect(result.signals.hasAuthorBylines).toBe(false);
  });
});

describe("Layer 3 industry packs", () => {
  it("scores known domains by industry and caps adjusted scores", () => {
    const finance = scoreLayer3("bloomberg.com", "finance");
    expect(finance).toMatchObject({ tier: "tier1", score: 10, multiplier: 1.5, adjustedScore: 10 });
    expect(scoreLayer3("nih.gov", "medical").tier).toBe("tier1");
    expect(scoreLayer3("bloomberg.com", "medical").tier).toBe("other");
    expect(scoreLayer3("random-site.com", "technology").tier).toBe("other");
    expect(scoreLayer3("mayoclinic.org", "medical").adjustedScore).toBe(10);
  });
});

describe("Layer 4 regional packs", () => {
  it("scores known local domains and exact boundaries", () => {
    expect(scoreLayer4("scmp.com", "HK")).toEqual({ score: 7, tier: "tier2" });
    expect(scoreLayer4("hkma.gov.hk", "HK").tier).toBe("tier1");
    expect(scoreLayer4("unknown-xyz.com", "HK")).toEqual({ score: 0, tier: "other" });
    expect(scoreLayer4("nytimes.com", "US").tier).toBe("tier2");
    expect(scoreLayer4("whitehouse.gov", "US").tier).toBe("tier1");
    expect(scoreLayer4("cna.com.tw", "TW").tier).toBe("tier2");
    expect(scoreLayer4("straitstimes.com", "SG").tier).toBe("tier2");
  });
});

describe("authority aggregator", () => {
  const noSignals = () => {
    providerFetch.mockResolvedValue(new Response("Not Found", { status: 404 }));
    fetchPublic.mockResolvedValue(new Response("Not Found", { status: 404 }));
    httpsFetch.mockRejectedValue(new Error("no https"));
  };

  it("combines the layers into a bounded score and includes all breakdowns", async () => {
    noSignals();
    const result = await computeAuthority("example.com", "technology", "global", null, deps);

    expect(result.finalScore).toBeGreaterThanOrEqual(0);
    expect(result.finalScore).toBeLessThanOrEqual(10);
    expect(result).toHaveProperty("layer1_tld");
    expect(result).toHaveProperty("layer2_signals");
    expect(result).toHaveProperty("layer3_industry");
    expect(result).toHaveProperty("layer4_regional");
    expect(["tier1", "tier2", "tier3", "other"]).toContain(result.tier);
  });

  it("scores a high-authority government domain above an unknown domain", async () => {
    noSignals();
    const high = await computeAuthority("nih.gov", "medical", "US", null, deps);
    const low = await computeAuthority("random-site-xyz.com", "medical", "US", null, deps);
    expect(high.finalScore).toBeGreaterThan(low.finalScore);
  });

  it("applies a dynamic boost and returns the tier", async () => {
    noSignals();
    const withBoost = await computeAuthority(
      "boosted.example",
      "technology",
      "global",
      3,
      deps,
    );
    clearAuthorityCache();
    noSignals();
    const withoutBoost = await computeAuthority(
      "boosted.example",
      "technology",
      "global",
      0,
      deps,
    );
    expect(withBoost.finalScore).toBeGreaterThanOrEqual(withoutBoost.finalScore);
    expect(withBoost.layer5_dynamic?.dynamicBoost).toBe(3);
    clearAuthorityCache();
    noSignals();
    expect(await getTier("nih.gov", "medical", "US", deps)).toBe("tier3");
  });
});
