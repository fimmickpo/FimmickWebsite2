import { execFileSync } from "node:child_process";
import { describe, expect, it } from "vitest";
import { v52Chrome, v52Doc } from "@/lib/v52/catalog";

const locales = ["en", "zh-hant", "zh-hans"] as const;

function block(html: string, id: string, end: string) {
  const start = html.indexOf(`id="${id}"`);
  expect(start, id).toBeGreaterThanOrEqual(0);
  const stop = html.indexOf(end, start);
  return html.slice(start, stop);
}

describe("13 Nov product features and R1 copy", () => {
  it("is applied", () => {
    expect(() => execFileSync("node", ["scripts/v52/t1113-features-apply.mjs", "--check"], { stdio: "pipe" })).not.toThrow();
  });

  it("uses an R1 service label verbatim on the Traditional services page", () => {
    expect(v52Doc("zh-hant", "services").main).toContain("統籌各渠道推廣");
  });

  it("uses an R1 Simplified chrome label verbatim", () => {
    expect(v52Chrome("zh-hans").header).toContain("吸引合适的受众");
    expect(v52Chrome("zh-hans").header).not.toContain("Reach and attract the right people");
  });

  for (const locale of locales) {
    it(`${locale}: seven launched products list features, with the holds kept`, () => {
      const geo = block(v52Doc(locale, "products/geo").main, "product-features-geo", "</section>");
      const crm = block(v52Doc(locale, "products/crm-ops").main, "product-features-crm", "</section>");
      const ops = block(v52Doc(locale, "products/property-tools").main, "product-features-ops", "</section>");
      const studio = block(v52Doc(locale, "products/aip").main, "product-features-studio", "</section>");
      const listening = block(v52Doc(locale, "products/social-listening").main, "product-features-listening", "</section>");
      const products = v52Doc(locale, "products").main;
      const calendar = block(products, "product-features-calendar", "</ul>");
      const ads = block(products, "product-features-ads", "</ul>");

      expect(geo).toContain("AI Pulse");
      expect(geo).not.toMatch(/\$|HK\$|USD|trial/);
      expect(crm).toContain("CSV");
      expect(calendar).toContain("Inspiration");
      expect(ads).not.toMatch(/Meta|Facebook/);
      expect(ads).toMatch(/Google Ads/);
      expect(studio).toMatch(/not claimed|不聲稱|不声称/);
      expect(listening).not.toMatch(/WhatsApp|whatsapp|私人群|private group|私人訊息|私人消息/i);
      expect(ops).toMatch(/portal/);
    });
  }

  it("does not rewrite the locked hero, the GEO scoring hold, or the new-client hold", () => {
    expect(v52Doc("en", "products/geo").main).toContain("Core 45 points (5 checks)");
    expect(v52Doc("en", "products/property-tools").main).toContain("待確認：new-client availability");
    expect(v52Doc("en", "products/crm-ops").main).toContain("待確認：PDPO wording, legal check");
    expect(v52Doc("en", "about").main).toContain("待確認：地點公開描述；法律地位待確認");
    expect(v52Doc("en", "home").main).toContain("AI prepares the work, your people decide.");
  });
});
