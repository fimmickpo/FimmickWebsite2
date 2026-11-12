import { afterEach, describe, expect, it, vi } from "vitest";
import robots from "@/app/robots";

// Release runbook R2 (12 Nov 2026): robots.txt follows SITE_ENV only, like the pages' noindex.
describe("robots.txt", () => {
  afterEach(() => vi.unstubAllEnvs());

  it("allows crawling only when SITE_ENV=production", () => {
    vi.stubEnv("SITE_ENV", "production");
    const rules = [robots().rules].flat();
    expect(rules.every((r) => r.allow === "/")).toBe(true);
    expect(rules.flatMap((r) => [r.disallow].flat())).toEqual(["/api/", "/api/"]);
  });

  it("disallows everything on a Vercel production deployment without SITE_ENV", () => {
    vi.stubEnv("SITE_ENV", "");
    vi.stubEnv("VERCEL_ENV", "production");
    expect(robots().rules).toEqual({ userAgent: "*", disallow: "/" });
  });

  it("disallows everything on review and local builds", () => {
    for (const value of ["", "review", "development"]) {
      vi.stubEnv("SITE_ENV", value);
      expect(robots().rules, value).toEqual({ userAgent: "*", disallow: "/" });
    }
  });
});
