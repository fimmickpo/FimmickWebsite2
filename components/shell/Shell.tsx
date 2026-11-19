import type { ReactNode } from "react";
import { RevealObserver } from "@/components/motion/Reveal";
import { Motion } from "@/components/motion/Motion";
import { ChromeBehavior } from "@/components/v52/ChromeBehavior";
import { LocaleChrome } from "@/components/v52/LocaleChrome";
import { V52Main } from "@/components/v52/V52Main";
import { v52Chrome } from "@/lib/v52/catalog";
import { presentPublicHtml } from "@/lib/v52/public-surface";
import type { LanguageOption } from "./LanguageSwitch";
import { localeMeta, type LegacyLocale, type Locale, zh } from "@/lib/i18n";

export function languageOptions(current: LegacyLocale, available: LegacyLocale[] = ["en", "zh-hant", "zh-hans"]): LanguageOption[] {
  return available.map((code) => ({ code, label: localeMeta[code].label, short: localeMeta[code].short, lang: localeMeta[code].htmlLang, current: code === current }));
}

export function Shell({ locale, pathname, children }: { locale: Locale; pathname: string; children: ReactNode }) {
  const chrome = v52Chrome(locale);
  return (
    <>
      {locale !== "en" && pathname !== `/${locale}` ? (
        // Home serves its own smaller font slices for the catalog and chrome.
        // eslint-disable-next-line @next/next/no-css-tags
        <link rel="stylesheet" href="/fonts/noto-sans-tc.css" precedence="shell" />
      ) : null}
      <LocaleChrome html={chrome.header} pathname={pathname} locale={locale} />
      <V52Main pathname={pathname}>{children}</V52Main>
      <div className="v52-chrome" dangerouslySetInnerHTML={{ __html: presentPublicHtml(chrome.footer, locale) }} />
      <ChromeBehavior />
      <RevealObserver />
      <Motion viewLabel={locale === "en" ? "View" : zh("查看", locale)} />
    </>
  );
}
