import "@/app/styles/v52-pages.css";
// The locked C2 hero sheet (and the zh-Hans size overrides, scoped to [data-lang="zh-hans"]), bundled
// so experimental.inlineCss inlines it with the rest: after the v5.2 sheets, where its <link> used to load.
import "@/app/styles/hero-c2.css";
import "@/app/styles/hans-hero.css";
import "@/app/styles/visual-layer.css";
import type { Metadata } from "next";
import { preload } from "react-dom";
import { isLocale } from "@/lib/i18n";
import { Shell } from "@/components/shell/Shell";
import { V52Screen, v52Metadata } from "@/components/v52/V52Screen";
import { V52MediaBody } from "@/components/v52/V52MediaBody";
import { resolveLocale } from "@/lib/page";
import { localePath } from "@/lib/v52/server-pathname";
import { notoCore } from "@/lib/noto";
import { HomeV53 } from "@/components/v53/HomeV53";

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  return v52Metadata(locale, "home");
}

export default async function HomePage({ params }: Props) {
  const locale = await resolveLocale(params);
  // Phase 5 audit: the zh-Hant home preloads the two core Noto subsets (lib/noto.ts says why). Home only: its
  // hero heading uses the hero's own fonts, so the earlier swap moves nothing. On pages whose heading mixes
  // Latin and Chinese, the preload made Roboto arrive after the first paint and the heading re-wrapped (CLS
  // 0.157 on SEO/AEO), and those pages were already within budget. zh-Hans pages fetch these files later, as
  // sections below the first screen are drawn; preloaded, they competed with the zh-Hans hero (home LCP 976 →
  // 1,924 ms). Track 1 (T1.1b): zh-Hans pages now inline Noto Sans SC, and its core subsets load as sections
  // draw; do not preload them (the same phase 5 measurement applies).
  if (locale === "zh-hant") for (const href of notoCore) preload(href, { as: "font", type: "font/woff2", crossOrigin: "anonymous" });
  // zh-hans keeps the current v5.2 homepage. /en and /zh-hant land the approved v5.3 preview inside the site Shell.
  if (locale === "en" || locale === "zh-hant") {
    return (
      <Shell locale={locale} pathname={localePath(locale)} mainClassName="v53-shell-main">
        <HomeV53 locale={locale} />
      </Shell>
    );
  }
  return (
    <Shell locale={locale} pathname={localePath(locale)}>
      <V52Screen locale={locale} id="home" body={<V52MediaBody id="home" locale={locale} />} />
    </Shell>
  );
}
