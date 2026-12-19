import { readFileSync } from "node:fs";
import { join } from "node:path";
import { HomeV53Boot } from "@/components/v53/HomeV53Boot";

const MARKUP = {
  en: readFileSync(join(process.cwd(), "content/v53/home-en.html"), "utf8"),
  "zh-hant": readFileSync(join(process.cwd(), "content/v53/home-zh-hant.html"), "utf8"),
} as const;

/**
 * Approved v5.3 Mode A homepage for /en and /zh-hant. Prototype review chrome is omitted.
 * The site Shell supplies navigation and the legal footer. Consultation CTAs go to /{locale}/contact#book.
 */
export function HomeV53({ locale }: { locale: "en" | "zh-hant" }) {
  return (
    <>
      {/* Locale CSS stays in public/ so /zh-hans does not load the v5.3 homepage sheet. */}
      {locale === "en" ? (
        // eslint-disable-next-line @next/next/no-css-tags
        <link rel="stylesheet" href="/fonts/noto-sans-tc.css" />
      ) : null}
      {/* eslint-disable-next-line @next/next/no-css-tags */}
      <link rel="stylesheet" href={`/v53/home-${locale}.css`} />
      <div className="v53-home" data-locale={locale} dangerouslySetInnerHTML={{ __html: MARKUP[locale] }} />
      <HomeV53Boot locale={locale} />
    </>
  );
}
