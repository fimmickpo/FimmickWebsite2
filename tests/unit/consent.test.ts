import vm from "node:vm";
import { NextRequest, NextResponse } from "next/server";
import { describe, expect, it } from "vitest";
import { bannerNeeded, choiceCookie, consentRequired, defaultAnalyticsStorage, storedChoice } from "@/lib/analytics/consent.mjs";
import { gtmSnippets } from "@/lib/analytics/gtm-snippets.mjs";
import { NEW_CONSENT_COPY_FOR_APPROVAL } from "@/lib/analytics/consent-copy";
import { toHans } from "@/lib/hans";
import { withConsentRegion } from "@/proxy";

/** Runs the real consent snippet against a cookie string and returns the consent default it sets. */
function snippetDefault(cookie: string): Record<string, unknown> {
  const calls: unknown[][] = [];
  const window: Record<string, unknown> = {};
  const context = vm.createContext({ window, document: { cookie }, dataLayer: undefined as unknown });
  context.window = context;
  vm.runInContext(gtmSnippets("GTM-TEST").consent, context);
  for (const args of (context.dataLayer as IArguments[]) ?? []) calls.push(Array.from(args));
  const call = calls.find((c) => c[0] === "consent" && c[1] === "default");
  if (!call) throw new Error("no consent default");
  return call[2] as Record<string, unknown>;
}

const COOKIES = [
  "",
  "fm_cr=0",
  "fm_cr=1",
  "other=1; fm_cr=1",
  "fm_cr=1; fm_consent=granted",
  "fm_cr=1; fm_consent=denied",
  "fm_cr=0; fm_consent=denied",
  "fm_consent=granted",
  "fm_cr=10",
  "xfm_cr=1",
  "fm_consent=maybe; fm_cr=1",
];

describe("analytics consent by region (decided 23 Nov 2026)", () => {
  it("requires an opt-in for the EU/EEA, the UK and mainland China only", () => {
    for (const c of ["DE", "fr", "IE", "NO", "IS", "LI", "GB", "CN"]) expect(consentRequired(c), c).toBe(true);
    for (const c of ["HK", "MO", "TW", "US", "SG", "CH", "", null, undefined]) expect(consentRequired(c), String(c)).toBe(false);
  });

  it("defaults analytics to denied only where required and not yet chosen; a choice wins both ways", () => {
    expect(defaultAnalyticsStorage("")).toBe("granted");
    expect(defaultAnalyticsStorage("fm_cr=0")).toBe("granted");
    expect(defaultAnalyticsStorage("fm_cr=1")).toBe("denied");
    expect(defaultAnalyticsStorage("fm_cr=1; fm_consent=granted")).toBe("granted");
    expect(defaultAnalyticsStorage("fm_cr=0; fm_consent=denied")).toBe("denied");
    expect(storedChoice("fm_consent=maybe")).toBeNull();
  });

  it("shows the banner only to opt-in regions that have not chosen", () => {
    expect(bannerNeeded("fm_cr=1")).toBe(true);
    expect(bannerNeeded("fm_cr=1; fm_consent=denied")).toBe(false);
    expect(bannerNeeded("fm_cr=0")).toBe(false);
    expect(bannerNeeded("")).toBe(false);
  });

  it("stores the choice for a year", () => {
    expect(choiceCookie("granted")).toBe("fm_consent=granted; Max-Age=31536000; Path=/; SameSite=Lax; Secure");
    expect(choiceCookie("denied", { secure: false })).toBe("fm_consent=denied; Max-Age=31536000; Path=/; SameSite=Lax");
    expect(() => choiceCookie("maybe" as never)).toThrow();
  });

  it("the static consent snippet sets the same default as defaultAnalyticsStorage, ads always denied", () => {
    for (const cookie of COOKIES) {
      const d = snippetDefault(cookie);
      expect(d.analytics_storage, cookie).toBe(defaultAnalyticsStorage(cookie));
      expect([d.ad_storage, d.ad_user_data, d.ad_personalization], cookie).toEqual(["denied", "denied", "denied"]);
    }
  });

  it("the proxy marks the region from Vercel's country header, and only when it changes", () => {
    const run = (country: string | null, cookie = "") => {
      const headers = new Headers();
      if (country) headers.set("x-vercel-ip-country", country);
      if (cookie) headers.set("cookie", cookie);
      return withConsentRegion(new NextRequest("https://www.fimmick.com/en", { headers }), NextResponse.next()).cookies.get("fm_cr")?.value;
    };
    expect(run("DE")).toBe("1");
    expect(run("CN")).toBe("1");
    expect(run("HK")).toBe("0");
    expect(run(null)).toBeUndefined();
    expect(run("DE", "fm_cr=1")).toBeUndefined();
    expect(run("HK", "fm_cr=1")).toBe("0");
  });

  it("banner copy follows the guideline, and zh-Hans is the zh-Hant line through the converter", () => {
    for (const [key, byLocale] of Object.entries(NEW_CONSENT_COPY_FOR_APPROVAL)) {
      expect(byLocale["zh-hans"], key).toBe(toHans(byLocale["zh-hant"]));
      for (const text of Object.values(byLocale)) expect(text, key).not.toMatch(/[!！]/);
    }
  });

  it("names one hash for reopening the banner, and labels the footer link in every language", async () => {
    const { CONSENT_SETTINGS_HASH } = await import("@/lib/analytics/consent.mjs");
    const { NEW_CONSENT_COPY_FOR_APPROVAL } = await import("@/lib/analytics/consent-copy");
    expect(CONSENT_SETTINGS_HASH).toBe("#cookie-settings");
    expect(NEW_CONSENT_COPY_FOR_APPROVAL.settings).toEqual({ en: "Cookie settings", "zh-hant": "Cookie 設定", "zh-hans": "Cookie 设定" });
  });
});
