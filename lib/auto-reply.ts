/**
 * Acknowledgement email for the lead forms (R13): after a request has reached LEAD_WEBHOOK_URL, the
 * person who sent it gets a short reply in the page language, through Resend's HTTP API (plain fetch, no
 * SDK). Active only with RESEND_API_KEY and LEAD_REPLY_FROM (a sender on a domain verified in Resend,
 * e.g. "FIMMICK <hello@mail.fimmick.com>"); LEAD_REPLY_TO overrides the reply-to (business@fimmick.com).
 *
 * The message carries no text from the form, not even the name: anyone can type any address into a form,
 * so the reply must not be usable to send chosen words to a stranger. The rate limit and the honeypot
 * apply before it, and it is sent only for a request that was actually delivered. A failure is logged
 * and never changes the form's answer.
 */
import type { Locale } from "@/lib/i18n";
import { toHans } from "@/lib/hans";

type Text = { en: string; "zh-hant": string };

/** Drafted to the brand guideline (書面語, 您, no "!", no promised response time). Pending sign-off. */
export const NEW_AUTO_REPLY_COPY_FOR_APPROVAL = {
  subject: { en: "FIMMICK: we have received your request", "zh-hant": "FIMMICK：我們已收到您的要求" },
  body: {
    en: [
      "Hello,",
      "",
      "Thank you for contacting FIMMICK. We have received your request, and a member of our team will reply by email to arrange a time.",
      "",
      "To add anything, reply to this email or write to business@fimmick.com.",
      "",
      "FIMMICK",
      "https://www.fimmick.com",
      "",
      "You are receiving this one message because this address was entered in a form on fimmick.com. If that was not you, you can ignore it.",
    ].join("\n"),
    "zh-hant": [
      "您好：",
      "",
      "感謝您聯絡 FIMMICK。我們已收到您的要求，團隊同事會以電郵回覆並安排時間。",
      "",
      "如需補充資料，請直接回覆此電郵，或寫信至 business@fimmick.com。",
      "",
      "FIMMICK",
      "https://www.fimmick.com",
      "",
      "由於此電郵地址曾於 fimmick.com 的表格中填寫，您會收到這一封電郵。如非您本人填寫，請忽略此電郵。",
    ].join("\n"),
  },
} satisfies Record<string, Text>;

const pick = (text: Text, locale: Locale) => (locale === "en" ? text.en : locale === "zh-hans" ? toHans(text["zh-hant"]) : text["zh-hant"]);

export function autoReplyConfig(env: Record<string, string | undefined> = process.env) {
  const key = env.RESEND_API_KEY;
  const from = env.LEAD_REPLY_FROM;
  return key && from ? { key, from, replyTo: env.LEAD_REPLY_TO || "business@fimmick.com" } : null;
}

export function autoReplyMessage(to: string, locale: Locale, from: string, replyTo: string) {
  return { from, to: [to], reply_to: replyTo, subject: pick(NEW_AUTO_REPLY_COPY_FOR_APPROVAL.subject, locale), text: pick(NEW_AUTO_REPLY_COPY_FOR_APPROVAL.body, locale) };
}

/** Sends the acknowledgement; "skipped" when not configured. Never throws. */
export async function sendAutoReply(to: string, locale: Locale, env: Record<string, string | undefined> = process.env, timeoutMs = 3000): Promise<"sent" | "skipped" | "failed"> {
  const config = autoReplyConfig(env);
  if (!config) return "skipped";
  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { authorization: `Bearer ${config.key}`, "content-type": "application/json" },
      body: JSON.stringify(autoReplyMessage(to, locale, config.from, config.replyTo)),
      signal: AbortSignal.timeout(timeoutMs),
      cache: "no-store",
    });
    return response.ok ? "sent" : "failed";
  } catch {
    return "failed";
  }
}
