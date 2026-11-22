/**
 * "Book a 20-minute call" (audit fix 2, decided 21 Nov 2026: an on-site booking request form,
 * replacing the mailto: pattern, F02).
 *
 * - rewriteBookingLinks: every link whose text is the booking label and whose href is
 *   mailto:business@fimmick.com (header, mobile menu, sticky bar, hero, cards, closing bands) now goes
 *   to /<locale>/contact#book. Links that say "email" (the address itself, "Email us about
 *   partnerships", seminars) stay mailto. It runs in presentPublicHtml, so pages, chrome and the 404
 *   document all get it; the catalog keeps its approved markup.
 * - wireContactForm: on /contact, the approved "Book a 20-minute call" button pair becomes the request
 *   form, posting to /api/contact. The scan link stays as the secondary action, and the email and phone
 *   links stay below it.
 *
 * Existing labels are reused where the site already has them (the scan form's name, work email,
 * company, phone and updates consent; the booking label as the submit button). New strings are in
 * NEW_BOOKING_COPY_FOR_APPROVAL. If the catalog's contact markup changes, wireContactForm throws.
 */
import type { Locale } from "@/lib/i18n";
import { PREFERRED_TIMES } from "@/lib/lead";

export const BOOKING_LABEL: Record<Locale, string> = {
  en: "Book a 20-minute call",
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

/** New strings, pending copy approval. */
export const NEW_BOOKING_COPY_FOR_APPROVAL = {
  preferredTime: { en: "Preferred time (optional)", "zh-hant": "方便時段（選填）", "zh-hans": "方便时段（选填）" },
  times: {
    en: [["weekday-morning", "Weekday morning (HKT)"], ["weekday-afternoon", "Weekday afternoon (HKT)"], ["any", "Any time"]],
    "zh-hant": [["weekday-morning", "平日上午（香港時間）"], ["weekday-afternoon", "平日下午（香港時間）"], ["any", "任何時間"]],
    "zh-hans": [["weekday-morning", "工作日上午（香港时间）"], ["weekday-afternoon", "工作日下午（香港时间）"], ["any", "任何时间"]],
  } satisfies Record<Locale, Option[]>,
  message: { en: "What would you like to discuss? (optional)", "zh-hant": "您想商討甚麼？（選填）", "zh-hans": "您想讨论什么？（选填）" },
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
const LABELS: Record<Locale, { name: string; email: string; company: string; phone: string; updates: string }> = {
  en: { name: "Name", email: "Work email", company: "Company", phone: "WhatsApp / phone (optional)", updates: "Send me occasional updates on AI and AI search from FIMMICK." },
  "zh-hant": { name: "姓名", email: "工作電郵", company: "公司", phone: "WhatsApp／電話（選填）", updates: "本人願意接收 FIMMICK 不定期發出的 AI 及 AI 搜尋資訊。" },
  "zh-hans": { name: "姓名", email: "工作邮箱", company: "公司", phone: "WhatsApp／电话（选填）", updates: "本人愿意接收 FIMMICK 不定期发出的 AI 及 AI 搜索资讯。" },
};

/** The approved secondary action next to the booking button (labels as published). */
const SCAN_CTA: Record<Locale, { href: string; label: string }> = {
  en: { href: "/en/scan", label: "Get your free AI-readiness scan" },
  "zh-hant": { href: "/zh-hant/scan", label: "免費 AI 搜尋就緒度體檢" },
  "zh-hans": { href: "/zh-hans/scan", label: "免费体检您的网站" },
};
const SCAN_LINK = Object.fromEntries(Object.entries(SCAN_CTA).map(([l, c]) => [l, `<a class="btn btn-secondary" href="${c.href}">${c.label}</a>`])) as Record<Locale, string>;

/** Everything the booking form shows, for components/v52/forms/BookingForm.tsx (the React form). */
export function bookingFormCopy(locale: Locale) {
  const c = NEW_BOOKING_COPY_FOR_APPROVAL;
  return {
    heading: BOOKING_LABEL[locale],
    labels: LABELS[locale],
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

/** The approved section, after rewriteBookingLinks has pointed its button at #book. */
export function approvedCallSection(locale: Locale): string {
  const label = BOOKING_LABEL[locale];
  return `<section class="prod-sec" data-static="true" id="call"><h2>${label}</h2><div class="ctas"><a class="btn btn-primary" href="/${locale}/contact#book">${label}</a>${SCAN_LINK[locale]}</div></section>`;
}

export function bookingForm(locale: Locale): string {
  const t = LABELS[locale];
  const c = NEW_BOOKING_COPY_FOR_APPROVAL;
  const times = `<option value="">—</option>${c.times[locale].map(([v, l]) => `<option value="${v}">${l}</option>`).join("")}`;
  return (
    `<section class="prod-sec" id="call"><h2>${BOOKING_LABEL[locale]}</h2>` +
    `<form class="wl-form" id="book" action="/api/contact" method="post" data-lead-form="call" data-status="book">` +
    `<input type="hidden" name="locale" value="${locale}"/>` +
    `<div class="field"><label for="book-name">${t.name}</label><input id="book-name" name="name" autocomplete="name" maxlength="100" required=""/></div>` +
    `<div class="field"><label for="book-email">${t.email}</label><input id="book-email" name="email" type="email" autocomplete="email" maxlength="200" required=""/></div>` +
    `<div class="field"><label for="book-company">${t.company}</label><input id="book-company" name="company" autocomplete="organization" maxlength="150" required=""/></div>` +
    `<div class="field"><label for="book-phone">${t.phone}</label><input id="book-phone" name="phone" type="tel" autocomplete="tel" maxlength="30"/></div>` +
    `<div class="field"><label for="book-time">${c.preferredTime[locale]}</label><select id="book-time" name="preferred_time">${times}</select></div>` +
    `<div class="field field-wide"><label for="book-message">${c.message[locale]}</label><textarea id="book-message" name="message" rows="4" maxlength="2000"></textarea></div>` +
    `<div class="field lead-hp" aria-hidden="true"><label for="book-hp">${c.honeypot[locale]}</label><input id="book-hp" name="company_website" tabindex="-1" autocomplete="off"/></div>` +
    `<div class="consents"><label class="chk"><input type="checkbox" name="consent_contact" required=""/> ${c.consent[locale]}</label><label class="chk"><input type="checkbox" name="consent_updates"/> ${t.updates}</label></div>` +
    `<div class="form-foot"><button class="btn btn-primary" type="submit">${BOOKING_LABEL[locale]}</button>${SCAN_LINK[locale]}</div></form>` +
    `<p class="lead-status" id="book-sent" role="status" tabindex="-1">${c.sent[locale]}</p>` +
    `<p class="lead-status lead-status-error" id="book-error" role="alert" tabindex="-1">${c.error[locale]} <a href="mailto:business@fimmick.com">business@fimmick.com</a>${locale === "en" ? "." : "。"}</p>` +
    `</section>`
  );
}

/** The contact page body with the approved button pair replaced by the request form. */
export function wireContactForm(html: string, locale: Locale): string {
  const before = approvedCallSection(locale);
  const found = html.split(before).length - 1;
  if (found !== 1) throw new Error(`contact booking form (${locale}): expected the approved call section once, found ${found}. Update lib/v52/booking.ts.`);
  return html.replace(before, bookingForm(locale));
}

for (const list of Object.values(NEW_BOOKING_COPY_FOR_APPROVAL.times)) {
  if (list.map(([v]) => v).join() !== PREFERRED_TIMES.join()) throw new Error("booking form: preferred-time values differ from lib/lead.ts");
}
