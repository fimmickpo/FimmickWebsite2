import { describe, expect, it } from "vitest";
import { KEEPS, PAGES, siteRobotoFlightRows, siteRobotoHints, withoutSiteRobotoFlightRow, withoutSiteRobotoHint } from "../../scripts/v52/home-font-hints.mjs";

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

  // Real excerpt of .next/server/app/en.rsc: hint rows have no row id (":HL[...]"), each ends at a newline.
  const ROW = ':HL["/_next/static/media/roboto_latin_wght_normal-s.p.13y-5o2cizd_9.woff2","font",{"crossOrigin":"","type":"font/woff2"}]\n';
  const RSC_BEFORE = '13:I[97367,["$2"],"$12"]\n14:"$Sreact.suspense"\n16:I[68027,[],"default",1]\n';
  const RSC_AFTER = '5:X\n7:T766d,:root{--magenta:#eb008b}';
  // The same rows inside the inline script: a JS string literal, so quotes are \" and newlines the two characters \n.
  const escaped = (flight: string) => flight.replaceAll("\\", "\\\\").replaceAll('"', '\\"').replaceAll("\n", "\\n");
  const SCRIPT = (flight: string) => `<script>self.__next_f.push([1,"${escaped(flight)}"])</script>`;

  it("removes the whole Roboto HL row from a .rsc payload and leaves every other row intact", () => {
    const rsc = RSC_BEFORE + ROW + RSC_AFTER;
    expect(siteRobotoFlightRows(rsc)).toEqual([ROW]);
    expect(withoutSiteRobotoFlightRow(rsc)).toBe(RSC_BEFORE + RSC_AFTER);
    expect(siteRobotoFlightRows(withoutSiteRobotoFlightRow(rsc))).toEqual([]);
    // Segment payloads put it first, ahead of other hint rows that stay.
    const tree = ROW + ':HL["/assets/fimmick_logo_cropped.png","image"]\n0:{}\n';
    expect(withoutSiteRobotoFlightRow(tree)).toBe(':HL["/assets/fimmick_logo_cropped.png","image"]\n0:{}\n');
  });

  it("removes the escaped row from the inline self.__next_f.push string, keeping the script well formed", () => {
    const html = `<head></head><body>${SCRIPT(RSC_BEFORE + ROW + RSC_AFTER)}<script>self.__next_f.push([1,"9:[]\\n"])</script></body>`;
    expect(siteRobotoFlightRows(html)).toHaveLength(1);
    const out = withoutSiteRobotoFlightRow(html);
    expect(out).toBe(`<head></head><body>${SCRIPT(RSC_BEFORE + RSC_AFTER)}<script>self.__next_f.push([1,"9:[]\\n"])</script></body>`);
    expect(siteRobotoFlightRows(out)).toEqual([]);
    // The string literal still parses and decodes to the rows without the hint.
    const literal = out.match(/push\(\[1,("(?:[^"\\]|\\.)*")\]\)/)![1];
    expect(JSON.parse(literal)).toBe(RSC_BEFORE + RSC_AFTER);
  });

  it("keeps other HL rows, a Roboto name inside other rows, and the Vercel path and ?dpl= variants match", () => {
    const hero = ':HL["/assets/hero/Roboto-VariableFont_wdth,wght.woff2","font",{"crossOrigin":"","type":"font/woff2"}]\n';
    const mention = '7:T40,@font-face{src:url(/_next/static/media/roboto_latin_wght_normal-s.p.x.woff2)}\n';
    expect(siteRobotoFlightRows(hero + mention)).toEqual([]);
    expect(withoutSiteRobotoFlightRow(hero + mention)).toBe(hero + mention);
    const vercel = ':HL["/_next/static/immutable/media/roboto_latin_wght_normal-s.p.156pbqg94im84.woff2?dpl=dpl_5YCP","font",{"crossOrigin":"","type":"font/woff2"}]\n';
    expect(withoutSiteRobotoFlightRow(`1:[]\n${vercel}2:[]\n`)).toBe("1:[]\n2:[]\n");
  });

  it("targets the English and Traditional home pages and keeps the Simplified one", () => {
    expect(PAGES).toEqual(["/en", "/zh-hant"]);
    expect(KEEPS).toEqual(["/zh-hans"]);
  });
});
