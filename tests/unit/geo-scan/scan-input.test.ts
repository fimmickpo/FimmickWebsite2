import { describe, expect, it } from "vitest";
import {
  SCAN_REGIONS,
  isScannableHost,
  normalizeScanUrl,
  readScanRegion,
} from "@/lib/v52/geo-scan/scan-input";

describe("normalizeScanUrl", () => {
  it("adds https when no scheme is present", () => {
    expect(normalizeScanUrl(" example.com/path?q=1#top ")).toBe(
      "https://example.com/path?q=1#top",
    );
  });

  it("preserves valid http and https URLs", () => {
    expect(normalizeScanUrl("http://example.com")).toBe("http://example.com/");
    expect(normalizeScanUrl("https://sub.example.com/a")).toBe("https://sub.example.com/a");
  });

  it.each([
    ["", "empty_url"],
    ["ftp://example.com", "invalid_protocol"],
    ["file:///etc/passwd", "invalid_protocol"],
    ["https://user:pass@example.com", "invalid_credentials"],
    ["https://example.com@user:pass@example.com", "invalid_credentials"],
    ["localhost", "invalid_hostname"],
    ["https://example.local/page", "invalid_hostname"],
    ["https://intranet/page", "invalid_hostname"],
  ])("rejects %s with %s", (input, code) => {
    expect(() => normalizeScanUrl(input)).toThrow(code);
  });
});

describe("isScannableHost", () => {
  it.each(["example.com", "sub.example.co.uk", "example.com.", "127.0.0.1", "[::1]"])(
    "accepts %s",
    (host) => {
      expect(isScannableHost(host)).toBe(true);
    },
  );

  it.each(["", "not-a-valid-url", "example.c", "example.123", ".com", "example..com"])(
    "rejects %s",
    (host) => {
      expect(isScannableHost(host)).toBe(false);
    },
  );
});

describe("scan regions", () => {
  it("accepts the documented region codes only", () => {
    expect(SCAN_REGIONS).toHaveLength(11);
    for (const region of SCAN_REGIONS) expect(readScanRegion(region)).toBe(region);
    expect(readScanRegion("hk")).toBeNull();
    expect(readScanRegion("")).toBeNull();
    expect(readScanRegion(42)).toBeNull();
  });
});
