/**
 * "Book a 20-minute consultation" (audit fix 2, decided 21 Nov 2026: an on-site booking request form,
 * replacing the mailto: pattern, F02).
 *
 * - rewriteBookingLinks: every link whose text is the booking label and whose href is
 *   mailto:business@fimmick.com (header, mobile menu, sticky bar, hero, cards, closing bands) now goes
 *   to /<locale>/contact#book. Links that say "email" (the address itself, "Email us about
 *   partnerships", seminars) stay mailto. It runs in presentPublicHtml, so pages, chrome and the 404
 *   document all get it; the catalog keeps its approved markup.
 * - The /contact request form (components/v52/forms/BookingForm.tsx, copy from bookingFormCopy) posts to
 *   /api/contact. The scan link stays as the secondary action, and the email and phone links stay below it.
 *
 * Existing labels are reused where the site already has them (the scan form's name, work email,
 * company, phone and updates consent; the booking label as the submit button). New strings are in
 * NEW_BOOKING_COPY_FOR_APPROVAL.
 */
import type { Locale } from "@/lib/i18n";
import { PREFERRED_TIMES } from "@/lib/lead";

export const BOOKING_LABEL: Record<Locale, string> = {
  en: "Book a 20-minute consultation",
  "zh-hant": "預約 20 分鐘諮詢",
  "zh-hans": "预约 20 分钟咨询",
};
const ALL_LABELS = new Set(Object.values(BOOKING_LABEL));

/** The booking label's links, from mailto: to the on-site form. */
export function rewriteBookingLinks(html: string, locale: Locale): string {
  return html.replace(/<a\b([^>]*?)\shref="mailto:business@fimmick\.com"([^>]*)>([\s\S]*?)<\/a>/g, (whole, before: string, after: string, inner: string) => {
    const text = inner.replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim();
    if (!ALL_LABELS.has(text)) return whole;
    return `<a${before} href="/${locale}/contact#book"${after}>${inner}</a>`;
  });
}

type Option = readonly [value: string, label: string];
type BaseLabels = { name: string; email: string; company: string; phone: string; updates: string };

/** New strings, pending T2A.3 copy approval. */
export const NEW_BOOKING_COPY_FOR_APPROVAL = {
  labels: {
    en: { name: "Full name", company: "Company name", phone: "Phone or WhatsApp (optional)" },
    "zh-hant": { name: "全名", company: "公司名稱", phone: "電話或 WhatsApp（選填）" },
    "zh-hans": { name: "全名", company: "公司名称", phone: "电话或 WhatsApp（选填）" },
  } satisfies Record<Locale, Partial<BaseLabels>>,
  preferredTime: { en: "Preferred time to talk (optional)", "zh-hant": "方便通話時段（選填）", "zh-hans": "方便通话时段（选填）" },
  times: {
    en: [["weekday-morning", "Weekday morning (09:00–12:00 HKT)"], ["weekday-afternoon", "Weekday afternoon (12:00–18:00 HKT)"], ["any", "Any time (HKT)"]],
    "zh-hant": [["weekday-morning", "平日上午（09:00–12:00 香港時間）"], ["weekday-afternoon", "平日下午（12:00–18:00 香港時間）"], ["any", "任何時間（香港時間）"]],
    "zh-hans": [["weekday-morning", "工作日上午（09:00–12:00 香港时间）"], ["weekday-afternoon", "工作日下午（12:00–18:00 香港时间）"], ["any", "任何时间（香港时间）"]],
  } satisfies Record<Locale, Option[]>,
  message: {
    en: "What would you like to cover in the 20-minute consultation? (optional)",
    "zh-hant": "您希望 20 分鐘諮詢涵蓋甚麼？（選填）",
    "zh-hans": "您希望 20 分钟咨询涵盖什么？（选填）",
  },
  consent: {
    en: "I agree to be contacted about this enquiry.",
    "zh-hant": "本人同意 FIMMICK 就是次查詢與本人聯絡。",
    "zh-hans": "本人同意 FIMMICK 就本次咨询与本人联系。",
  },
  sent: {
    en: "Thank you. We have your details and will email you to arrange the call. This message does not confirm a meeting.",
    "zh-hant": "謝謝。我們已收到您的資料，會以電郵與您安排通話時間。此訊息不代表會面已獲確認。",
    "zh-hans": "谢谢。我们已收到您的资料，会通过电子邮件与您安排通话时间。此信息不代表已确认会面。",
  },
  error: {
    en: "We could not send your details. Please check the fields and try again, or email",
    "zh-hant": "未能送出您的資料。請檢查各欄後再試，或電郵至",
    "zh-hans": "未能提交您的资料。请检查各栏后重试，或发送电子邮件至",
  },
  honeypot: { en: "Leave this field empty", "zh-hant": "請勿填寫此欄", "zh-hans": "请勿填写此栏" },
};

/** Labels already published on the scan form, except zh-Hans "工作邮箱" (mainland wording; the scan form's "工作电邮" fails the Simplified word check on /contact). */
const LABELS: Record<Locale, BaseLabels> = {
  en: { name: "Name", email: "Work email", company: "Company", phone: "WhatsApp / phone (optional)", updates: "Send me occasional updates on AI and AI search from FIMMICK." },
  "zh-hant": { name: "姓名", email: "工作電郵", company: "公司", phone: "WhatsApp／電話（選填）", updates: "本人願意接收 FIMMICK 不定期發出的 AI 及 AI 搜尋資訊。" },
  "zh-hans": { name: "姓名", email: "工作邮箱", company: "公司", phone: "WhatsApp／电话（选填）", updates: "本人愿意接收 FIMMICK 不定期发出的 AI 及 AI 搜索资讯。" },
};

/** The secondary action next to the booking button: the /scan page, labelled for the GEO consultation option there. */
const SCAN_CTA: Record<Locale, { href: string; label: string }> = {
  en: { href: "/en/scan", label: "Request a GEO consultation" },
  "zh-hant": { href: "/zh-hant/scan", label: "預約 GEO 就緒度諮詢" },
  "zh-hans": { href: "/zh-hans/scan", label: "预约 GEO 就绪度咨询" },
};

/** Everything the booking form shows, for components/v52/forms/BookingForm.tsx (the React form). */
export function bookingFormCopy(locale: Locale) {
  const c = NEW_BOOKING_COPY_FOR_APPROVAL;
  return {
    heading: BOOKING_LABEL[locale],
    labels: { ...LABELS[locale], ...c.labels[locale] },
    preferredTime: c.preferredTime[locale],
    times: c.times[locale],
    message: c.message[locale],
    consent: c.consent[locale],
    sent: c.sent[locale],
    error: c.error[locale],
    honeypot: c.honeypot[locale],
    scan: SCAN_CTA[locale],
  };
}

for (const list of Object.values(NEW_BOOKING_COPY_FOR_APPROVAL.times)) {
  if (list.map(([v]) => v).join() !== PREFERRED_TIMES.join()) throw new Error("booking form: preferred-time values differ from lib/lead.ts");
}
