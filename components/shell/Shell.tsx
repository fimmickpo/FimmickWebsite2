import type { ReactNode } from "react";
import { RevealObserver } from "@/components/motion/Reveal";
import { Motion } from "@/components/motion/Motion";
import { ChromeBehavior } from "@/components/v52/ChromeBehavior";
import { LocaleChrome, LocaleFooter } from "@/components/v52/LocaleChrome";
import { V52Main } from "@/components/v52/V52Main";
import type { LanguageOption } from "./LanguageSwitch";
import { localeMeta, type LegacyLocale, type Locale, zh } from "@/lib/i18n";

export function languageOptions(current: LegacyLocale, available: LegacyLocale[] = ["en", "zh-hant", "zh-hans"]): LanguageOption[] {
  return available.map((code) => ({ code, label: localeMeta[code].label, short: localeMeta[code].short, lang: localeMeta[code].htmlLang, current: code === current }));
}

export function Shell({ locale, pathname, children, mainClassName }: { locale: Locale; pathname: string; children: ReactNode; mainClassName?: string }) {
  return (
    <>
      <LocaleChrome pathname={pathname} locale={locale} />
      <V52Main pathname={pathname} className={mainClassName}>{children}</V52Main>
      <LocaleFooter locale={locale} />
      <ChromeBehavior />
      <RevealObserver />
      <Motion viewLabel={locale === "en" ? "View" : zh("查看", locale)} />
    </>
  );
}
