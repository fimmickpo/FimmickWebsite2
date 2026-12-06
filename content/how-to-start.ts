import { t, type L, type Locale } from "@/lib/i18n";

/** /how-to-start: the page's title, lead and the questions it answers. The page, its FAQPage JSON-LD and
 *  /llms-full.txt all read these, so they always say the same thing. */
export const howToStartCopy = {
  title: { en: "How to start", zh: "如何開始" } as L,
  lead: { en: "Choose one workflow, decide how much FIMMICK should do, and agree a starting scope. Products, transformation and services can be combined — or used on their own.", zh: "選擇一個流程，決定由 FIMMICK 承擔多少工作，再議定起步範圍。產品、轉型及服務可以組合使用，亦可單獨使用。" } as L,
};

export const howToStartFaqs: { q: L; a: L }[] = [
  { q: { en: "Can we buy a service without the platform?", zh: "可以只購買服務而不使用平台嗎？" }, a: { en: "Yes. Services and transformation work can be commissioned on their own.", zh: "可以。服務及轉型工作均可單獨委託。" } },
  { q: { en: "Where are prices?", zh: "價格在哪裏？" }, a: { en: "Scope drives price, so we quote after the scope conversation. Earlier price plans on the previous website no longer apply.", zh: "價格取決於範圍，因此我們會在範圍傾談後報價；舊網站的價格方案已不再適用。" } },
  { q: { en: "Is a demo request a confirmed meeting?", zh: "預約示範是否即確認會面？" }, a: { en: "No. It is a request. We confirm a time with you by email.", zh: "不是，這只是一個要求；我們會以電郵與您確認時間。" } },
];

export const howToStartFaqItems = (locale: Locale) => howToStartFaqs.map((f) => ({ question: t(f.q, locale), answer: t(f.a, locale) }));
