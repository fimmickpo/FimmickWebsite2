import { expect, test, type Page } from "@playwright/test";

type PlatformFont = { familyName: string; postScriptName?: string; isCustomFont: boolean; glyphCount: number };

async function platformFonts(page: Page, selector: string): Promise<PlatformFont[]> {
  const client = await page.context().newCDPSession(page);
  try {
    await client.send("DOM.enable");
    await client.send("CSS.enable");
    const { root } = await client.send("DOM.getDocument", { depth: -1 });
    const { nodeId } = await client.send("DOM.querySelector", { nodeId: root.nodeId, selector });
    expect(nodeId, selector).toBeTruthy();
    const { fonts } = await client.send("CSS.getPlatformFontsForNode", { nodeId });
    return fonts as PlatformFont[];
  } finally {
    await client.detach().catch(() => {});
  }
}

async function notoRequests(page: Page): Promise<string[]> {
  return page.evaluate(() =>
    performance
      .getEntriesByType("resource")
      .map((entry) => entry.name)
      .filter((name) => /\/fonts\/noto-(site|sc)\//.test(name)),
  );
}

test.describe("Track 1 font rendering: Noto Sans SC on zh-Hans only", () => {
  test.use({ viewport: { width: 1440, height: 900 } });

  test("zh-Hans hero and body draw Han glyphs with the self-hosted Noto Sans SC", async ({ page }) => {
    await page.goto("/zh-hans");
    await page.evaluate(() => document.fonts.ready);
    const hero = await platformFonts(page, "#c2-h1");
    const sub = await platformFonts(page, ".c2-sub");
    const body = await platformFonts(page, "main section:not(.c2-hero) p");
    for (const [label, fonts] of [["hero", hero], ["sub", sub], ["body", body]] as const) {
      const sc = fonts.find((font) => /Noto Sans SC/i.test(font.familyName));
      expect(sc, `${label}: ${JSON.stringify(fonts)}`).toBeTruthy();
      expect(sc!.isCustomFont, `${label}: Noto Sans SC must be the self-hosted face`).toBe(true);
      expect(sc!.glyphCount, label).toBeGreaterThan(0);
      expect(fonts.filter((font) => !font.isCustomFont).map((font) => font.familyName), `${label}: system fallback`).toEqual([]);
    }
    const requests = await notoRequests(page);
    expect(requests.some((url) => url.includes("/fonts/noto-sc/"))).toBe(true);
    expect(requests.some((url) => url.includes("/fonts/noto-site/"))).toBe(false);
  });

  test("zh-Hant stays on Noto Sans TC and never loads Noto Sans SC", async ({ page }) => {
    await page.goto("/zh-hant");
    await page.evaluate(() => document.fonts.ready);
    const hero = await platformFonts(page, "#c2-h1");
    const body = await platformFonts(page, "main section:not(.c2-hero) p");
    expect(hero.some((font) => /^(C2TC|Noto Sans TC)/i.test(font.familyName)), JSON.stringify(hero)).toBe(true);
    const noto = body.find((font) => /Noto Sans TC/i.test(font.familyName));
    expect(noto, JSON.stringify(body)).toBeTruthy();
    expect(noto!.isCustomFont).toBe(true);
    expect(hero.concat(body).some((font) => /Noto Sans SC/i.test(font.familyName))).toBe(false);
    const requests = await notoRequests(page);
    expect(requests.some((url) => url.includes("/fonts/noto-site/"))).toBe(true);
    expect(requests.some((url) => url.includes("/fonts/noto-sc/"))).toBe(false);
  });

  test("EN loads neither Noto subset and draws Latin with Roboto", async ({ page }) => {
    await page.goto("/en");
    await page.evaluate(() => document.fonts.ready);
    const body = await platformFonts(page, "main section:not(.c2-hero) p");
    expect(body.some((font) => /Roboto/i.test(font.familyName)), JSON.stringify(body)).toBe(true);
    expect(await notoRequests(page)).toEqual([]);
  });
});
