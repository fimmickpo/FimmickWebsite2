import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { normaliseWebsite, parseScanLead } from "@/lib/lead";
import { locales } from "@/lib/i18n";
import { publishedMain } from "../helpers/published";

const valid = {
  locale: "en",
  name: "Chan Tai Man",
  email: "Tai.Man@Example.com",
  company: "Example Ltd",
  website: "example.com",
  industry: "property",
  source: "search",
  consent_contact: "on",
};

describe("parseScanLead", () => {
  it("accepts a complete request and normalises email and website", () => {
    const result = parseScanLead(valid);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.spam).toBe(false);
    expect(result.lead).toMatchObject({ email: "tai.man@example.com", website: "https://example.com/", referredByPartner: false, consentUpdates: false, consentContact: true });
  });

  it("accepts optional qualification IDs and rejects unknown values", () => {
    expect(parseScanLead({ ...valid, company_size: "51-200", timeline: "within-3-months" })).toMatchObject({
      ok: true,
      lead: { companySize: "51-200", timeline: "within-3-months" },
    });
    expect(parseScanLead({ ...valid, company_size: "999", timeline: "next week" })).toEqual({
      ok: false,
      errors: ["companySize", "timeline"],
    });
    expect(parseScanLead(valid)).toMatchObject({ ok: true, lead: { companySize: "", timeline: "" } });
  });

  it("names every missing or invalid field", () => {
    const result = parseScanLead({ locale: "fr", email: "nope", website: "javascript:alert(1)", industry: "x", source: "", phone: "abc" });
    expect(result).toEqual({ ok: false, errors: ["locale", "name", "email", "company", "website", "industry", "source", "phone", "consentContact"] });
  });

  it("requires the contact consent", () => {
    const rest: Record<string, string> = { ...valid };
    delete rest.consent_contact;
    expect(parseScanLead(rest)).toEqual({ ok: false, errors: ["consentContact"] });
  });

  it("strips control characters and flags the honeypot", () => {
    const result = parseScanLead({ ...valid, name: "A\r\nB", company_website: "http://spam.example" });
    expect(result.ok && result.lead.name).toBe("A B");
    expect(result.ok && result.spam).toBe(true);
  });

  it("only allows http(s) websites with a real host", () => {
    expect(normaliseWebsite("https://www.fimmick.com/en")).toBe("https://www.fimmick.com/en");
    expect(normaliseWebsite("ftp://example.com")).toBeNull();
    expect(normaliseWebsite("localhost")).toBeNull();
    expect(normaliseWebsite("https://user:pw@example.com")).toBeNull();
  });
});

describe("POST /api/scan", () => {
  const fetchMock = vi.fn();
  let ip = 0;
  const post = async (body: Record<string, string>, accept = "application/json") => {
    const { POST } = await import("@/app/api/scan/route");
    ip += 1;
    return POST(
      new Request("https://www.fimmick.com/api/scan", {
        method: "POST",
        headers: { "content-type": "application/x-www-form-urlencoded", accept, "x-real-ip": `10.0.0.${ip}` },
        body: new URLSearchParams(body).toString(),
      }),
    );
  };

  beforeEach(() => {
    vi.stubGlobal("fetch", fetchMock);
    vi.stubEnv("LEAD_WEBHOOK_URL", "https://hooks.example.test/lead");
    vi.stubEnv("LEAD_WEBHOOK_TOKEN", "t0ken");
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    fetchMock.mockReset();
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  it("forwards a valid request to the webhook and answers ok", async () => {
    fetchMock.mockResolvedValue(new Response("{}", { status: 200 }));
    const res = await post(valid);
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: true, delivered: true });
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe("https://hooks.example.test/lead");
    expect(init.headers.authorization).toBe("Bearer t0ken");
    expect(JSON.parse(init.body)).toMatchObject({
      type: "scan_call_request",
      page: "/en/scan",
      email: "tai.man@example.com",
      consentContact: true,
      originCta: "",
      landingPath: "",
      utmSource: "",
      companySize: "",
      timeline: "",
    });
  });

  it("forwards validated scan attribution and drops free text", async () => {
    fetchMock.mockResolvedValue(new Response("{}", { status: 200 }));
    const res = await post({
      ...valid,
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
      company_size: "51-200",
      timeline: "within-3-months",
    });
    expect(res.status).toBe(200);
    expect(JSON.parse(fetchMock.mock.calls[0][1].body)).toMatchObject({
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
      companySize: "51-200",
      timeline: "within-3-months",
    });
  });

  it("drops a booking origin sent to the scan handler", async () => {
    fetchMock.mockResolvedValue(new Response("{}", { status: 200 }));
    const res = await post({
      ...valid,
      origin_cta: "book",
      origin_placement: "hero",
      origin_path: "/en/products/geo",
      origin_intent: "demo",
      landing_path: "/en/scan",
      utm_source: "search",
    });
    expect(res.status).toBe(200);
    expect(JSON.parse(fetchMock.mock.calls[0][1].body)).toMatchObject({
      originCta: "",
      originPlacement: "",
      originPath: "",
      originIntent: "",
      landingPath: "/en/scan",
      utmSource: "search",
    });
  });

  it("rejects an invalid request with the field list and sends nothing", async () => {
    const res = await post({ ...valid, email: "x" });
    expect(res.status).toBe(422);
    expect(await res.json()).toEqual({ ok: false, error: "invalid", fields: ["email"] });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("never reports success when no webhook is configured", async () => {
    vi.stubEnv("LEAD_WEBHOOK_URL", "");
    const res = await post(valid);
    expect(res.status).toBe(503);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("reports a webhook failure", async () => {
    fetchMock.mockResolvedValue(new Response("no", { status: 500 }));
    expect((await post(valid)).status).toBe(502);
  });

  it("answers a honeypot submission like a person but sends nothing", async () => {
    const res = await post({ ...valid, company_website: "x" });
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: true, delivered: false });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("redirects a no-JavaScript post back to the page's status message", async () => {
    fetchMock.mockResolvedValue(new Response("{}", { status: 200 }));
    const ok = await post({ ...valid, locale: "zh-hant" }, "text/html");
    expect(ok.status).toBe(303);
    expect(ok.headers.get("location")).toBe("/zh-hant/scan#lead-sent");
    const bad = await post({ ...valid, locale: "zh-hans", email: "" }, "text/html");
    expect(bad.headers.get("location")).toBe("/zh-hans/scan#lead-error");
  });

  it("rate-limits one client", async () => {
    const { POST } = await import("@/app/api/scan/route");
    fetchMock.mockResolvedValue(new Response("{}", { status: 200 }));
    const send = () =>
      POST(new Request("https://www.fimmick.com/api/scan", { method: "POST", headers: { "content-type": "application/json", accept: "application/json", "x-real-ip": "192.0.2.1" }, body: JSON.stringify(valid) }));
    const statuses = [];
    for (let i = 0; i < 6; i += 1) statuses.push((await send()).status);
    expect(statuses).toEqual([200, 200, 200, 200, 200, 429]);
  });
});

describe("scan form markup", () => {
  // Attribute names are matched case-insensitively: React writes autoComplete, browsers read both alike.
  it.each(locales)("%s posts to /api/scan with named, autocompleting fields (ScanLeadForm)", (locale) => {
    const main = publishedMain(locale, "scan");
    const form = main.match(/<form[^>]*id="scan-lead"[^>]*>/)?.[0] ?? "";
    for (const attr of ['action="/api/scan"', 'method="post"', 'data-lead-form="scan"']) expect(form).toContain(attr);
    expect(main).toContain(`name="locale" value="${locale}"`);
    for (const [name, token] of [["name", "name"], ["email", "email"], ["company", "organization"], ["website", "url"], ["phone", "tel"]]) {
      expect(main).toContain(`name="${name}"`);
      expect(main).toMatch(new RegExp(`autocomplete="${token}"`, "i"));
    }
    expect(main.match(/<input[^>]*name="consent_contact"[^>]*>/)?.[0]).toContain('required=""');
    expect(main).toContain('id="lead-sent"');
    expect(main).toContain('id="lead-error"');
    expect(main).not.toMatch(/<form[^>]*data-static|onsubmit="return false"/);
    for (const name of ["company_size", "timeline"]) {
      const select = main.match(new RegExp(`<select[^>]*name="${name}"[^>]*>`))?.[0] ?? "";
      expect(select, `${locale} ${name}`).not.toBe("");
      expect(select, `${locale} ${name} is optional`).not.toContain("required");
    }
  });

});
