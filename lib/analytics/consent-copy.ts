import type { Locale } from "@/lib/i18n";

/**
 * Consent banner copy (EU/EEA, UK and mainland China visitors only; lib/analytics/consent.mjs).
 * New strings, drafted to the brand guideline (書面語, 您, no exclamation marks): pending sign-off with
 * the PDPO/consent wording (D8). zh-Hans is the zh-Hant line through lib/hans.ts
 * (tests/unit/consent.test.ts checks it).
 */
export const NEW_CONSENT_COPY_FOR_APPROVAL = {
  label: { en: "Cookie choice", "zh-hant": "Cookie 選擇", "zh-hans": "Cookie 选择" },
  text: {
    en: "We use analytics cookies to understand how people use this site. They stay off unless you allow them.",
    "zh-hant": "我們使用分析 Cookie 了解訪客如何使用本網站。除非您允許，否則不會啟用。",
    "zh-hans": "我们使用分析 Cookie 了解访客如何使用本网站。除非您允许，否则不会启用。",
  },
  policy: { en: "Cookie policy", "zh-hant": "Cookie 政策", "zh-hans": "Cookie 政策" },
  allow: { en: "Allow analytics", "zh-hant": "允許分析", "zh-hans": "允许分析" },
  decline: { en: "Decline", "zh-hant": "拒絕", "zh-hans": "拒绝" },
  // The footer link that reopens the banner (any visitor, wherever analytics runs).
  settings: { en: "Cookie settings", "zh-hant": "Cookie 設定", "zh-hans": "Cookie 设定" },
} as const satisfies Record<string, Record<Locale, string>>;

export type ConsentCopy = { label: string; text: string; policy: string; allow: string; decline: string };

export function consentCopy(locale: Locale): ConsentCopy {
  const c = NEW_CONSENT_COPY_FOR_APPROVAL;
  return { label: c.label[locale], text: c.text[locale], policy: c.policy[locale], allow: c.allow[locale], decline: c.decline[locale] };
}
