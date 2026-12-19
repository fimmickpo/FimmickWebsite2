"use client";

import { useState } from "react";
import type { Locale } from "@/lib/i18n";
import { PRODUCTS, type ProductCat } from "@/lib/v53/product-catalog";

const COPY: Record<Locale, {
  title: string;
  lead: string;
  path: string;
  book: string;
  scenes: { id: ProductCat; label: string; note: string }[];
}> = {
  en: {
    title: "Find your first step in 15 seconds",
    lead: "Pick the job that matters most. We will highlight a starting set, and your team still decides.",
    path: "Suggested starting path",
    book: "Book a 20-minute consultation",
    scenes: [
      { id: "growth", label: "Win customers faster", note: "Start with search readiness, the website path, and the follow-up that turns interest into a conversation." },
      { id: "brand", label: "Look after brand and content", note: "Start with listening, drafts, and a calendar your team can review before anything is scheduled." },
      { id: "ops", label: "Roll out AI across teams", note: "Start with follow-up, routing, and one place for access, billing, and approvals." },
    ],
  },
  "zh-hant": {
    title: "15 秒找出第一步",
    lead: "先選最急的工作。我們會標出起步組合，是否採用仍由您的團隊決定。",
    path: "建議起步路徑",
    book: "預約 20 分鐘諮詢",
    scenes: [
      { id: "growth", label: "想快啲吸客", note: "由搜尋就緒、網站動線，做到把興趣變成查詢。" },
      { id: "brand", label: "想管好品牌與內容", note: "由公開討論、內容草稿，做到團隊審閱後才排期。" },
      { id: "ops", label: "想跨部門落地 AI", note: "由跟進、分派，做到權限、帳單與審批集中管理。" },
    ],
  },
  "zh-hans": {
    title: "15 秒找出第一步",
    lead: "先选最急的工作。我们会标出起步组合，是否采用仍由您的团队决定。",
    path: "建议起步路径",
    book: "预约 20 分钟咨询",
    scenes: [
      { id: "growth", label: "想更快获客", note: "从搜索就绪、网站动线，做到把兴趣变成查询。" },
      { id: "brand", label: "想管好品牌与内容", note: "从公开讨论、内容草稿，做到团队审阅后才排期。" },
      { id: "ops", label: "想跨部门落地 AI", note: "从跟进、分派，做到权限、账单与审批集中管理。" },
    ],
  },
};

export function ProductStartPicker({ locale }: { locale: Locale }) {
  const copy = COPY[locale];
  const [scene, setScene] = useState<ProductCat | null>(null);
  const picks = scene ? PRODUCTS.filter((product) => product.cat === scene) : [];

  return (
    <div className="v53-start" id="v53-start">
      <h3>{copy.title}</h3>
      <p>{copy.lead}</p>
      <div className="v53-start-scenes" role="group" aria-label={copy.title}>
        {copy.scenes.map((item) => (
          <button
            key={item.id}
            type="button"
            className="v53-start-btn"
            aria-pressed={scene === item.id}
            onClick={() => {
              setScene(item.id);
              window.dispatchEvent(new CustomEvent("v53-hub-focus", { detail: item.id }));
            }}
          >
            {item.label}
          </button>
        ))}
      </div>
      {scene ? (
        <div className="v53-start-path" aria-live="polite">
          <p className="v53-start-kicker">{copy.path}</p>
          <p>{copy.scenes.find((item) => item.id === scene)?.note}</p>
          <ul>
            {picks.map((product) => (
              <li key={product.slug}>
                <a href={`/${locale}/products/${product.slug}`}>{labelFor(product.slug)}</a>
              </li>
            ))}
          </ul>
          <a className="v53-start-book" href={`/${locale}/contact#book`}>{copy.book}</a>
        </div>
      ) : null}
    </div>
  );
}

const NAMES: Record<string, string> = {
  geo: "GEO / AI SEO",
  "ai-website": "AI Website",
  "ad-copilot": "AI Ad Copilot",
  "ai-gtm-os": "AI GTM OS",
  "content-studio": "AI Content Studio",
  "content-calendar": "AI Content Calendar",
  "social-listening": "AI Social Listening",
  "ai-creator-studio": "AI Creator Studio",
  "crm-ops": "AI CRM",
  "ai-ops": "AI Ops",
  aip: "FIMMICK AI Platform",
  "ai-sme-solution": "AI SME Solution",
};

function labelFor(slug: string) {
  return NAMES[slug] ?? slug;
}
