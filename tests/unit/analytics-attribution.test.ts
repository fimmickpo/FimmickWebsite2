import { afterEach, describe, expect, it, vi } from "vitest";
import {
  CTA_TTL_MS,
  ctaMatchesForm,
  leadAttribution,
  parseCtaContext,
  readLanding,
  readCta,
  readLeadOrigin,
  rememberLanding,
  rememberCta,
  rememberLeadOrigin,
  safeChoice,
  safeEventId,
} from "@/lib/analytics/attribution";

describe("analytics attribution", () => {
  it("keeps a valid CTA context", () => {
    expect(parseCtaContext(JSON.stringify({ cta: "book", placement: "hero", path: "/en/products/geo", intent: "general" }))).toEqual({
      cta: "book",
      placement: "hero",
      path: "/en/products/geo",
      intent: "general",
    });
    expect(parseCtaContext(JSON.stringify({ cta: "contact", placement: "page", path: "/en/platform", intent: "audit" }))).toEqual({
      cta: "contact",
      placement: "page",
      path: "/en/platform",
      intent: "transformation",
    });
  });

  it("rejects malformed or unsafe contexts", () => {
    for (const raw of [
      null,
      "",
      "not-json",
      JSON.stringify({ cta: "email", placement: "hero", path: "/en", intent: "general" }),
      JSON.stringify({ cta: "book", placement: "Hero!", path: "/en", intent: "general" }),
      JSON.stringify({ cta: "book", placement: "hero", path: "/en?email=a@b.c", intent: "general" }),
      JSON.stringify({ cta: "book", placement: "hero", path: "https://example.com/en", intent: "general" }),
      JSON.stringify({ cta: "book", placement: "hero", path: "/en", intent: "not valid" }),
      JSON.stringify({ cta: "book", placement: "hero", path: "/en", intent: "secret-code" }),
    ]) expect(parseCtaContext(raw)).toBeNull();
  });

  it("accepts only safe event IDs and published form choices", () => {
    expect(safeEventId("weekday-morning")).toBe("weekday-morning");
    expect(safeEventId("property")).toBe("property");
    expect(safeEventId("test@example.com")).toBeUndefined();
    expect(safeEventId("a".repeat(41))).toBeUndefined();
    expect(safeEventId(123)).toBeUndefined();
    expect(safeChoice("weekday-morning", ["weekday-morning", "any"])).toBe("weekday-morning");
    expect(safeChoice("midnight", ["weekday-morning", "any"])).toBe("");
    expect(safeChoice(123, ["weekday-morning", "any"])).toBe("");
  });

  it("matches a CTA origin only to its own lead form", () => {
    const context = { cta: "book" as const, placement: "hero", path: "/en/products/geo", intent: "general" };
    expect(ctaMatchesForm(context, "call")).toBe(true);
    expect(ctaMatchesForm({ ...context, cta: "contact" }, "call")).toBe(true);
    expect(ctaMatchesForm(context, "scan")).toBe(false);
    expect(ctaMatchesForm({ ...context, cta: "scan" }, "scan")).toBe(true);
    expect(ctaMatchesForm({ ...context, cta: "scan" }, "call")).toBe(false);
    expect(ctaMatchesForm(context, "other")).toBe(false);
  });
});

const context = { cta: "book" as const, placement: "hero", path: "/en/products/geo", intent: "general" };

function installBrowser({ dataLayer = [] as unknown[] | null, cookie = "" } = {}) {
  const store = new Map<string, string>();
  const win: Record<string, unknown> = {
    sessionStorage: {
      getItem: (key: string) => store.get(key) ?? null,
      setItem: (key: string, value: string) => store.set(key, value),
      removeItem: (key: string) => store.delete(key),
    },
  };
  if (dataLayer !== null) win.dataLayer = dataLayer;
  const doc = { cookie };
  vi.stubGlobal("window", win);
  vi.stubGlobal("document", doc);
  return { store, doc };
}

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe("CTA origin storage", () => {
  it("stores nothing without a production data layer", () => {
    const { store } = installBrowser({ dataLayer: null });
    rememberCta(context, 1_000);
    expect(store.size).toBe(0);
  });

  it("requires analytics consent and clears a stored origin when consent is withdrawn", () => {
    const { store, doc } = installBrowser({ cookie: "fm_cr=1" });
    rememberCta(context, 1_000);
    expect(store.size).toBe(0);
    doc.cookie = "fm_cr=1; fm_consent=granted";
    rememberCta(context, 1_000);
    expect(readCta(1_000)).toEqual(context);
    doc.cookie = "fm_cr=0; fm_consent=denied";
    expect(readCta(1_000)).toBeNull();
    expect(store.size).toBe(0);
  });

  it("expires attribution after the session attribution window", () => {
    const { store } = installBrowser();
    rememberCta(context, 20_000);
    expect(readCta(20_000 + CTA_TTL_MS - 1)).toEqual(context);
    expect(readCta(20_000 + CTA_TTL_MS + 1)).toBeNull();
    expect(store.size).toBe(0);
  });

  it("stores the first landing path and allowlisted UTM IDs with consent, without requiring GTM", () => {
    const { store, doc } = installBrowser({ dataLayer: null });
    rememberLanding(
      "/en/products/geo",
      "?utm_source=Newsletter&utm_medium=email&utm_campaign=geo_launch&utm_content=private%40example.com&ref=secret",
    );
    expect(readLanding()).toEqual({
      landingPath: "/en/products/geo",
      utmSource: "newsletter",
      utmMedium: "email",
      utmCampaign: "geo_launch",
      utmContent: "",
      utmTerm: "",
    });
    rememberLanding("/en/contact", "?utm_source=other&utm_campaign=later");
    expect(readLanding()).toMatchObject({ landingPath: "/en/products/geo", utmSource: "newsletter", utmCampaign: "geo_launch" });
    doc.cookie = "fm_cr=1";
    expect(readLanding()).toBeNull();
    expect(store.size).toBe(0);
  });

  it("does not store landing or CRM origin when consent is denied", () => {
    const { store } = installBrowser({ dataLayer: null, cookie: "fm_cr=1" });
    rememberLanding("/en/products/geo", "?utm_source=newsletter");
    rememberLeadOrigin(context);
    expect(store.size).toBe(0);
  });

  it("stores a consent-gated CRM origin for the lead payload and expires it", () => {
    const now = vi.spyOn(Date, "now").mockReturnValue(10_000);
    const { store } = installBrowser({ dataLayer: null });
    rememberLeadOrigin(context);
    rememberLanding("/en/products/geo", "?utm_source=Newsletter&utm_medium=email");
    expect(readLeadOrigin()).toEqual(context);
    expect(leadAttribution("call")).toEqual({
      payload: {
        originCta: "book",
        originPlacement: "hero",
        originPath: "/en/products/geo",
        originIntent: "general",
        landingPath: "/en/products/geo",
        utmSource: "newsletter",
        utmMedium: "email",
        utmCampaign: "",
        utmContent: "",
        utmTerm: "",
      },
      fields: {
        origin_cta: "book",
        origin_placement: "hero",
        origin_path: "/en/products/geo",
        origin_intent: "general",
        landing_path: "/en/products/geo",
        utm_source: "newsletter",
        utm_medium: "email",
        utm_campaign: "",
        utm_content: "",
        utm_term: "",
      },
    });
    expect(leadAttribution("scan").payload).toMatchObject({
      originCta: "",
      originPlacement: "",
      originPath: "",
      originIntent: "",
      landingPath: "/en/products/geo",
      utmSource: "newsletter",
    });
    now.mockReturnValue(10_000 + CTA_TTL_MS + 1);
    expect(readLeadOrigin()).toBeNull();
    expect(store.has("fm_lead_origin")).toBe(false);
    expect(leadAttribution("call").payload.originCta).toBe("");
  });
});
