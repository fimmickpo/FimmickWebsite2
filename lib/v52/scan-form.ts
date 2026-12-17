/**
 * Copy for the /scan GEO readiness consultation request form (components/v52/forms/ScanLeadForm.tsx), posting to /api/scan
 * (DEVELOPMENT-PLAN C4: decided 21 Nov 2026 to connect it). Every field has a name and an autocomplete
 * token (WCAG 1.3.5); the Industry options reuse the sector labels published in the /cases filter; a
 * hidden honeypot field and the locale are added; #lead-sent and #lead-error follow the form (shown by
 * :target after the no-JavaScript 303, or by ChromeBehavior after a fetch). New strings are in
 * NEW_COPY_FOR_APPROVAL for sign-off.
 */
import type { Locale } from "@/lib/i18n";
import { INDUSTRIES, SOURCES } from "@/lib/lead";

type Option = readonly [value: string, label: string];
type Labels = { name: string; email: string; company: string; url: string; industry: string; source: string; referred: string; phone: string; consent: string; updates: string; button: string };

/** Labels already on the site: the /cases sector filter, plus "Other". */
const INDUSTRY: Record<Locale, Option[]> = {
  en: [["property", "Property"], ["b2b", "B2B"], ["food-beverage", "Food and beverage"], ["hospitality", "Hospitality"], ["ecommerce", "E-commerce"], ["education", "Education"], ["other", "Other"]],
  "zh-hant": [["property", "地產"], ["b2b", "B2B"], ["food-beverage", "餐飲"], ["hospitality", "酒店"], ["ecommerce", "電子商務"], ["education", "教育"], ["other", "其他"]],
  "zh-hans": [["property", "地产"], ["b2b", "B2B"], ["food-beverage", "餐饮"], ["hospitality", "酒店"], ["ecommerce", "电子商务"], ["education", "教育"], ["other", "其他"]],
};

/** New strings, pending T2A.3 copy approval. */
export const NEW_COPY_FOR_APPROVAL = {
  labels: {
    en: {
      name: "Full name",
      company: "Company name",
      url: "Company website",
      source: "How did you hear about FIMMICK?",
      referred: "I was referred by a FIMMICK partner",
      phone: "Phone or WhatsApp (optional)",
    },
    "zh-hant": {
      name: "全名",
      company: "公司名稱",
      url: "公司網站",
      source: "您如何得知 FIMMICK？",
      referred: "本人由 FIMMICK 合作夥伴轉介",
      phone: "電話或 WhatsApp（選填）",
    },
    "zh-hans": {
      name: "全名",
      company: "公司名称",
      url: "公司网站",
      source: "您如何得知 FIMMICK？",
      referred: "本人由 FIMMICK 合作伙伴转介",
      phone: "电话或 WhatsApp（选填）",
    },
  } satisfies Record<Locale, Partial<Labels>>,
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

/** The catalog's current (approved) labels, matched exactly. */
const LABELS: Record<Locale, Labels> = {
  en: { name: "Name", email: "Work email", company: "Company", url: "Website URL", industry: "Industry", source: "How did you hear about us?", referred: "Referred by partner", phone: "WhatsApp / phone (optional)", consent: "I agree to be contacted about this GEO readiness consultation.", updates: "Send me occasional updates on AI and AI search from FIMMICK.", button: "Book a 20-minute consultation" },
  "zh-hant": { name: "姓名", email: "工作電郵", company: "公司", url: "網站", industry: "行業", source: "您如何得知我們？", referred: "經合作夥伴轉介", phone: "WhatsApp／電話（選填）", consent: "本人同意 FIMMICK 就本次 GEO 就緒度諮詢與本人聯絡。", updates: "本人願意接收 FIMMICK 不定期發出的 AI 及 AI 搜尋資訊。", button: "預約 20 分鐘諮詢" },
  "zh-hans": { name: "姓名", email: "工作电邮", company: "公司", url: "网站", industry: "行业", source: "您如何得知我们？", referred: "经合作伙伴转介", phone: "WhatsApp／电话（选填）", consent: "本人同意 FIMMICK 就本次 GEO 就绪度咨询与本人联系。", updates: "本人愿意接收 FIMMICK 不定期发出的 AI 及 AI 搜索资讯。", button: "预约 20 分钟咨询" },
};

/** Everything the scan form shows, for components/v52/forms/ScanLeadForm.tsx (the React form). */
export function scanFormCopy(locale: Locale) {
  const copy = NEW_COPY_FOR_APPROVAL;
  return {
    labels: { ...LABELS[locale], ...copy.labels[locale] },
    industry: INDUSTRY[locale],
    source: copy.source[locale],
    sent: copy.sent[locale],
    error: copy.error[locale],
    honeypot: copy.honeypot[locale],
  };
}

// The option values must stay the ones /api/scan accepts.
for (const list of [...Object.values(INDUSTRY)]) if (list.map(([v]) => v).join() !== INDUSTRIES.join()) throw new Error("scan form: industry values differ from lib/lead.ts");
for (const list of Object.values(NEW_COPY_FOR_APPROVAL.source)) if (list.map(([v]) => v).join() !== SOURCES.join()) throw new Error("scan form: source values differ from lib/lead.ts");
