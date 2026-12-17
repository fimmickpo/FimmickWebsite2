import type { Locale } from "@/lib/i18n";
import { COMPANY_SIZES, TIMELINES } from "@/lib/lead";

type Option = readonly [value: string, label: string];

/** T2A.3 optional qualification copy, pending copy, privacy and legal approval. */
export const NEW_QUALIFICATION_COPY_FOR_APPROVAL = {
  companySize: {
    en: "Company size (optional)",
    "zh-hant": "公司規模（選填）",
    "zh-hans": "公司规模（选填）",
  } satisfies Record<Locale, string>,
  companySizes: {
    en: [
      ["1-50", "1–50 people"],
      ["51-200", "51–200 people"],
      ["201-1000", "201–1,000 people"],
      ["1001-plus", "1,001+ people"],
    ],
    "zh-hant": [
      ["1-50", "1–50 人"],
      ["51-200", "51–200 人"],
      ["201-1000", "201–1,000 人"],
      ["1001-plus", "1,001 人以上"],
    ],
    "zh-hans": [
      ["1-50", "1–50 人"],
      ["51-200", "51–200 人"],
      ["201-1000", "201–1,000 人"],
      ["1001-plus", "1,001 人以上"],
    ],
  } satisfies Record<Locale, Option[]>,
  timeline: {
    en: "When are you looking to start? (optional)",
    "zh-hant": "您計劃何時開始？（選填）",
    "zh-hans": "您计划何时开始？（选填）",
  } satisfies Record<Locale, string>,
  timelines: {
    en: [
      ["exploring", "Just exploring"],
      ["within-3-months", "Within 3 months"],
      ["within-6-months", "Within 6 months"],
      ["not-sure", "Not sure yet"],
    ],
    "zh-hant": [
      ["exploring", "仍在了解"],
      ["within-3-months", "3 個月內"],
      ["within-6-months", "6 個月內"],
      ["not-sure", "尚未確定"],
    ],
    "zh-hans": [
      ["exploring", "仍在了解"],
      ["within-3-months", "3 个月内"],
      ["within-6-months", "6 个月内"],
      ["not-sure", "尚未确定"],
    ],
  } satisfies Record<Locale, Option[]>,
};

export function qualificationFormCopy(locale: Locale) {
  const copy = NEW_QUALIFICATION_COPY_FOR_APPROVAL;
  return {
    companySize: copy.companySize[locale],
    companySizes: copy.companySizes[locale],
    timeline: copy.timeline[locale],
    timelines: copy.timelines[locale],
  };
}

for (const list of Object.values(NEW_QUALIFICATION_COPY_FOR_APPROVAL.companySizes)) {
  if (list.map(([value]) => value).join() !== COMPANY_SIZES.join()) throw new Error("qualification form: company-size values differ from lib/lead.ts");
}
for (const list of Object.values(NEW_QUALIFICATION_COPY_FOR_APPROVAL.timelines)) {
  if (list.map(([value]) => value).join() !== TIMELINES.join()) throw new Error("qualification form: timeline values differ from lib/lead.ts");
}
