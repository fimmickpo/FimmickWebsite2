import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { checkBotAccess } from "@/lib/v52/geo-scan/checks/botAccess";
import { checkLlmsFullTxt } from "@/lib/v52/geo-scan/checks/llmsFullTxt";
import { checkLlmsTxt } from "@/lib/v52/geo-scan/checks/llmsTxt";
import { checkMcpCard } from "@/lib/v52/geo-scan/checks/mcpCard";
import { checkRobots } from "@/lib/v52/geo-scan/checks/robots";
import { checkSitemap } from "@/lib/v52/geo-scan/checks/sitemap";
import { createPublicUrlFetcher, type PublicUrlFetch } from "@/lib/v52/geo-scan/public-url";

beforeEach(() => {
  vi.stubGlobal(
    "fetch",
    vi.fn(() => {
      throw new Error("network checks must use the injected PublicUrlFetch");
    }),
  );
});

afterEach(() => {
  vi.unstubAllGlobals();
});

const urlset = (count = 10) =>
  `<urlset>${Array.from({ length: count }, (_, index) => `<url><loc>https://example.com/p/${index}</loc></url>`).join("")}</urlset>`;

describe("checkRobots", () => {
  it("passes explicit AI allow rules and reads only through the injected fetcher", async () => {
    const fetcher = vi
      .fn<PublicUrlFetch>()
      .mockResolvedValue(new Response("User-agent: GPTBot\nAllow: /\n", { status: 200 }));

    const result = await checkRobots("https://example.com", fetcher);

    expect(result).toMatchObject({ status: "pass", message: "robots_ai_allowed" });
    expect(fetcher).toHaveBeenCalledWith(
      "https://example.com/robots.txt",
      expect.objectContaining({ headers: expect.objectContaining({ "User-Agent": expect.any(String) }) }),
    );
  });

  it("distinguishes observed absence from a server failure", async () => {
    const notFound = vi
      .fn<PublicUrlFetch>()
      .mockResolvedValue(new Response("Not Found", { status: 404 }));
    expect(await checkRobots("https://example.com", notFound)).toEqual({
      status: "fail",
      message: "robots_not_found",
      diagnostic: { collection: "complete" },
    });

    const serverError = vi
      .fn<PublicUrlFetch>()
      .mockResolvedValue(new Response("error", { status: 500 }));
    expect(await checkRobots("https://example.com", serverError)).toEqual({
      status: "fail",
      message: "robots_not_found",
      diagnostic: { collection: "failed", reason: "fetch-failed" },
    });

    const rejected = vi.fn<PublicUrlFetch>().mockRejectedValue(new Error("network"));
    expect(await checkRobots("https://example.com", rejected)).toEqual({
      status: "fail",
      message: "robots_fetch_error",
      diagnostic: { collection: "failed", reason: "fetch-failed" },
    });
  });
});

describe("llms.txt checks", () => {
  it("parses llms.txt content and keeps 404 separate from transport errors", async () => {
    const ok = vi
      .fn<PublicUrlFetch>()
      .mockResolvedValue(new Response("# Guide\nAI guidance", { status: 200 }));
    expect(await checkLlmsTxt("https://example.com", ok)).toEqual({
      status: "pass",
      message: "llms_txt_found",
    });

    const missing = vi
      .fn<PublicUrlFetch>()
      .mockResolvedValue(new Response("missing", { status: 404 }));
    expect(await checkLlmsTxt("https://example.com", missing)).toEqual({
      status: "fail",
      message: "llms_txt_missing",
    });

    const failed = vi
      .fn<PublicUrlFetch>()
      .mockResolvedValue(new Response("error", { status: 503 }));
    expect(await checkLlmsTxt("https://example.com", failed)).toEqual({
      status: "fail",
      message: "llms_txt_fetch_error",
      diagnostic: { collection: "failed", reason: "fetch-failed" },
    });
  });

  it("parses rich llms.txt for c6 and marks outages unavailable", async () => {
    const rich =
      "# Example\n> Summary\n## Pages\n- [One](https://example.test/one)\n- [Two](https://example.test/two)\n- [Three](https://example.test/three)\n";
    const ok = vi
      .fn<PublicUrlFetch>()
      .mockResolvedValue(new Response(rich, { status: 200 }));
    expect(await checkLlmsFullTxt("https://example.test", ok)).toMatchObject({
      status: "pass",
      message: "llms_full_txt_rich",
      details: "3 URLs, 6 lines",
    });

    const missing = vi
      .fn<PublicUrlFetch>()
      .mockResolvedValue(new Response("missing", { status: 404 }));
    expect(await checkLlmsFullTxt("https://example.test", missing)).toEqual({
      status: "fail",
      message: "llms_full_txt_missing",
    });

    const rejected = vi.fn<PublicUrlFetch>().mockRejectedValue(new Error("network"));
    expect(await checkLlmsFullTxt("https://example.test", rejected)).toEqual({
      status: "fail",
      message: "llms_full_txt_fetch_error",
      diagnostic: { collection: "failed", reason: "fetch-failed" },
    });
  });
});

describe("checkSitemap", () => {
  it("uses a Sitemap directive from robots.txt", async () => {
    const fetcher = vi.fn<PublicUrlFetch>(async (input) => {
      const url = String(input);
      if (url.endsWith("/robots.txt")) {
        return new Response("Sitemap: https://example.com/custom-sitemap.xml", { status: 200 });
      }
      return new Response(urlset(10), { status: 200 });
    });

    const result = await checkSitemap("https://example.com", fetcher);
    expect(result).toMatchObject({ status: "pass", message: "sitemap_good", details: "10 URLs" });
    expect(fetcher).toHaveBeenCalledWith(
      "https://example.com/custom-sitemap.xml",
      expect.any(Object),
    );
  });

  it("falls back to /sitemap.xml and separates missing from failed", async () => {
    const fallback = vi.fn<PublicUrlFetch>(async (input) =>
      String(input).endsWith("/robots.txt")
        ? new Response("User-agent: *", { status: 200 })
        : new Response(urlset(10), { status: 200 }),
    );
    expect(await checkSitemap("https://example.com", fallback)).toMatchObject({
      status: "pass",
      message: "sitemap_good",
    });

    const missing = vi
      .fn<PublicUrlFetch>()
      .mockResolvedValue(new Response("missing", { status: 404 }));
    expect(await checkSitemap("https://example.com", missing)).toEqual({
      status: "fail",
      message: "sitemap_missing",
    });

    const failed = vi
      .fn<PublicUrlFetch>()
      .mockResolvedValue(new Response("error", { status: 500 }));
    expect(await checkSitemap("https://example.com", failed)).toEqual({
      status: "fail",
      message: "sitemap_fetch_error",
      diagnostic: { collection: "failed", reason: "fetch-failed" },
    });
  });
});

describe("checkBotAccess", () => {
  it("passes when all declared probes are reachable", async () => {
    const fetcher = vi.fn<PublicUrlFetch>(async () => new Response("ok", { status: 200 }));
    const result = await checkBotAccess("https://example.com", fetcher);
    expect(result).toMatchObject({ status: "pass", message: "bots_all_accessible" });
    expect(fetcher).toHaveBeenCalledTimes(3);
    expect(result.collectorAccess?.every((item) => item.probe === "reachable")).toBe(true);
  });

  it("fails when all bots are blocked and warns on partial blocking", async () => {
    const blocked = vi.fn<PublicUrlFetch>(async () => new Response("no", { status: 403 }));
    expect(await checkBotAccess("https://example.com", blocked)).toMatchObject({
      status: "fail",
      message: "bots_all_blocked",
    });

    let call = 0;
    const partial = vi.fn<PublicUrlFetch>(async () => {
      call += 1;
      return new Response(call === 1 ? "ok" : "no", { status: call === 1 ? 200 : 403 });
    });
    const result = await checkBotAccess("https://example.com", partial);
    expect(result).toMatchObject({ status: "warn", message: "bots_partially_blocked" });
    expect(result.details).toContain("ClaudeBot");
  });

  it("marks rejected probes as not measured rather than blocked", async () => {
    const fetcher = vi.fn<PublicUrlFetch>().mockRejectedValue(new Error("network"));
    const result = await checkBotAccess("https://example.com", fetcher);
    expect(result).toMatchObject({
      status: "fail",
      message: "bots_all_blocked",
      diagnostic: { collection: "failed", reason: "fetch-failed" },
    });
    expect(result.collectorAccess?.every((item) => item.probe === "not_measured")).toBe(true);
  });
});

describe("checkMcpCard", () => {
  const html = "<html><body><p>No card</p></body></html>";

  it("passes on the first well-known endpoint and probes in deterministic order", async () => {
    const passing = vi
      .fn<PublicUrlFetch>()
      .mockResolvedValueOnce(new Response("{}", { status: 200 }));
    expect(await checkMcpCard("https://example.com/en/", html, passing)).toEqual({
      status: "pass",
      message: "mcp_card_found",
      details: "/.well-known/mcp.json",
    });
    expect(passing).toHaveBeenCalledTimes(1);

    const notFound = vi
      .fn<PublicUrlFetch>()
      .mockResolvedValue(new Response("missing", { status: 404 }));
    await checkMcpCard("https://example.com/en/", html, notFound);
    expect(notFound.mock.calls.map(([url]) => String(url))).toEqual([
      "https://example.com/.well-known/mcp.json",
      "https://example.com/.well-known/ai.json",
      "https://example.com/.well-known/openai.json",
      "https://example.com/ai-plugin.json",
    ]);
  });

  it("warns on metadata-only hints and marks total fetch failure unavailable", async () => {
    const metaHtml = '<html><head><link rel="mcp" href="/mcp.json"></head></html>';
    const notFound = vi
      .fn<PublicUrlFetch>()
      .mockResolvedValue(new Response("missing", { status: 404 }));
    expect(await checkMcpCard("https://example.com", metaHtml, notFound)).toEqual({
      status: "warn",
      message: "mcp_card_meta_only",
    });

    const rejected = vi.fn<PublicUrlFetch>().mockRejectedValue(new Error("network"));
    expect(await checkMcpCard("https://example.com", html, rejected)).toEqual({
      status: "fail",
      message: "mcp_card_missing",
      diagnostic: { collection: "failed", reason: "fetch-failed" },
    });
  });

  it("refuses a link-local metadata host through the real SSRF fetcher", async () => {
    const fetchImpl = vi.fn<PublicUrlFetch>();
    const fetcher = createPublicUrlFetcher({
      lookup: async () => [{ address: "169.254.169.254", family: 4 }],
      fetchImpl,
    });
    const result = await checkMcpCard("https://metadata.example", html, fetcher);
    expect(result).toMatchObject({
      status: "fail",
      message: "mcp_card_missing",
      diagnostic: { collection: "failed", reason: "fetch-failed" },
    });
    expect(fetchImpl).not.toHaveBeenCalled();
  });
});
