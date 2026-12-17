/**
 * Lead forms. Scan-call request (the "Go through your result with us" form on /scan): field rules shared by
 * the API route and its tests. The working form's markup is lib/v52/scan-form.ts; its field names and
 * option values must match these (that module checks the option values when it loads).
 */
import { locales, type Locale } from "@/lib/i18n";
import { parseLeadAttribution, type LeadAttribution } from "@/lib/lead-attribution";

/** Option values. Labels are per locale in the catalog markup. */
export const INDUSTRIES = ["property", "b2b", "food-beverage", "hospitality", "ecommerce", "education", "other"] as const;
export const SOURCES = ["search", "ai-assistant", "social", "event", "partner", "other"] as const;
export const COMPANY_SIZES = ["1-50", "51-200", "201-1000", "1001-plus"] as const;
export const TIMELINES = ["exploring", "within-3-months", "within-6-months", "not-sure"] as const;

export type ScanLead = LeadAttribution & {
  locale: Locale;
  name: string;
  email: string;
  company: string;
  website: string;
  industry: (typeof INDUSTRIES)[number];
  source: (typeof SOURCES)[number];
  companySize: (typeof COMPANY_SIZES)[number] | "";
  timeline: (typeof TIMELINES)[number] | "";
  referredByPartner: boolean;
  phone: string;
  consentContact: true;
  consentUpdates: boolean;
};

export type LeadField =
  | "name"
  | "email"
  | "company"
  | "website"
  | "industry"
  | "source"
  | "companySize"
  | "timeline"
  | "phone"
  | "consentContact"
  | "locale";

export type LeadResult = { ok: true; lead: ScanLead; spam: boolean } | { ok: false; errors: LeadField[] };

/** Hidden field real visitors never fill. A filled one is accepted silently and not delivered. */
export const HONEYPOT = "company_website";

const EMAIL = /^[^\s@<>()[\]\\,;:"]+@[^\s@<>()[\]\\,;:"]+\.[^\s@<>()[\]\\,;:"]{2,}$/;
const PHONE = /^[+()\-.\s\d]{6,30}$/;

type Input = Record<string, unknown>;

const text = (input: Input, key: string, max: number) => {
  const value = input[key];
  if (typeof value !== "string") return "";
  // No control characters (header or CSV injection downstream); collapse runs of whitespace.
  return value.replace(/[\u0000-\u001f\u007f]/g, " ").replace(/\s+/g, " ").trim().slice(0, max + 1);
};
const checked = (input: Input, key: string) => {
  const value = input[key];
  return value === true || value === "on" || value === "true" || value === "1" || value === "yes";
};

/** Accepts "example.com" as well as a full URL; only http and https are allowed. */
export function normaliseWebsite(value: string): string | null {
  if (!value) return null;
  const withScheme = /^[a-z][a-z\d+.-]*:/i.test(value) ? value : `https://${value}`;
  try {
    const url = new URL(withScheme);
    if (url.protocol !== "http:" && url.protocol !== "https:") return null;
    if (!url.hostname.includes(".") || url.username || url.password) return null;
    return url.toString();
  } catch {
    return null;
  }
}

export function parseScanLead(input: Input): LeadResult {
  const errors: LeadField[] = [];
  const locale = text(input, "locale", 10);
  const name = text(input, "name", 100);
  const email = text(input, "email", 200).toLowerCase();
  const company = text(input, "company", 150);
  const websiteRaw = text(input, "website", 300);
  const website = normaliseWebsite(websiteRaw);
  const industry = text(input, "industry", 40);
  const source = text(input, "source", 40);
  const companySize = text(input, "company_size", 40);
  const timeline = text(input, "timeline", 40);
  const phone = text(input, "phone", 30);

  if (!(locales as readonly string[]).includes(locale)) errors.push("locale");
  if (!name || name.length > 100) errors.push("name");
  if (!EMAIL.test(email) || email.length > 200) errors.push("email");
  if (!company || company.length > 150) errors.push("company");
  if (!website || websiteRaw.length > 300) errors.push("website");
  // Both selects are required on the form (only the phone field is labelled optional).
  if (!(INDUSTRIES as readonly string[]).includes(industry)) errors.push("industry");
  if (!(SOURCES as readonly string[]).includes(source)) errors.push("source");
  if (companySize && !(COMPANY_SIZES as readonly string[]).includes(companySize)) errors.push("companySize");
  if (timeline && !(TIMELINES as readonly string[]).includes(timeline)) errors.push("timeline");
  if (phone && !PHONE.test(phone)) errors.push("phone");
  if (!checked(input, "consent_contact")) errors.push("consentContact");
  if (errors.length) return { ok: false, errors };

  return {
    ok: true,
    spam: text(input, HONEYPOT, 300).length > 0,
    lead: {
      locale: locale as Locale,
      name,
      email,
      company,
      website: website as string,
      industry: industry as ScanLead["industry"],
      source: source as ScanLead["source"],
      companySize: companySize as ScanLead["companySize"],
      timeline: timeline as ScanLead["timeline"],
      referredByPartner: checked(input, "referred"),
      phone,
      consentContact: true,
      consentUpdates: checked(input, "consent_updates"),
      ...parseLeadAttribution(input, "scan"),
    },
  };
}

/**
 * Call request (the "Book a 20-minute consultation" form on /contact#book, lib/v52/booking.ts): name, work
 * email, company, optional phone, optional preferred time, optional message, contact consent.
 */
export const PREFERRED_TIMES = ["weekday-morning", "weekday-afternoon", "any"] as const;

export type CallLead = LeadAttribution & {
  locale: Locale;
  name: string;
  email: string;
  company: string;
  phone: string;
  companySize: (typeof COMPANY_SIZES)[number] | "";
  timeline: (typeof TIMELINES)[number] | "";
  preferredTime: (typeof PREFERRED_TIMES)[number] | "";
  message: string;
  consentContact: true;
  consentUpdates: boolean;
};

export type CallField =
  | "name"
  | "email"
  | "company"
  | "phone"
  | "companySize"
  | "timeline"
  | "preferredTime"
  | "message"
  | "consentContact"
  | "locale";

export function parseCallLead(input: Input): { ok: true; lead: CallLead; spam: boolean } | { ok: false; errors: CallField[] } {
  const errors: CallField[] = [];
  const locale = text(input, "locale", 10);
  const name = text(input, "name", 100);
  const email = text(input, "email", 200).toLowerCase();
  const company = text(input, "company", 150);
  const phone = text(input, "phone", 30);
  const companySize = text(input, "company_size", 40);
  const timeline = text(input, "timeline", 40);
  const preferredTime = text(input, "preferred_time", 40);
  const message = text(input, "message", 2000);

  if (!(locales as readonly string[]).includes(locale)) errors.push("locale");
  if (!name || name.length > 100) errors.push("name");
  if (!EMAIL.test(email) || email.length > 200) errors.push("email");
  if (!company || company.length > 150) errors.push("company");
  if (phone && !PHONE.test(phone)) errors.push("phone");
  if (companySize && !(COMPANY_SIZES as readonly string[]).includes(companySize)) errors.push("companySize");
  if (timeline && !(TIMELINES as readonly string[]).includes(timeline)) errors.push("timeline");
  if (preferredTime && !(PREFERRED_TIMES as readonly string[]).includes(preferredTime)) errors.push("preferredTime");
  if (message.length > 2000) errors.push("message");
  if (!checked(input, "consent_contact")) errors.push("consentContact");
  if (errors.length) return { ok: false, errors };

  return {
    ok: true,
    spam: text(input, HONEYPOT, 300).length > 0,
    lead: {
      locale: locale as Locale,
      name,
      email,
      company,
      phone,
      companySize: companySize as CallLead["companySize"],
      timeline: timeline as CallLead["timeline"],
      preferredTime: preferredTime as CallLead["preferredTime"],
      message,
      consentContact: true,
      consentUpdates: checked(input, "consent_updates"),
      ...parseLeadAttribution(input, "call"),
    },
  };
}
