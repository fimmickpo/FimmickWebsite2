import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { rewriteBookingLinks } from "@/lib/v52/booking";
import { COMPANY_SIZES, TIMELINES, parseCallLead } from "@/lib/lead";
import { NEW_QUALIFICATION_COPY_FOR_APPROVAL, qualificationFormCopy } from "@/lib/v52/qualification";
import { presentPublicHtml } from "@/lib/v52/public-surface";
import { v52Catalog } from "@/lib/v52/catalog";
import { locales } from "@/lib/i18n";
import { publishedChrome, publishedMain } from "../helpers/published";

describe("T2A.3 qualification copy", () => {
  it.each(locales)("%s options match the API allowlists", (locale) => {
    const copy = qualificationFormCopy(locale);
    expect(copy.companySizes.map(([value]) => value)).toEqual([...COMPANY_SIZES]);
    expect(copy.timelines.map(([value]) => value)).toEqual([...TIMELINES]);
  });

  it.each(locales)("%s labels every option", (locale) => {
    const copy = qualificationFormCopy(locale);
    expect(copy.companySize).not.toBe("");
    expect(copy.timeline).not.toBe("");
    for (const [, label] of [...copy.companySizes, ...copy.timelines]) expect(label).not.toBe("");
  });

  it("contains no exclamation-mark slogan copy", () => {
    for (const byLocale of Object.values(NEW_QUALIFICATION_COPY_FOR_APPROVAL)) {
      for (const text of Object.values(byLocale)) {
        const values = typeof text === "string" ? [text] : text.flat();
        for (const value of values) expect(value).not.toMatch(/[!！]/);
      }
    }
  });
});

describe("booking links (fix 2)", () => {
  it("points only the booking label at the form; email links stay mailto", () => {
    const html =
      '<a class="btn btn-primary" href="mailto:business@fimmick.com">Book a 20-minute consultation<svg aria-hidden="true"></svg></a>' +
      '<a class="link-arrow" href="mailto:business@fimmick.com">business@fimmick.com</a>' +
      '<a class="btn" href="mailto:business@fimmick.com">Email us about partnerships</a>';
    const out = rewriteBookingLinks(html, "zh-hant");
    expect(out).toContain('href="/zh-hant/contact#book">Book a 20-minute consultation<svg');
    expect(out.match(/mailto:/g)?.length).toBe(2);
  });

  it.each(locales)("no %s page or chrome keeps a mailto: booking button", (locale) => {
    const cat = v52Catalog();
    const sources = [publishedChrome(locale).header, publishedChrome(locale).footer, ...Object.keys(cat.pages).map((id) => publishedMain(locale, id))];
    const left = sources.flatMap((html) => [...presentPublicHtml(html, locale).matchAll(/<a\b[^>]*href="mailto:[^"]*"[^>]*>([\s\S]*?)<\/a>/g)].map((m) => m[1].replace(/<[^>]+>/g, "").trim()));
    expect(left.filter((text) => /Book a 20-minute consultation|Book a 20-minute call|預約 20 分鐘諮詢|预约 20 分钟咨询/.test(text))).toEqual([]);
  });
});

describe("contact booking form", () => {
  // Attribute names are matched case-insensitively: React writes autoComplete, browsers read both alike.
  it.each(locales)("%s publishes the request form posting to /api/contact (BookingForm)", (locale) => {
    const page = publishedMain(locale, "contact");
    const form = page.match(/<form[^>]*id="book"[^>]*>/)?.[0] ?? "";
    for (const attr of ['action="/api/contact"', 'method="post"', 'data-lead-form="call"', 'data-status="book"']) expect(form).toContain(attr);
    const input = (name: string) => page.match(new RegExp(`<input[^>]*name="${name}"[^>]*>`))?.[0] ?? "";
    for (const [name, token] of [["name", "name"], ["email", "email"], ["company", "organization"], ["phone", "tel"]]) expect(input(name)).toMatch(new RegExp(`autocomplete="${token}"`, "i"));
    expect(input("consent_contact")).toContain('required=""');
    expect(page).toContain('id="book-sent"');
    for (const name of ["company_size", "timeline"]) {
      const select = page.match(new RegExp(`<select[^>]*name="${name}"[^>]*>`))?.[0] ?? "";
      expect(select, `${locale} ${name}`).not.toBe("");
      expect(select, `${locale} ${name} is optional`).not.toContain("required");
    }
    expect(page).toContain("09:00");
    expect(page).toContain('href="tel:+85236225388"');
    expect(page).toContain('<a class="link-arrow" href="mailto:business@fimmick.com">business@fimmick.com</a>');
    expect(page).not.toContain('data-static="true" id="call"');
  });
});

describe("parseCallLead", () => {
  const valid = { locale: "en", name: "A B", email: "a@example.com", company: "X", consent_contact: "on" };
  it("accepts the required fields only", () => {
    const r = parseCallLead(valid);
    expect(r.ok && r.lead).toMatchObject({ preferredTime: "", message: "", phone: "", companySize: "", timeline: "", consentContact: true });
  });
  it("accepts optional qualification IDs and rejects unknown values", () => {
    expect(parseCallLead({ ...valid, company_size: "201-1000", timeline: "within-6-months" })).toMatchObject({
      ok: true,
      lead: { companySize: "201-1000", timeline: "within-6-months" },
    });
    expect(parseCallLead({ ...valid, company_size: "huge", timeline: "asap" })).toEqual({
      ok: false,
      errors: ["companySize", "timeline"],
    });
  });
  it("drops a scan origin from the call form", () => {
    const r = parseCallLead({ ...valid, origin_cta: "scan", origin_placement: "hero", origin_path: "/en/scan", origin_intent: "general" });
    expect(r.ok && r.lead).toMatchObject({ originCta: "", originPlacement: "", originPath: "", originIntent: "" });
  });
  it("names invalid fields", () => {
    expect(parseCallLead({ locale: "en", email: "x", preferred_time: "midnight", phone: "abc" })).toEqual({ ok: false, errors: ["name", "email", "company", "phone", "preferredTime", "consentContact"] });
  });
});

describe("POST /api/contact", () => {
  const fetchMock = vi.fn();
  beforeEach(() => {
    vi.stubGlobal("fetch", fetchMock);
    vi.stubEnv("LEAD_WEBHOOK_URL", "https://hooks.example.test/lead");
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    fetchMock.mockReset();
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });
  const post = async (body: Record<string, string>, accept: string, ip: string) => {
    const { POST } = await import("@/app/api/contact/route");
    return POST(new Request("https://www.fimmick.com/api/contact", { method: "POST", headers: { "content-type": "application/x-www-form-urlencoded", accept, "x-real-ip": ip }, body: new URLSearchParams(body).toString() }));
  };
  const valid = { locale: "zh-hans", name: "A B", email: "a@example.com", company: "X", preferred_time: "any", message: "Hello", consent_contact: "on" };

  it("forwards a call request as call_request", async () => {
    fetchMock.mockResolvedValue(new Response("{}", { status: 200 }));
    const res = await post(valid, "application/json", "10.1.0.1");
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: true, delivered: true });
    expect(JSON.parse(fetchMock.mock.calls[0][1].body)).toMatchObject({ type: "call_request", page: "/zh-hans/contact", preferredTime: "any", message: "Hello" });
  });
  it("carries validated call attribution and drops free text", async () => {
    fetchMock.mockResolvedValue(new Response("{}", { status: 200 }));
    const res = await post(
      {
        ...valid,
        origin_cta: "book",
        origin_placement: "closing_band",
        origin_path: "/en/products/geo",
        origin_intent: "demo",
        landing_path: "/en/products/geo",
        utm_source: "LinkedIn",
        utm_medium: "paid_social",
        utm_campaign: "geo_q1",
        utm_content: "https://example.com",
        utm_term: "a@b.com",
        company_size: "51-200",
        timeline: "within-3-months",
      },
      "application/json",
      "10.1.0.4",
    );
    expect(res.status).toBe(200);
    expect(JSON.parse(fetchMock.mock.calls[0][1].body)).toMatchObject({
      originCta: "book",
      originPlacement: "closing_band",
      originPath: "/en/products/geo",
      originIntent: "demo",
      landingPath: "/en/products/geo",
      utmSource: "linkedin",
      utmMedium: "paid_social",
      utmCampaign: "geo_q1",
      utmContent: "",
      utmTerm: "",
      companySize: "51-200",
      timeline: "within-3-months",
    });
  });
  it("redirects a no-JavaScript post to #book-sent or #book-error", async () => {
    fetchMock.mockResolvedValue(new Response("{}", { status: 200 }));
    expect((await post(valid, "text/html", "10.1.0.2")).headers.get("location")).toBe("/zh-hans/contact#book-sent");
    expect((await post({ ...valid, email: "" }, "text/html", "10.1.0.3")).headers.get("location")).toBe("/zh-hans/contact#book-error");
  });
});
