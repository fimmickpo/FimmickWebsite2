import { describe, expect, it } from "vitest";
import { v52Catalog, v52Doc } from "@/lib/v52/catalog";
import { v52Chrome } from "@/lib/v52/catalog";

describe("v5.2 public catalog", () => {
  const cat = v52Catalog();

  it("uses the five-item nav and the mailto consultation CTA", () => {
    for (const locale of ["en", "zh-hant", "zh-hans"] as const) {
      const chrome = v52Chrome(locale).header + v52Chrome(locale).footer;
      expect(chrome).toContain("mailto:business@fimmick.com");
      expect(chrome.toLowerCase()).not.toContain("calendly");
      expect(chrome).not.toContain("WhatsApp AIGC");
      expect(chrome).not.toContain("draft-ribbon");
    }
    expect(v52Chrome("en").header).toContain(">Products<");
    expect(v52Chrome("en").header).toContain(">Solutions<");
    expect(v52Chrome("en").header).toContain(">Services<");
    expect(v52Chrome("en").header).toContain(">Cases<");
    expect(v52Chrome("en").header).toContain(">About<");
    expect(v52Chrome("zh-hant").header).toContain(">產品<");
    expect(v52Chrome("zh-hant").header).toContain(">方案<");
    expect(v52Chrome("zh-hant").header).toContain(">服務<");
    expect(v52Chrome("zh-hant").header).toContain(">案例<");
    expect(v52Chrome("zh-hant").header).toContain(">關於<");
    expect(v52Chrome("zh-hans").header).toContain(">产品<");
    expect(v52Chrome("zh-hans").header).toContain("预约 20 分钟咨询");
  });

  it("shows t713s3446 product names and not the retired t721u labels", () => {
    const home = v52Doc("en", "home").main;
    expect(home).toContain("FIMMICK GEOAIMax OS");
    expect(home).toContain("FIMMICK AI Platform");
    expect(home).toContain("FIMMICK CreativeAIMax OS");
    expect(home).toContain("FIMMICK InsightAIMax OS");
    expect(home).not.toContain("GEO / AI SEO");
    expect(home).toContain("Email business@fimmick.com to discuss AI Content Studio and your project requirements.");
    expect(home).not.toContain("AI Social Listening / Insight Discovery");
    expect(home).toContain("Public-source scope is assessed per project");
    expect(home).toContain("does not automatically create, change or publish ads");
  });

  it("keeps seminars, partners and terms within the approved public rules", () => {
    const seminars = v52Doc("en", "seminars").main + v52Doc("zh-hant", "seminars").main;
    expect(seminars).toContain("Coming soon");
    expect(seminars).toContain("即將公布");
    expect(seminars).not.toMatch(/FUJIFILM/i);
    expect(seminars.toLowerCase()).not.toContain("calendly");
    const partners = v52Doc("en", "partners").main;
    expect(partners).toContain("mailto:business@fimmick.com");
    expect(partners).toContain("No partner names or logos until written consent.");
    expect(partners).not.toMatch(/<img/i);
    const baked = JSON.stringify(cat.pages);
    expect(baked.toLowerCase()).not.toContain("calendly");
    expect(baked).not.toContain("draft-label");
    expect(baked).not.toContain("DESIGN NOTE");
    expect(baked).not.toContain("設計註記");
    expect(baked).not.toContain("on this draft");
    expect(baked).not.toContain("this draft");
    const contact = v52Doc("en", "contact").main + v52Doc("zh-hant", "contact").main;
    expect(contact).toContain('href="mailto:business@fimmick.com">Book a 20-minute call');
    expect(contact).toContain('href="mailto:business@fimmick.com">預約 20 分鐘諮詢');
  });
});
