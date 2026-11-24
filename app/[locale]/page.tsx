import "@/app/styles/v52-pages.css";
// The locked C2 hero sheet (and the zh-Hans size overrides, scoped to [data-lang="zh-hans"]), bundled
// so experimental.inlineCss inlines it with the rest: after the v5.2 sheets, where its <link> used to load.
import "@/app/styles/hero-c2.css";
import "@/app/styles/hans-hero.css";
import type { Metadata } from "next";
import { isLocale } from "@/lib/i18n";
import { Shell } from "@/components/shell/Shell";
import { V52Screen, v52Metadata } from "@/components/v52/V52Screen";
import { resolveLocale } from "@/lib/page";
import { localePath } from "@/lib/v52/server-pathname";

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  return v52Metadata(locale, "home");
}

export default async function HomePage({ params }: Props) {
  const locale = await resolveLocale(params);
  return (
    <Shell locale={locale} pathname={localePath(locale)}>
      <V52Screen locale={locale} id="home" />
    </Shell>
  );
}
