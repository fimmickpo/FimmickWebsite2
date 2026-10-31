import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ prefetch: () => undefined }),
  usePathname: () => "/",
}));

import { BusinessOutputs, SignatureWorkflow } from "@/components/home/sections";
import type { Locale } from "@/lib/i18n";

const en = "Meet the 750 ml bottle that stays put in your bag. Double-wall stainless steel, a lid that locks, and three colours: Harbour Blue, Stone and Lime. Which one is yours?";
const hant = "750 毫升，放進袋中也安心。雙層不銹鋼、杯蓋設鎖扣，三款顏色：海港藍、岩石灰、青檸。您會選哪一款？";
const hans = "750 毫升，放进包里也安心。双层不锈钢、杯盖设锁扣，三款颜色：海港蓝、岩石灰、青柠。您会选哪一款？";

function paragraphs(html: string) {
  return [...html.matchAll(/<p lang="([^"]+)">([\s\S]*?)<\/p>/g)].map((m) => ({ lang: m[1], text: m[2] }));
}

function section(html: string, startMark: string, endMark: string) {
  const start = html.indexOf(startMark);
  const end = html.indexOf(endMark, start);
  return html.slice(start, end);
}

function render(locale: Locale) {
  const outputs = renderToStaticMarkup(createElement(BusinessOutputs, { locale }));
  const signature = renderToStaticMarkup(createElement(SignatureWorkflow, { locale }));
  return {
    artifact: paragraphs(section(outputs, "artifact--captions", "artifact__check")),
    night: paragraphs(section(signature, "frame--drafts", "frame__check")),
    html: outputs + signature,
  };
}

describe("homepage caption cards", () => {
  it("keeps both languages on English", () => {
    const { artifact, night, html } = render("en");
    expect(artifact).toEqual([
      { lang: "en", text: en },
      { lang: "zh-Hant-HK", text: hant },
    ]);
    expect(night).toEqual([
      { lang: "en", text: "Meet the 750 ml bottle that stays put in your bag. …" },
      { lang: "zh-Hant-HK", text: "750 毫升，放進袋中也安心。 …" },
    ]);
    expect(html).toContain(en);
  });

  it("shows only the Traditional sentence on zh-hant, including the night frame", () => {
    const { artifact, night, html } = render("zh-hant");
    expect(artifact).toEqual([{ lang: "zh-Hant", text: hant }]);
    expect(night).toEqual([{ lang: "zh-Hant", text: "750 毫升，放進袋中也安心。 …" }]);
    expect(html).not.toContain("Meet the 750 ml");
    expect(html).not.toContain('lang="en"');
  });

  it("shows only the Simplified sentence on zh-hans, including the night frame", () => {
    const { artifact, night, html } = render("zh-hans");
    expect(artifact).toEqual([{ lang: "zh-Hans", text: hans }]);
    expect(night).toEqual([{ lang: "zh-Hans", text: "750 毫升，放进包里也安心。 …" }]);
    expect(html).not.toContain("Meet the 750 ml");
    expect(html).not.toContain('lang="en"');
  });
});
