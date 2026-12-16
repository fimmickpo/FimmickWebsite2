import { describe, expect, it } from "vitest";
import { analyzeSitemapXml } from "@/lib/v52/geo-scan/checks/sitemap";

describe("analyzeSitemapXml", () => {
  it("passes at 10 or more URLs", () => {
    const xml = `<urlset>${Array.from({ length: 10 }, (_, index) => `<url><loc>https://example.com/${index}</loc></url>`).join("")}</urlset>`;
    expect(analyzeSitemapXml(xml)).toEqual({
      status: "pass",
      message: "sitemap_good",
      details: "10 URLs",
    });
  });

  it("counts sitemap-index child entries as URLs", () => {
    const xml = `<sitemapindex>${Array.from({ length: 10 }, (_, index) => `<sitemap><loc>https://example.com/sitemap-${index}.xml</loc></sitemap>`).join("")}</sitemapindex>`;
    expect(analyzeSitemapXml(xml)).toEqual({
      status: "pass",
      message: "sitemap_good",
      details: "10 URLs",
    });
  });

  it("warns on sparse sitemaps and fails on empty documents", () => {
    expect(
      analyzeSitemapXml("<urlset><url><loc>https://example.com/a</loc></url></urlset>"),
    ).toEqual({ status: "warn", message: "sitemap_sparse", details: "1 URLs" });
    expect(analyzeSitemapXml("<urlset></urlset>")).toEqual({
      status: "fail",
      message: "sitemap_missing",
    });
  });
});
