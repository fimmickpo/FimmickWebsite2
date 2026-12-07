import { describe, expect, it } from "vitest";
import data from "@/content/v52/pages/services.json";
import { isServiceLanding } from "@/lib/v52/pages/services";

const pages = data as unknown as Record<string, Partial<Record<"en" | "zh-hant" | "zh-hans", unknown>>>;

describe("service landing layout", () => {
  it("draws every service page that has its own copy in the industry-page layout", () => {
    for (const slug of Object.keys(pages)) {
      expect(isServiceLanding(`services/${slug}`, "en"), slug).toBe(true);
      expect(isServiceLanding(`services/${slug}`, "zh-hant"), slug).toBe(true);
      expect(isServiceLanding(`services/${slug}`, "zh-hans"), slug).toBe(Boolean(pages[slug]["zh-hans"]));
    }
  });

  it("keeps the verbatim body where zh-Hans falls back to the English copy", () => {
    const fallback = Object.keys(pages).filter((slug) => !pages[slug]["zh-hans"]);
    expect(fallback.length).toBeGreaterThan(0);
    for (const slug of fallback) expect(isServiceLanding(`services/${slug}`, "zh-hans"), slug).toBe(false);
  });

  it("is off for pages that are not services", () => {
    expect(isServiceLanding(null, "en")).toBe(false);
    expect(isServiceLanding("products/geo", "en")).toBe(false);
    expect(isServiceLanding("services", "en")).toBe(false);
  });
});
