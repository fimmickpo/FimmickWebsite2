import { t, type L, type Locale } from "@/lib/i18n";

/** /how-to-start: the page's title, lead and the questions it answers. The page, its FAQPage JSON-LD and
 *  /llms-full.txt all read these, so they always say the same thing. */
export const howToStartCopy = {
  title: { en: "How to start", zh: "如何開始" } as L,
  lead: { en: "Choose one workflow. Decide how much of the work you want FIMMICK to handle, then agree on what to cover first. You can combine products, transformation and services or choose any one on its own.", zh: "先選定一個流程，決定您希望 FIMMICK 承擔多少工作，再一起商定先做哪些工作。您可以配搭產品、轉型及服務，亦可單選其中一項。" } as L,
};

export const howToStartFaqs: { q: L; a: L }[] = [
  { q: { en: "Can we buy a service without the platform?", zh: "可以只購買服務而不使用平台嗎？" }, a: { en: "Yes. Services and transformation work can be arranged on their own.", zh: "可以。服務及轉型工作均可單獨安排。" } },
  { q: { en: "Where are prices?", zh: "價格在哪裏？" }, a: { en: "We give you a quote after we discuss what the work will cover. The pricing plans on our previous website no longer apply.", zh: "我們會先與您商討工作範圍，再提供報價。舊網站的收費方案已不再適用。" } },
  { q: { en: "Is a demo request a confirmed meeting?", zh: "預約示範是否即確認會面？" }, a: { en: "No. It is a request. We confirm a time with you by email.", zh: "不是，這只是一個要求；我們會以電郵與您確認時間。" } },
];

export const howToStartFaqItems = (locale: Locale) => howToStartFaqs.map((f) => ({ question: t(f.q, locale), answer: t(f.a, locale) }));
