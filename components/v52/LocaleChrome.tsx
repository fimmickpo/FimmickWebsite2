import { stripLocale, type Locale } from "@/lib/i18n";
import { chromeAria, localeSwitchCodes, localeSwitchLang, localeSwitchShort } from "@/lib/v52/locale-switch";
import { localeSwitchTarget } from "@/lib/locale-switch-targets";
import { chromeContent } from "@/lib/v52/pages/chrome";
import { ContentTree } from "@/components/v52/pages/ContentTree";
import { CookieSettingsLink } from "@/components/analytics/Gtm";

/**
 * The v5.2 chrome as components (R9). The header (with the mobile menu and sticky bar) and the footer
 * render from typed content (lib/v52/pages/chrome.ts) with the same elements and class names as the
 * catalog chrome. The language navs are LocaleNav, per pathname. There are no inline handlers:
 * ChromeBehavior wires the menu, its groups and the dropdowns. Query, hash and in-app route changes
 * update the language links in ChromeBehavior.
 */
export function LocaleChrome({ pathname, locale }: { pathname: string; locale: Locale }) {
  return (
    <div className="v52-chrome">
      <ContentTree content={chromeContent(locale).header} locale={locale} slots={{ lang: <LocaleNav className="lang" pathname={pathname} />, "mm-lang": <LocaleNav className="mm-lang" pathname={pathname} /> }} />
    </div>
  );
}

export function LocaleFooter({ locale }: { locale: Locale }) {
  return (
    <div className="v52-chrome">
      <ContentTree content={chromeContent(locale).footer} locale={locale} slots={{ "cookie-settings": <CookieSettingsLink locale={locale} /> }} />
    </div>
  );
}

/** Same-page language links (the React form of localeSwitchNav). */
export function LocaleNav({ className, pathname }: { className: string; pathname: string }) {
  const current = (stripLocale(pathname || "/en").locale ?? "en") as Locale;
  return (
    <nav className={className} aria-label={chromeAria[current].language}>
      {localeSwitchCodes.map((code) => (
        <a key={code} href={localeSwitchTarget(pathname, code)} lang={localeSwitchLang[code]} hrefLang={localeSwitchLang[code]} aria-current={code === current ? "true" : undefined}>
          {localeSwitchShort[code]}
        </a>
      ))}
    </nav>
  );
}
