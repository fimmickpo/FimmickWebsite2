import { beforeEach, describe, expect, it, vi } from "vitest";
import { isLimited } from "@/lib/rate-limit";
import { GeoScanError, runGeoScan } from "@/lib/v52/geo-scan/run";

vi.mock("@/lib/rate-limit", () => ({
  isLimited: vi.fn(),
}));

vi.mock("@/lib/v52/geo-scan/run", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/v52/geo-scan/run")>();
  return { ...actual, runGeoScan: vi.fn() };
});

import * as route from "@/app/api/geo-scan/route";

const OK_RESULT = {
  requestedUrl: "https://example.com/",
  url: "https://example.com",
  domain: "example.com",
  industry: "general_b2c",
  region: "global",
  score: 100,
  grade: "A+",
  accessDenied: false,
  assessed: 20,
  total: 20,
  buckets: {
    core: { earned: 45, max: 45 },
    extended: { earned: 30, max: 30 },
    geo: { earned: 25, max: 25 },
  },
  checks: {},
  fixes: [],
} as unknown as Awaited<ReturnType<typeof runGeoScan>>;

const runMock = vi.mocked(runGeoScan);
const limitMock = vi.mocked(isLimited);

const post = (body: BodyInit, headers: Record<string, string> = {}) =>
  route.POST(
    new Request("http://localhost/api/geo-scan", {
      method: "POST",
      body,
      headers: { "content-type": "application/json", ...headers },
    }),
  );

beforeEach(() => {
  runMock.mockReset();
  runMock.mockResolvedValue(OK_RESULT);
  limitMock.mockReset();
  limitMock.mockResolvedValue(false);
});

describe("POST /api/geo-scan", () => {
  it("validates, rate-limits and returns the scan result without caching", async () => {
    const response = await post(JSON.stringify({ url: "example.com" }), {
      "x-forwarded-for": "203.0.113.5, 10.0.0.1",
    });

    expect(response.status).toBe(200);
    expect(response.headers.get("cache-control")).toBe("no-store");
    expect(await response.json()).toEqual(OK_RESULT);
    expect(limitMock).toHaveBeenCalledWith("203.0.113.5", {
      windowMs: 600_000,
      max: 5,
      scope: "geo-scan",
    });
    expect(runMock).toHaveBeenCalledWith({
      url: "https://example.com/",
      industry: "general_b2c",
      region: "global",
    });
    expect(route.runtime).toBe("nodejs");
    expect(route.maxDuration).toBe(60);
  });

  it.each([
    ["malformed JSON", "{", "INVALID_BODY"],
    ["an array body", "[]", "INVALID_BODY"],
    ["a missing URL", "{}", "INVALID_INPUT"],
    ["a non-string URL", '{"url":42}', "INVALID_INPUT"],
    ["an invalid hostname", '{"url":"not-a-valid-url"}', "INVALID_INPUT"],
    ["an FTP URL", '{"url":"ftp://example.com"}', "INVALID_INPUT"],
    ["credentials", '{"url":"https://user:pass@example.com"}', "INVALID_INPUT"],
    ["loopback", '{"url":"http://127.0.0.1"}', "INVALID_INPUT"],
    ["invalid industry", '{"url":"https://example.com","industry":"space"}', "INVALID_INPUT"],
    ["invalid region", '{"url":"https://example.com","region":"MARS"}', "INVALID_INPUT"],
  ])("rejects %s before rate limiting or scanning", async (_label, body, error) => {
    const response = await post(body);
    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({ error });
    expect(limitMock).not.toHaveBeenCalled();
    expect(runMock).not.toHaveBeenCalled();
  });

  it("caps the JSON body at 16KB", async () => {
    const body = JSON.stringify({
      url: "https://example.com",
      padding: "x".repeat(17 * 1024),
    });
    const response = await post(body);
    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({ error: "INVALID_BODY" });
    expect(limitMock).not.toHaveBeenCalled();
    expect(runMock).not.toHaveBeenCalled();
  });

  it("allows five requests and rejects the sixth with 429", async () => {
    let count = 0;
    limitMock.mockImplementation(async (_key, options) => {
      count += 1;
      return count > options.max;
    });

    for (let index = 0; index < 5; index++) {
      expect((await post('{"url":"https://example.com"}')).status).toBe(200);
    }
    const denied = await post('{"url":"https://example.com"}');
    expect(denied.status).toBe(429);
    expect(await denied.json()).toEqual({ error: "RATE_LIMITED" });
    expect(runMock).toHaveBeenCalledTimes(5);
  });

  it.each([
    ["SCAN_UNREACHABLE", 422],
    ["SCAN_PAGE_UNAVAILABLE", 502],
    ["SCAN_UNAVAILABLE", 503],
  ] as const)("maps GeoScanError %s to HTTP %i", async (code, status) => {
    runMock.mockRejectedValueOnce(new GeoScanError(code, code));
    const response = await post('{"url":"https://example.com"}');
    expect(response.status).toBe(status);
    expect(await response.json()).toEqual({ error: code });
  });

  it("maps an unexpected scan error to 503 without leaking details", async () => {
    runMock.mockRejectedValueOnce(new Error("private infrastructure detail"));
    const response = await post('{"url":"https://example.com"}');
    expect(response.status).toBe(503);
    expect(await response.json()).toEqual({ error: "SCAN_UNAVAILABLE" });
  });

  it("returns 503 when the rate limiter itself fails", async () => {
    limitMock.mockRejectedValueOnce(new Error("rate store down"));
    const response = await post('{"url":"https://example.com"}');
    expect(response.status).toBe(503);
    expect(await response.json()).toEqual({ error: "SCAN_UNAVAILABLE" });
    expect(runMock).not.toHaveBeenCalled();
  });
});

describe("GET /api/geo-scan", () => {
  it("returns 405 with Allow: POST", () => {
    const response = route.GET();
    expect(response.status).toBe(405);
    expect(response.headers.get("allow")).toBe("POST");
  });
});
