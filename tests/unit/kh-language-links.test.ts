import { describe, expect, it } from "vitest";
import { articleIndex, hasEnglish } from "@/lib/resources";
import { resolveLegacyHref } from "@/lib/redirects";

const chineseOnly = articleIndex.filter((a) => a.locales["zh-hant"] && !hasEnglish(a)).map((a) => a.slug);
const english = articleIndex.filter((a) => hasEnglish(a)).map((a) => a.slug);

describe("article links to Chinese-only Knowledge Hub articles skip the /en redirect", () => {
  it("has both kinds of article to test", () => {
    expect(chineseOnly.length).toBeGreaterThan(100);
    expect(english.length).toBeGreaterThan(10);
  });

  it("an English article body links straight to the zh-hant page", () => {
    const slug = chineseOnly[0];
    expect(resolveLegacyHref(`https://www.fimmick.com/knowledge-hub/${slug}`, "en")).toBe(`/zh-hant/knowledge-hub/${slug}`);
    expect(resolveLegacyHref(`/en/knowledge-hub/${slug}#top`, "zh-hant")).toBe(`/zh-hant/knowledge-hub/${slug}#top`);
    expect(resolveLegacyHref(`/zh-cn/knowledge-hub/${slug}`, "en")).toBe(`/zh-hans/knowledge-hub/${slug}`);
    expect(resolveLegacyHref(`/knowledge-hub/${english[0]}`, "en")).toBe(`/en/knowledge-hub/${english[0]}`);
  });
});
