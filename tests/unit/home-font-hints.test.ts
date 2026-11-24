import { describe, expect, it } from "vitest";
import { KEEPS, PAGES, siteRobotoHints, withoutSiteRobotoHint } from "../../scripts/v52/home-font-hints.mjs";

/** R12: the post-build step that drops next/font's site-Roboto preload from the en and zh-Hant home pages. */
const SITE = '<link rel="preload" href="/_next/static/media/roboto_latin_wght_normal-s.p.13y-5o2cizd_9.woff2" as="font" crossorigin="" type="font/woff2"/>';
const HERO = '<link rel="preload" href="/assets/hero/Roboto-VariableFont_wdth,wght.woff2" as="font" crossorigin="" type="font/woff2"/>';
const FACE = "@font-face{font-family:roboto;src:url(/_next/static/media/roboto_latin_wght_normal-s.p.13y-5o2cizd_9.woff2)format(\"woff2\")}";

describe("home font hints", () => {
  it("removes only the site Roboto preload: the hero face hint and the @font-face stay", () => {
    const html = `<head>${SITE}${HERO}<style>${FACE}</style></head>`;
    expect(siteRobotoHints(html)).toEqual([SITE]);
    const out = withoutSiteRobotoHint(html);
    expect(out).toBe(`<head>${HERO}<style>${FACE}</style></head>`);
    expect(withoutSiteRobotoHint(out)).toBe(out);
  });

  it("also matches the ?dpl= query Vercel's skew protection appends to asset URLs", () => {
    const vercel = SITE.replace('.woff2"', '.woff2?dpl=dpl_5YCPTL39yjFrW9H3MsWKdgsHkHVN"');
    expect(siteRobotoHints(`<head>${vercel}${HERO}</head>`)).toEqual([vercel]);
    expect(withoutSiteRobotoHint(`<head>${vercel}${HERO}</head>`)).toBe(`<head>${HERO}</head>`);
    expect(siteRobotoHints(HERO.replace('.woff2"', '.woff2?dpl=x"'))).toEqual([]);
  });

  it("matches the /_next/static/immutable/ path the Vercel adapter serves assets from", () => {
    const vercel = '<link rel="preload" href="/_next/static/immutable/media/roboto_latin_wght_normal-s.p.156pbqg94im84.woff2" as="font" crossorigin="" type="font/woff2"/>';
    expect(siteRobotoHints(`<head>${vercel}${HERO}</head>`)).toEqual([vercel]);
    expect(withoutSiteRobotoHint(`<head>${vercel}${HERO}</head>`)).toBe(`<head>${HERO}</head>`);
  });

  it("targets the English and Traditional home pages and keeps the Simplified one", () => {
    expect(PAGES).toEqual(["/en", "/zh-hant"]);
    expect(KEEPS).toEqual(["/zh-hans"]);
  });
});
