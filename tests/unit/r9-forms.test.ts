import { execFileSync } from "node:child_process";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { ContentTree } from "@/components/v52/pages/ContentTree";
import { formPageDetail, migratedFormPageIds } from "@/lib/v52/pages/forms";
import { treeFaqItems } from "@/lib/v52/pages/tree";
import { ScanLeadForm } from "@/components/v52/forms/ScanLeadForm";
import { BookingForm } from "@/components/v52/forms/BookingForm";
import { wireScanForm, wiredScanForm } from "@/lib/v52/scan-form";
import { bookingForm, wireContactForm } from "@/lib/v52/booking";
import { faqItems } from "@/lib/v52/structured-data";
import { v52Catalog, v52Doc } from "@/lib/v52/catalog";
import { presentPublicHtml } from "@/lib/v52/public-surface";
import type { Locale } from "@/lib/i18n";

/**
 * R9 (scan and contact): the content tree plus the form components renders the same document as the
 * catalog page after the public render pass and the form wiring (wireScanForm / wireContactForm), for
 * every locale. Compared as a token stream: tags with sorted attributes
 * and decoded, whitespace-collapsed text. Whitespace between tags and the meaningless data-static
 * attribute are ignored.
 */
const decode = (s: string) => s.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#x27;|&#39;/g, "'").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&");
function tokens(html: string): string[] {
  const out: string[] = [];
  for (const part of html.split(/(<[^>]+>)/)) {
    if (!part) continue;
    if (part.startsWith("<")) {
      const m = part.match(/^<(\/?)([a-zA-Z0-9]+)([^>]*)>$/);
      if (!m) throw new Error(`bad tag ${part}`);
      const attrs = [...m[3].matchAll(/([a-zA-Z-:]+)="([^"]*)"/g)].filter(([, k]) => k !== "data-static").map(([, k, v]) => `${k.toLowerCase()}=${decode(v)}`).sort();
      out.push(`<${m[1]}${m[2].toLowerCase()}${attrs.length ? " " + attrs.join(" ") : ""}>`);
    } else {
      const text = decode(part).replace(/\s+/g, " ").trim();
      if (text) out.push(text);
    }
  }
  return out;
}

const locales: Locale[] = ["en", "zh-hant", "zh-hans"];
const cases: [string, Locale][] = [];
for (const id of ["scan", "contact"]) for (const locale of locales) if (locale !== "zh-hans" || v52Catalog().hans[id]) cases.push([id, locale]);

const slots = (locale: Locale) => ({ "scan-form": createElement(ScanLeadForm, { locale }), "booking-form": createElement(BookingForm, { locale }) });
const wired = (id: string, locale: Locale) => {
  const body = presentPublicHtml(v52Doc(locale, id).main, locale);
  return id === "scan" ? wireScanForm(body, locale) : wireContactForm(body, locale);
};

describe("R9: scan and contact as components", () => {
  it("covers both form hubs in every locale", () => {
    expect(migratedFormPageIds().sort()).toEqual(["contact", "scan"]);
    expect(cases.length).toBe(6);
  });

  it.each(locales)("the scan form component renders the wired form (%s)", (locale) => {
    expect(tokens(renderToStaticMarkup(createElement(ScanLeadForm, { locale })))).toEqual(tokens(wiredScanForm(locale)));
  });

  it.each(locales)("the booking form component renders the wired form (%s)", (locale) => {
    expect(tokens(renderToStaticMarkup(createElement(BookingForm, { locale })))).toEqual(tokens(bookingForm(locale)));
  });

  it.each(cases)("%s (%s) renders the same document as the wired catalog page", (id, locale) => {
    const content = formPageDetail(id, locale);
    expect(content).not.toBeNull();
    const fromComponent = renderToStaticMarkup(createElement(ContentTree, { content: content!, locale, slots: slots(locale) }));
    expect(tokens(fromComponent)).toEqual(tokens(wired(id, locale)));
  });

  it.each(cases)("%s (%s) has the same FAQ items as its HTML", (id, locale) => {
    expect(treeFaqItems(formPageDetail(id, locale)!)).toEqual(faqItems(wired(id, locale)));
  });

  it("the extracted content is in step with the catalog", () => {
    expect(() => execFileSync("node", ["scripts/v52/extract-forms.mjs", "--check"], { stdio: "pipe" })).not.toThrow();
  });
});
