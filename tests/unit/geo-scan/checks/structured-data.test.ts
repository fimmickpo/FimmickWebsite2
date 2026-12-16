import { describe, expect, it } from "vitest";
import { analyzeStructuredData } from "@/lib/v52/geo-scan/checks/structuredData";

describe("analyzeStructuredData", () => {
  it("passes when JSON-LD blocks are present", () => {
    const html =
      '<script type="application/ld+json">{"@type":"WebSite"}</script><script type="application/ld+json">{"@type":"Organization"}</script>';
    expect(analyzeStructuredData(html)).toEqual({
      status: "pass",
      message: "structured_data_found",
      details: "2 block(s)",
    });
  });

  it("warns when only microdata is present", () => {
    expect(
      analyzeStructuredData('<div itemtype="https://schema.org/Product" itemscope>test</div>'),
    ).toEqual({ status: "warn", message: "structured_data_microdata_only" });
  });

  it("fails when no structured data is present", () => {
    expect(analyzeStructuredData("<html><body><p>Hello</p></body></html>")).toEqual({
      status: "fail",
      message: "structured_data_missing",
    });
  });
});
