import { describe, expect, it } from "vitest";
import {
  DEFAULT_INDUSTRY,
  DEFAULT_REGION,
  INDUSTRY_CODES,
  readIndustry,
  resolveScanContext,
} from "@/lib/v52/geo-scan/context";

describe("scan context", () => {
  it("lists every supported industry code", () => {
    expect(INDUSTRY_CODES).toHaveLength(13);
    expect(new Set(INDUSTRY_CODES).size).toBe(13);
  });

  it("accepts current codes and legacy labels", () => {
    expect(readIndustry("technology")).toBe("technology");
    expect(readIndustry("Technology")).toBe("technology");
    expect(readIndustry("Finance & Banking")).toBe("finance");
    expect(readIndustry("Other")).toBe("general_b2c");
  });

  it.each([undefined, null, 42, "", "unknown", "Technology "])(
    "rejects unsupported industry %s",
    (value) => {
      expect(readIndustry(value)).toBeNull();
    },
  );

  it("applies the confirmed general B2C / global defaults only when absent", () => {
    expect(resolveScanContext({})).toEqual({ industry: "general_b2c", region: "global" });
    expect(resolveScanContext({ industry: "", region: "" })).toEqual({
      industry: "general_b2c",
      region: "global",
    });
    expect(resolveScanContext({ industry: "technology", region: "HK" })).toEqual({
      industry: "technology",
      region: "HK",
    });
    expect(DEFAULT_INDUSTRY).toBe("general_b2c");
    expect(DEFAULT_REGION).toBe("global");
  });

  it("rejects invalid explicit context values", () => {
    expect(resolveScanContext({ industry: "space" })).toBeNull();
    expect(resolveScanContext({ region: "MARS" })).toBeNull();
  });
});
