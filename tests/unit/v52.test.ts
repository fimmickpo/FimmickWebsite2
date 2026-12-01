import { describe, expect, it } from "vitest";
import { v52Catalog, v52Doc } from "@/lib/v52/catalog";
import { publishedChrome, publishedMain } from "../helpers/published";

describe("v5.2 public catalog", () => {
  const cat = v52Catalog();

  it("uses the five-item nav and the mailto consultation CTA", () => {
    for (const locale of ["en", "zh-hant", "zh-hans"] as const) {
      const chrome = publishedChrome(locale).header + publishedChrome(locale).footer;
      expect(chrome).toContain("mailto:business@fimmick.com");
      expect(chrome.toLowerCase()).not.toContain("calendly");
      expect(chrome).not.toContain("WhatsApp AIGC");
      expect(chrome).not.toContain("draft-ribbon");
    }
    expect(publishedChrome("en").header).toContain(">Products<");
    expect(publishedChrome("en").header).toContain(">Solutions<");
    expect(publishedChrome("en").header).toContain(">Services<");
    expect(publishedChrome("en").header).not.toContain(">Cases<");
    expect(publishedChrome("en").header).toContain(">About<");
    expect(publishedChrome("zh-hant").header).toContain(">產品<");
    expect(publishedChrome("zh-hant").header).toContain(">方案<");
    expect(publishedChrome("zh-hant").header).toContain(">服務<");
    expect(publishedChrome("zh-hant").header).not.toContain(">案例<");
    expect(publishedChrome("zh-hant").header).toContain(">關於<");
    expect(publishedChrome("zh-hans").header).toContain(">产品<");
    expect(publishedChrome("zh-hans").header).toContain("预约 20 分钟咨询");
  });

  it("shows the product display names (t981u) and not the internal AIMax OS names", () => {
    const home = publishedMain("en", "home");
    expect(home).toContain("GEO / AI SEO");
    expect(home).toContain("FIMMICK AI Platform");
    expect(home).toContain("AI Content Studio");
    expect(home).toContain("AI Social Listening / Insight Discovery");
    expect(home).toContain("AI Website");
    expect(home).not.toContain("AIMax");
    expect(home).toContain("AI prepares the work, your people decide.");
    expect(home).toContain("It measures readiness; it does not track AI mentions or guarantee citations.");
    expect(home).toContain("Create campaign visuals, retouch product images and add animation on a free-layout canvas, then export images or MP4 for your team to review.");
    expect(home).not.toContain("/cases");
  });

  // v5.2 catalog; R2.5 SEM-01 n=344–346 (Willy t1081u item 6).
  it("keeps seminars free of coming-soon labels", () => {
    for (const locale of ["en", "zh-hant", "zh-hans"] as const) {
      expect(JSON.stringify(v52Doc(locale, "seminars"))).not.toMatch(/Coming soon|即將公布|即将公布/i);
    }
  });

  // HELD: the removed partner consent note has no traceable approved replacement (Willy decision pending)
  it.skip("keeps the partner consent note", () => {
    expect(publishedMain("en", "partners")).toContain("No partner names or logos until written consent.");
  });

  it("keeps seminars, partners and terms within the approved public rules", () => {
    const seminars = publishedMain("en", "seminars") + publishedMain("zh-hant", "seminars");
    expect(seminars).not.toMatch(/FUJIFILM/i);
    expect(seminars.toLowerCase()).not.toContain("calendly");
    const partners = publishedMain("en", "partners");
    expect(partners).toContain("mailto:business@fimmick.com");
    expect(partners).not.toMatch(/<img/i);
    const baked = JSON.stringify(cat.pages);
    expect(baked.toLowerCase()).not.toContain("calendly");
    expect(baked).not.toContain("draft-label");
    expect(baked).not.toContain("DESIGN NOTE");
    expect(baked).not.toContain("設計註記");
    expect(baked).not.toContain("on this draft");
    expect(baked).not.toContain("this draft");
    const contact = publishedMain("en", "contact") + publishedMain("zh-hant", "contact");
    // The contact page's booking button pair is the on-site request form (audit fix 2); the email link stays.
    expect(contact).toContain('<button class="btn btn-primary" type="submit">Book a 20-minute call</button>');
    expect(contact).toContain('<button class="btn btn-primary" type="submit">預約 20 分鐘諮詢</button>');
    expect(contact).toContain('href="mailto:business@fimmick.com"');
  });
});
