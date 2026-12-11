import { describe, expect, it } from "vitest";
import { v52Catalog, v52Description, v52DescriptionTable, v52Doc, v52MetaDoc, weakDescription } from "@/lib/v52/catalog";
import { locales } from "@/lib/i18n";
import { publishedMain } from "../helpers/published";
import legalSource from "@/content/v52/pages/legal.json";
import { SUPERSEDED_LEGAL } from "@/lib/v52/pages/legal";

describe("weakDescription", () => {
  it("rejects a description that is, or starts with, the title", () => {
    expect(weakDescription("Contact — FIMMICK", "Contact — FIMMICK")).toBe("equals the title");
    expect(weakDescription("Contact — FIMMICK", "Contact — FIMMICK. Contact Talk to us")).toBe("starts with the title");
  });
  it("rejects empty and too-short text, with a lower bar for CJK", () => {
    expect(weakDescription("Page", "")).toBe("empty");
    expect(weakDescription("Page", "Too short to be a snippet.")).toBe("shorter than 70 characters");
    expect(weakDescription("Page", "當準客戶搜尋您的業務，或向 AI 工具提問時，網站需要提供清晰、可用的資訊。")).toBeNull();
  });
  it("throws from v52Description instead of padding with body text", () => {
    expect(() => v52Description({ title: "Contact — FIMMICK", description: "Contact — FIMMICK" })).toThrow(/meta description equals the title/);
  });
});

describe("catalog meta descriptions", () => {
  const ids = Object.keys(v52Catalog().pages);
  it.each(locales)("every %s page has its own description, distinct from its title", (locale) => {
    const bad = ids.flatMap((id) => {
      const doc = v52MetaDoc(locale, id);
      const reason = weakDescription(doc.title, doc.description);
      return reason ? [`${id}: ${reason}`] : [];
    });
    expect(bad).toEqual([]);
  });
});

const visible = (html: string) =>
  html
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<span class="tbc"[^>]*>[\s\S]*?<\/span>/g, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&amp;/g, "&")
    .replace(/\s+/g, " ");
const treeText = (n: unknown): string => (typeof n === "string" ? n : Array.isArray(n) ? n.map(treeText).join(" ") : n && typeof n === "object" ? treeText((n as { c?: unknown }).c ?? []) : "");
/**
 * A policy that renders the English body in place of an older locale draft (SUPERSEDED_LEGAL) keeps its
 * locale's approved description, which is still checked against that locale's own text.
 */
const ownLegalText = (id: string, locale: string) =>
  SUPERSEDED_LEGAL[locale as keyof typeof SUPERSEDED_LEGAL]?.includes(id) ? treeText((legalSource as Record<string, Record<string, unknown>>)[id]?.[locale]).replace(/\s+/g, " ") : "";
const sentences = (text: string) => text.split(/(?<=[.!?]["”’)]?)\s+|(?<=[。！？])/).map((s) => s.trim()).filter(Boolean);

describe("content/v52/meta-descriptions.json", () => {
  const table = Object.entries(v52DescriptionTable()).flatMap(([id, byLocale]) => Object.entries(byLocale).map(([locale, text]) => ({ id, locale, text: text as string })));
  /**
   * A Chinese description under 45 characters is one clause: accepted by weakDescription, but too thin
   * for a search snippet, so the table may extend it with further sentences from the same page.
   */
  const thin = (text: string) => /[㐀-鿿]/.test(text) && text.trim().length < 45;
  it("only replaces descriptions that are weak (the page title, or too short) or thin", () => {
    const cat = v52Catalog();
    const notTitle = table.filter(({ id, locale }) => {
      const doc = v52Doc(locale as (typeof locales)[number], id);
      if (locale === "zh-hans" && !cat.hans[id]) return true;
      return weakDescription(doc.title, doc.description) === null && !thin(doc.description);
    });
    expect(notTitle.map(({ id, locale }) => `${id} ${locale}`)).toEqual([]);
  });
  it("writes no new copy: every sentence appears verbatim in the page body or its approved description", () => {
    // Approved zh-hant metas whose sentence boundary differs from the page body: the customer-experience
    // body continues after a semicolon, and the workflow body keeps the held wording without 「由」.
    const approvedBoundary = new Set([
      "services/customer-experience zh-hant: FIMMICK 的客戶體驗工作，着重為客戶提供清晰的回答路徑，並確定下一步行動。",
      "services/workflow-automation zh-hant: AI 負責準備；由獲授權人員簽署。",
    ]);
    const missing = table.flatMap(({ id, locale, text }) => {
      const doc = v52Doc(locale as (typeof locales)[number], id);
      const body = `${visible(publishedMain(locale as (typeof locales)[number], id))} ${doc.description} ${ownLegalText(id, locale)}`;
      return sentences(text).filter((s) => !body.includes(s)).map((s) => `${id} ${locale}: ${s}`);
    }).filter((row) => !approvedBoundary.has(row));
    expect(missing).toEqual([]);
  });
});
