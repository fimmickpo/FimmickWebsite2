import { afterEach, describe, expect, it, vi } from "vitest";
import { POST } from "@/app/api/csp-report/route";

const post = (body: string, type = "application/csp-report") => POST(new Request("https://www.fimmick.com/api/csp-report", { method: "POST", headers: { "content-type": type }, body }));

describe("POST /api/csp-report", () => {
  afterEach(() => vi.restoreAllMocks());

  it("logs one line per report-uri report and answers 204", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    const res = await post(JSON.stringify({ "csp-report": { "document-uri": "https://www.fimmick.com/en", "effective-directive": "script-src-elem", "blocked-uri": "https://evil.example/x.js", disposition: "report" } }));
    expect(res.status).toBe(204);
    expect(warn).toHaveBeenCalledWith('csp-report {"document":"https://www.fimmick.com/en","directive":"script-src-elem","blocked":"https://evil.example/x.js","disposition":"report"}');
  });

  it("reads Reporting API batches and caps how many it logs", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    const batch = Array.from({ length: 15 }, () => ({ type: "csp-violation", body: { documentURL: "https://www.fimmick.com/zh-hant", effectiveDirective: "img-src", blockedURL: "data", disposition: "report" } }));
    expect((await post(JSON.stringify(batch), "application/reports+json")).status).toBe(204);
    expect(warn).toHaveBeenCalledTimes(10);
  });

  it("rejects bodies that are not JSON or too large", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => undefined);
    expect((await post("not json")).status).toBe(400);
    expect((await post("x".repeat(20 * 1024))).status).toBe(413);
  });
});
