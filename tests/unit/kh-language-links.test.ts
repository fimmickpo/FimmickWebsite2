import { describe, expect, it } from "vitest";
import { articleIndex, hasEnglish } from "@/lib/resources";
import { resolveLegacyHref } from "@/lib/redirects";
import { localeSwitchTarget } from "@/lib/locale-switch-targets";

const chineseOnly = articleIndex.filter((a) => a.locales["zh-hant"] && !hasEnglish(a)).map((a) => a.slug);
const english = articleIndex.filter((a) => hasEnglish(a)).map((a) => a.slug);

describe("links to Chinese-only Knowledge Hub articles skip the /en redirect", () => {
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

  it("the header EN link on a Chinese-only article goes to the English Knowledge Hub", () => {
    for (const slug of chineseOnly.slice(0, 20)) {
      expect(localeSwitchTarget(`/zh-hant/knowledge-hub/${slug}`, "en")).toBe("/en/knowledge-hub");
      expect(localeSwitchTarget(`/zh-hant/knowledge-hub/${slug}`, "zh-hans")).toBe(`/zh-hans/knowledge-hub/${slug}`);
    }
    expect(localeSwitchTarget(`/zh-hant/knowledge-hub/${english[0]}`, "en")).toBe(`/en/knowledge-hub/${english[0]}`);
    expect(localeSwitchTarget("/zh-hant/knowledge-hub", "en")).toBe("/en/knowledge-hub");
    expect(localeSwitchTarget("/zh-hant/products/geo", "en")).toBe("/en/products/geo");
  });
});

describe("the CP1 nav gate and the post-build stamp expect the same header links", () => {
  it("EN goes to the English hub on a Chinese-only article, and stays on the page elsewhere", async () => {
    // @ts-expect-error untyped build script
    const { sameRouteTargets } = await import("../../scripts/v52/cp1-lib.mjs");
    // @ts-expect-error untyped build script
    const { expectedHrefs } = await import("../../scripts/v52/locale-html-artifacts.mjs");
    const slug = chineseOnly[0];
    const zh = `/zh-hant/knowledge-hub/${slug}`;
    const gate = (route: string) => (sameRouteTargets(route) as { href: string }[]).map((t) => t.href);
    expect(gate(zh)).toEqual(["/en/knowledge-hub", zh, `/zh-hans/knowledge-hub/${slug}`]);
    expect(expectedHrefs(zh)).toEqual(gate(zh));
    for (const route of [`/zh-hant/knowledge-hub/${english[0]}`, "/zh-hant/products/geo", "/en", "/zh-hans/knowledge-hub"]) {
      expect(expectedHrefs(route)).toEqual(gate(route));
      expect(gate(route)[0]).toBe(localeSwitchTarget(route, "en"));
    }
    expect(gate("/en")).toEqual(["/en", "/zh-hant", "/zh-hans"]);
  });
});
