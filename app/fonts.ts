import localFont from "next/font/local";

/**
 * Self-hosted faces (brand v0.3). Roboto is the Latin face on every route.
 * Noto Sans TC (public/fonts/noto-sans-tc.css) is linked on zh-hant only.
 * Noto Sans SC (public/fonts/noto-sans-sc.css) is linked on zh-hans only, and
 * is the CJK face there, so a Simplified page does not also fetch TC slices.
 * Each unicode-range sheet is about 100 KB, which would push the English
 * stylesheet over the 50 KB services budget if it lived here.
 * No runtime font CDN. Licences: app/fonts/OFL-Roboto.txt, OFL-NotoSansTC.txt,
 * OFL-NotoSansSC.txt (SIL OFL 1.1).
 */

/** UI, body and headings. Variable weight 100–900, Latin. */
export const roboto = localFont({
  src: "./fonts/roboto-latin-wght-normal.woff2",
  variable: "--font-roboto",
  display: "swap",
  weight: "100 900",
  style: "normal",
});

/** Class name that defines the Latin font variable on <html>. */
export const fontVariables = roboto.variable;
