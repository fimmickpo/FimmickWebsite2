/**
 * Wires the scan-call request form on /scan at render time (DEVELOPMENT-PLAN C4: decided
 * 21 Nov 2026 to connect it to POST /api/scan). The catalog keeps the approved static draft, so the
 * earlier apply-script checks still hold; this layer swaps that exact draft for a working form,
 * like presentPublicHtml strips data-unwired.
 *
 * What changes:
 *   - every field gets a name and an autocomplete token (WCAG 1.3.5), and required fields are marked;
 *   - the Industry options reuse the sector labels already published in the /cases filter;
 *   - a hidden honeypot field and the page locale are added;
 *   - two status messages follow the form, #lead-sent and #lead-error, shown by :target (the
 *     no-JavaScript 303 from /api/scan) or by ChromeBehavior after a fetch.
 * Every existing visible label is kept. New strings (the "How did you hear about us?" options, the
 * two status messages and the honeypot label) are in NEW_COPY_FOR_APPROVAL for sign-off.
 * If the catalog's form changes, wireScanForm throws, so a copy change cannot silently unwire it.
 */
import type { Locale } from "@/lib/i18n";
import { INDUSTRIES, SOURCES } from "@/lib/lead";

type Option = readonly [value: string, label: string];

/** Labels already on the site: the /cases sector filter, plus "Other". */
const INDUSTRY: Record<Locale, Option[]> = {
  en: [["property", "Property"], ["b2b", "B2B"], ["food-beverage", "Food and beverage"], ["hospitality", "Hospitality"], ["ecommerce", "E-commerce"], ["education", "Education"], ["other", "Other"]],
  "zh-hant": [["property", "地產"], ["b2b", "B2B"], ["food-beverage", "餐飲"], ["hospitality", "酒店"], ["ecommerce", "電子商務"], ["education", "教育"], ["other", "其他"]],
  "zh-hans": [["property", "地产"], ["b2b", "B2B"], ["food-beverage", "餐饮"], ["hospitality", "酒店"], ["ecommerce", "电子商务"], ["education", "教育"], ["other", "其他"]],
};

/** New strings, pending copy approval. */
export const NEW_COPY_FOR_APPROVAL = {
  source: {
    en: [["search", "Search engine"], ["ai-assistant", "AI assistant (for example ChatGPT)"], ["social", "Social media"], ["event", "Seminar or event"], ["partner", "Partner"], ["other", "Other"]],
    "zh-hant": [["search", "搜尋引擎"], ["ai-assistant", "AI 助理（例如 ChatGPT）"], ["social", "社交媒體"], ["event", "講座或活動"], ["partner", "合作夥伴"], ["other", "其他"]],
    "zh-hans": [["search", "搜索引擎"], ["ai-assistant", "AI 助理（例如 ChatGPT）"], ["social", "社交媒体"], ["event", "讲座或活动"], ["partner", "合作伙伴"], ["other", "其他"]],
  } satisfies Record<Locale, Option[]>,
  sent: {
    en: "Thank you. We have your details and will email you to arrange the call. This message does not confirm a meeting.",
    "zh-hant": "謝謝。我們已收到您的資料，會以電郵與您安排通話時間。此訊息不代表會面已獲確認。",
    "zh-hans": "谢谢。我们已收到您的资料，会通过电子邮件与您安排通话时间。此信息不代表已确认会面。",
  } satisfies Record<Locale, string>,
  error: {
    en: "We could not send your details. Please check the fields and try again, or email",
    "zh-hant": "未能送出您的資料。請檢查各欄後再試，或電郵至",
    "zh-hans": "未能提交您的资料。请检查各栏后重试，或发送电子邮件至",
  } satisfies Record<Locale, string>,
  honeypot: { en: "Leave this field empty", "zh-hant": "請勿填寫此欄", "zh-hans": "请勿填写此栏" } satisfies Record<Locale, string>,
};

type Labels = { name: string; email: string; company: string; url: string; industry: string; source: string; referred: string; phone: string; consent: string; updates: string; button: string };

/** The catalog's current (approved) labels, matched exactly. */
const LABELS: Record<Locale, Labels> = {
  en: { name: "Name", email: "Work email", company: "Company", url: "Website URL", industry: "Industry", source: "How did you hear about us?", referred: "Referred by partner", phone: "WhatsApp / phone (optional)", consent: "I agree to be contacted about my scan result.", updates: "Send me occasional updates on AI and AI search from FIMMICK.", button: "Book a 20-minute call" },
  "zh-hant": { name: "姓名", email: "工作電郵", company: "公司", url: "網站", industry: "行業", source: "您如何得知我們？", referred: "經合作夥伴轉介", phone: "WhatsApp／電話（選填）", consent: "本人同意 FIMMICK 就體檢結果與本人聯絡。", updates: "本人願意接收 FIMMICK 不定期發出的 AI 及 AI 搜尋資訊。", button: "預約 20 分鐘諮詢" },
  "zh-hans": { name: "姓名", email: "工作电邮", company: "公司", url: "网站", industry: "行业", source: "您如何得知我们？", referred: "经合作伙伴转介", phone: "WhatsApp／电话（选填）", consent: "本人同意 FIMMICK 就体检结果与本人联系。", updates: "本人愿意接收 FIMMICK 不定期发出的 AI 及 AI 搜索资讯。", button: "预约 20 分钟咨询" },
};

/** Everything the scan form shows, for components/v52/forms/ScanLeadForm.tsx (the React form). */
export function scanFormCopy(locale: Locale) {
  const copy = NEW_COPY_FOR_APPROVAL;
  return { labels: LABELS[locale], industry: INDUSTRY[locale], source: copy.source[locale], sent: copy.sent[locale], error: copy.error[locale], honeypot: copy.honeypot[locale] };
}

export function staticScanForm(locale: Locale): string {
  const t = LABELS[locale];
  return (
    `<form class="wl-form" data-static="true" onsubmit="return false">` +
    `<div class="field"><label for="scan-name">${t.name}</label><input id="scan-name"/></div>` +
    `<div class="field"><label for="scan-email">${t.email}</label><input id="scan-email" type="email"/></div>` +
    `<div class="field"><label for="scan-company">${t.company}</label><input id="scan-company"/></div>` +
    `<div class="field"><label for="scan-form-url">${t.url}</label><input id="scan-form-url" type="url"/></div>` +
    `<div class="field"><label for="scan-industry">${t.industry}</label><select id="scan-industry"><option>—</option></select></div>` +
    `<div class="field"><label for="scan-source">${t.source}</label><select id="scan-source"><option>—</option></select></div>` +
    `<div class="field"><label class="chk"><input type="checkbox"/> ${t.referred}</label></div>` +
    `<div class="field"><label for="scan-phone">${t.phone}</label><input id="scan-phone" type="tel"/></div>` +
    `<div class="consents"><label class="chk"><input type="checkbox"/> ${t.consent}</label><label class="chk"><input type="checkbox"/> ${t.updates}</label></div>` +
    `<div class="form-foot"><button class="btn btn-primary" data-static="true" disabled="" type="button">${t.button}</button></div></form>`
  );
}

const options = (list: readonly Option[]) => `<option value="">—</option>${list.map(([value, label]) => `<option value="${value}">${label}</option>`).join("")}`;

export function wiredScanForm(locale: Locale): string {
  const t = LABELS[locale];
  const copy = NEW_COPY_FOR_APPROVAL;
  return (
    `<form class="wl-form" id="scan-lead" action="/api/scan" method="post" data-lead-form="scan">` +
    `<input type="hidden" name="locale" value="${locale}"/>` +
    `<div class="field"><label for="scan-name">${t.name}</label><input id="scan-name" name="name" autocomplete="name" maxlength="100" required=""/></div>` +
    `<div class="field"><label for="scan-email">${t.email}</label><input id="scan-email" name="email" type="email" autocomplete="email" maxlength="200" required=""/></div>` +
    `<div class="field"><label for="scan-company">${t.company}</label><input id="scan-company" name="company" autocomplete="organization" maxlength="150" required=""/></div>` +
    `<div class="field"><label for="scan-form-url">${t.url}</label><input id="scan-form-url" name="website" type="url" autocomplete="url" inputmode="url" maxlength="300" placeholder="https://" required=""/></div>` +
    `<div class="field"><label for="scan-industry">${t.industry}</label><select id="scan-industry" name="industry" required="">${options(INDUSTRY[locale])}</select></div>` +
    `<div class="field"><label for="scan-source">${t.source}</label><select id="scan-source" name="source" required="">${options(copy.source[locale])}</select></div>` +
    `<div class="field"><label class="chk"><input type="checkbox" name="referred"/> ${t.referred}</label></div>` +
    `<div class="field"><label for="scan-phone">${t.phone}</label><input id="scan-phone" name="phone" type="tel" autocomplete="tel" maxlength="30"/></div>` +
    `<div class="field lead-hp" aria-hidden="true"><label for="scan-hp">${copy.honeypot[locale]}</label><input id="scan-hp" name="company_website" tabindex="-1" autocomplete="off"/></div>` +
    `<div class="consents"><label class="chk"><input type="checkbox" name="consent_contact" required=""/> ${t.consent}</label><label class="chk"><input type="checkbox" name="consent_updates"/> ${t.updates}</label></div>` +
    `<div class="form-foot"><button class="btn btn-primary" type="submit">${t.button}</button></div></form>` +
    `<p class="lead-status" id="lead-sent" role="status" tabindex="-1">${copy.sent[locale]}</p>` +
    `<p class="lead-status lead-status-error" id="lead-error" role="alert" tabindex="-1">${copy.error[locale]} <a href="mailto:business@fimmick.com">business@fimmick.com</a>${locale === "en" ? "." : "。"}</p>`
  );
}

/** The scan page body with its static draft form replaced by the working one. */
export function wireScanForm(html: string, locale: Locale): string {
  const before = staticScanForm(locale);
  const found = html.split(before).length - 1;
  if (found !== 1) throw new Error(`scan form (${locale}): expected the approved static form once, found ${found}. Update lib/v52/scan-form.ts with the new labels.`);
  return html.replace(before, wiredScanForm(locale));
}

// The option values must stay the ones /api/scan accepts.
for (const list of [...Object.values(INDUSTRY)]) if (list.map(([v]) => v).join() !== INDUSTRIES.join()) throw new Error("scan form: industry values differ from lib/lead.ts");
for (const list of Object.values(NEW_COPY_FOR_APPROVAL.source)) if (list.map(([v]) => v).join() !== SOURCES.join()) throw new Error("scan form: source values differ from lib/lead.ts");
