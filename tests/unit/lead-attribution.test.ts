import { describe, expect, it } from "vitest";
import {
  ctaMatchesFunnel,
  parseLanding,
  parseLeadAttribution,
  safeLandingPath,
  safeUtmValue,
} from "@/lib/lead-attribution";

describe("lead attribution validation", () => {
  it("keeps only allowlisted UTM IDs from the landing URL", () => {
    expect(
      parseLanding(
        "/en/products/geo",
        "?utm_source=Newsletter&utm_medium=email&utm_campaign=geo_launch&utm_content=private%40example.com&utm_term=free%20text&ref=secret&utm_extra=ignored",
      ),
    ).toEqual({
      landingPath: "/en/products/geo",
      utmSource: "newsletter",
      utmMedium: "email",
      utmCampaign: "geo_launch",
      utmContent: "",
      utmTerm: "",
    });
  });

  it("bounds UTM values and rejects non-ID text", () => {
    expect(safeUtmValue("Spring_Sale-2026")).toBe("spring_sale-2026");
    expect(safeUtmValue("a".repeat(40))).toBe("a".repeat(40));
    expect(safeUtmValue("a".repeat(41))).toBe("");
    expect(safeUtmValue("https://example.com")).toBe("");
    expect(safeUtmValue("email@example.com")).toBe("");
    expect(safeUtmValue("free text")).toBe("");
    expect(safeUtmValue("第一名")).toBe("");
  });

  it("accepts only locale-prefixed site paths without query, hash or userinfo", () => {
    expect(safeLandingPath("/en/products/geo")).toBe("/en/products/geo");
    expect(safeLandingPath("/zh-hant")).toBe("/zh-hant");
    expect(safeLandingPath("/en/products/geo?utm_source=x")).toBe("");
    expect(safeLandingPath("/en/products/geo#book")).toBe("");
    expect(safeLandingPath("/en/user%40example.com")).toBe("");
    expect(safeLandingPath("https://www.fimmick.com/en")).toBe("");
    expect(safeLandingPath("/fr/products/geo")).toBe("");
    expect(safeLandingPath(`/en/${"a".repeat(100)}`)).toBe("");
  });

  it("matches the CTA origin only to its own funnel", () => {
    expect(ctaMatchesFunnel("scan", "scan")).toBe(true);
    expect(ctaMatchesFunnel("book", "scan")).toBe(false);
    expect(ctaMatchesFunnel("book", "call")).toBe(true);
    expect(ctaMatchesFunnel("contact", "call")).toBe(true);
    expect(ctaMatchesFunnel("scan", "call")).toBe(false);
  });

  it("normalises a same-funnel origin and drops cross-funnel or unsafe values", () => {
    const fields = {
      origin_cta: "scan",
      origin_placement: "hero",
      origin_path: "/en/products/geo",
      origin_intent: "audit",
      landing_path: "/en/products/geo",
      utm_source: "Newsletter",
      utm_medium: "email",
      utm_campaign: "geo_launch",
      utm_content: "private@example.com",
      utm_term: "free text",
    };
    expect(parseLeadAttribution(fields, "scan")).toEqual({
      originCta: "scan",
      originPlacement: "hero",
      originPath: "/en/products/geo",
      originIntent: "transformation",
      landingPath: "/en/products/geo",
      utmSource: "newsletter",
      utmMedium: "email",
      utmCampaign: "geo_launch",
      utmContent: "",
      utmTerm: "",
    });
    expect(parseLeadAttribution(fields, "call")).toEqual({
      originCta: "",
      originPlacement: "",
      originPath: "",
      originIntent: "",
      landingPath: "/en/products/geo",
      utmSource: "newsletter",
      utmMedium: "email",
      utmCampaign: "geo_launch",
      utmContent: "",
      utmTerm: "",
    });
    expect(parseLeadAttribution({ ...fields, origin_placement: "Hero!", origin_path: "https://example.com", origin_intent: "secret" }, "scan")).toMatchObject({
      originCta: "scan",
      originPlacement: "",
      originPath: "",
      originIntent: "",
    });
  });
});
