import { describe, expect, it } from "vitest";
import { PRODUCT_PAGE_COPY as COPY } from "@/content/product-drafts";
import { DRAFT_PATHS, publicPages } from "@/lib/pages";
import { PRODUCT_SCREENS } from "@/lib/v52/demos/screens";

// Form rows whose screens were captured (AI product pack ALLOW-LIST.md); nothing else may become a feature.
const CAPTURED = { "content-calendar": ["L590", "L591", "L592", "L593", "L594", "L595"], "ad-copilot": ["L710", "L711", "L712"] };

describe("product pages: AI Content Calendar and AI Ad Copilot", () => {
  for (const [slug, page] of Object.entries(COPY.pages)) {
    it(`${slug} is a published page with captured screens`, () => {
      expect(DRAFT_PATHS).not.toContain(`/products/${slug}`);
      expect(publicPages().map((p) => p.path)).toContain(`/products/${slug}`);
      if (slug === "content-calendar") expect(PRODUCT_SCREENS[slug]).toBeUndefined();
      else expect(PRODUCT_SCREENS[slug]?.[0].product).toBe(page.name);
    });

    it(`${slug} sets an accent phrase that is in its title`, () => {
      expect(page.title.en).toContain(page.accent.en);
      expect(page.title.zh).toContain(page.accent.zh);
    });

    it(`${slug} lists captured form rows only, once each`, () => {
      const lines = page.features.map((f) => f.formLine);
      expect(new Set(lines).size).toBe(lines.length);
      for (const line of lines) expect(CAPTURED[slug as keyof typeof CAPTURED]).toContain(line);
    });

    it(`${slug} implies no automatic or completed action`, () => {
      const text = JSON.stringify(page);
      expect(text).not.toMatch(/automatically (publish|send|approve)|auto-publish|schedul|budget|execute|AISO|AIMax|day view|board view|日檢視|看板/i);
      expect(text).not.toMatch(/自動(發佈|發布|發送|批准)|預算|排程/);
    });
  }

  it("keeps the Xiaohongshu note: no publishing API, marking only changes the calendar", () => {
    const xhs = COPY.pages["content-calendar"].features.find((f) => f.formLine === "L593")!;
    expect(xhs.text.zh).toContain("小紅書沒有發布 API");
    expect(xhs.text.zh).toContain("只會更改日曆狀態");
    expect(xhs.text.en).toMatch(/no publishing API.*only changes the calendar status/);
  });

  it("quotes the Ad Copilot permission mode as on screen, not the form's 循序模式", () => {
    const text = JSON.stringify(COPY.pages["ad-copilot"]);
    expect(text).toContain("權限模式：每次確認");
    expect(text).not.toContain("循序模式");
  });
});
