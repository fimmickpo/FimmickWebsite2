"use client";

import { useState } from "react";
import type { Locale } from "@/lib/i18n";

type Loc = Record<Locale, string>;
const t = (locale: Locale, copy: Loc) => copy[locale];

const UI: Record<Locale, { title: string; lead: string; prepare: string; decide: string; hold: string; decided: string }> = {
  en: {
    title: "Try a sample review",
    lead: "Sample data only. AI prepares a draft. Your team decides the next step.",
    prepare: "Prepare draft",
    decide: "Team decides",
    hold: "Waiting for your team",
    decided: "Your team recorded the decision. Nothing was sent or published.",
  },
  "zh-hant": {
    title: "試用示範審閱",
    lead: "只使用示範資料。AI 準備草稿，下一步由您的團隊決定。",
    prepare: "準備草稿",
    decide: "團隊決定",
    hold: "等候團隊決定",
    decided: "團隊已記錄決定。沒有送出或發佈任何內容。",
  },
  "zh-hans": {
    title: "试用示范审阅",
    lead: "只使用示范资料。AI 准备草稿，下一步由您的团队决定。",
    prepare: "准备草稿",
    decide: "团队决定",
    hold: "等候团队决定",
    decided: "团队已记录决定。没有送出或发布任何内容。",
  },
};

type Choice = { id: string; label: Loc; draft: Loc };

const SCENARIOS: Record<string, { name: Loc; choices: Choice[] }> = {
  geo: {
    name: { en: "GEO / AI SEO readiness", "zh-hant": "GEO / AI SEO 就緒度", "zh-hans": "GEO / AI SEO 就绪度" },
    choices: [
      { id: "facts", label: { en: "Official facts", "zh-hant": "官方事實", "zh-hans": "官方事实" }, draft: { en: "Draft: align the homepage facts with the public company page. This checks readiness only.", "zh-hant": "草稿：把首頁事實與公開公司頁對齊。這只檢視就緒程度。", "zh-hans": "草稿：把首页事实与公开公司页对齐。这只检视就绪程度。" } },
      { id: "schema", label: { en: "Structured markup", "zh-hant": "結構化標記", "zh-hans": "结构化标记" }, draft: { en: "Draft: a schema outline for the team to review. No ranking or traffic result is claimed.", "zh-hant": "草稿：一份供團隊審閱的結構化標記大綱。不聲稱排名或流量結果。", "zh-hans": "草稿：一份供团队审阅的结构化标记大纲。不声称排名或流量结果。" } },
    ],
  },
  "ai-website": {
    name: { en: "AI Website path", "zh-hant": "AI Website 動線", "zh-hans": "AI Website 动线" },
    choices: [
      { id: "visit", label: { en: "Visit", "zh-hant": "瀏覽", "zh-hans": "浏览" }, draft: { en: "Draft page: a clear first screen and a readable heading structure.", "zh-hant": "草稿頁：清楚的第一屏與可讀的標題結構。", "zh-hans": "草稿页：清楚的第一屏与可读的标题结构。" } },
      { id: "convert", label: { en: "Enquiry path", "zh-hant": "查詢動線", "zh-hans": "查询动线" }, draft: { en: "Draft page: the enquiry path stays visible. Publishing waits for your team.", "zh-hant": "草稿頁：查詢動線保持可見。發佈前等候您的團隊。", "zh-hans": "草稿页：查询动线保持可见。发布前等候您的团队。" } },
    ],
  },
  "content-studio": {
    name: { en: "AI Content Studio drafts", "zh-hant": "AI Content Studio 草稿", "zh-hans": "AI Content Studio 草稿" },
    choices: [
      { id: "linkedin", label: { en: "LinkedIn draft", "zh-hant": "LinkedIn 草稿", "zh-hans": "LinkedIn 草稿" }, draft: { en: "Sample brand draft in the locked brand tone. It stays a draft until review.", "zh-hant": "示範品牌草稿，語氣已鎖定。審閱前仍是草稿。", "zh-hans": "示范品牌草稿，语气已锁定。审阅前仍是草稿。" } },
      { id: "edm", label: { en: "EDM draft", "zh-hant": "EDM 草稿", "zh-hans": "EDM 草稿" }, draft: { en: "Sample EDM draft. Your team chooses whether to keep, edit, or drop it.", "zh-hant": "示範 EDM 草稿。保留、修改或放棄，由您的團隊決定。", "zh-hans": "示范 EDM 草稿。保留、修改或放弃，由您的团队决定。" } },
    ],
  },
  "content-calendar": {
    name: { en: "AI Content Calendar", "zh-hant": "AI Content Calendar", "zh-hans": "AI Content Calendar" },
    choices: [
      { id: "draft", label: { en: "Tuesday draft", "zh-hant": "週二草稿", "zh-hans": "周二草稿" }, draft: { en: "Sample post is a draft on the calendar. It is not scheduled.", "zh-hant": "示範帖文在日曆上仍是草稿，尚未排期。", "zh-hans": "示范帖文在日历上仍是草稿，尚未排期。" } },
      { id: "review", label: { en: "In review", "zh-hant": "待審項目", "zh-hans": "待审项目" }, draft: { en: "Sample post is waiting at the publishing gate. Facebook and Instagram stay unpublished.", "zh-hant": "示範帖文停在發佈關卡。Facebook 與 Instagram 尚未發佈。", "zh-hans": "示范帖文停在发布关卡。Facebook 与 Instagram 尚未发布。" } },
    ],
  },
  "ad-copilot": {
    name: { en: "AI Ad Copilot", "zh-hant": "AI Ad Copilot", "zh-hans": "AI Ad Copilot" },
    choices: [
      { id: "meta", label: { en: "Meta analysis", "zh-hant": "Meta 分析", "zh-hans": "Meta 分析" }, draft: { en: "Meta stays analysis-only. The sample note suggests a creative to review. Nothing is written back.", "zh-hant": "Meta 只作分析。示範筆記建議一組待審素材。不會寫回帳戶。", "zh-hans": "Meta 只作分析。示范笔记建议一组待审素材。不会写回账户。" } },
      { id: "google", label: { en: "Google Ads note", "zh-hant": "Google Ads 筆記", "zh-hans": "Google Ads 笔记" }, draft: { en: "Sample optimisation note for the media team. The team decides every adjustment.", "zh-hant": "給媒體團隊的示範優化筆記。每項調整由團隊決定。", "zh-hans": "给媒体团队的示范优化笔记。每项调整由团队决定。" } },
    ],
  },
  "social-listening": {
    name: { en: "Public social themes", "zh-hant": "公開社交主題", "zh-hans": "公开社交主题" },
    choices: [
      { id: "fb", label: { en: "Facebook public", "zh-hant": "Facebook 公開討論", "zh-hans": "Facebook 公开讨论" }, draft: { en: "Sample theme from public Facebook discussion. Private messages are out of scope.", "zh-hant": "來自 Facebook 公開討論的示範主題。私人訊息不在範圍內。", "zh-hans": "来自 Facebook 公开讨论的示范主题。私人讯息不在范围内。" } },
      { id: "threads", label: { en: "Instagram and Threads", "zh-hant": "Instagram 與 Threads", "zh-hans": "Instagram 与 Threads" }, draft: { en: "Sample theme from public Instagram and Threads posts only.", "zh-hant": "只來自 Instagram 與 Threads 公開帖文的示範主題。", "zh-hans": "只来自 Instagram 与 Threads 公开帖文的示范主题。" } },
    ],
  },
  "crm-ops": {
    name: { en: "AI CRM follow-up", "zh-hant": "AI CRM 跟進", "zh-hans": "AI CRM 跟进" },
    choices: [
      { id: "enquiry", label: { en: "Sample enquiry", "zh-hant": "示範查詢", "zh-hans": "示范查询" }, draft: { en: "Follow-up draft for Enquiry A. It is not sent.", "zh-hant": "查詢 A 的跟進草稿。尚未送出。", "zh-hans": "查询 A 的跟进草稿。尚未送出。" } },
      { id: "renewal", label: { en: "Sample renewal", "zh-hant": "示範續約", "zh-hans": "示范续约" }, draft: { en: "Renewal reminder draft. Approving it does not send it.", "zh-hant": "續約提醒草稿。批准並不代表已經送出。", "zh-hans": "续约提醒草稿。批准并不代表已经送出。" } },
    ],
  },
  "ai-ops": {
    name: { en: "AI Ops routing", "zh-hant": "AI Ops 分派", "zh-hans": "AI Ops 分派" },
    choices: [
      { id: "handover", label: { en: "Handover", "zh-hant": "交接", "zh-hans": "交接" }, draft: { en: "Sample handover is routed to Owner A for review.", "zh-hant": "示範交接已分派給負責人 A 審閱。", "zh-hans": "示范交接已分派给负责人 A 审阅。" } },
      { id: "routine", label: { en: "Routine task", "zh-hant": "例行工作", "zh-hans": "例行工作" }, draft: { en: "Sample routine task is routed to Owner B. The owner confirms it.", "zh-hant": "示範例行工作已分派給負責人 B，由負責人確認。", "zh-hans": "示范例行工作已分派给负责人 B，由负责人确认。" } },
    ],
  },
  aip: {
    name: { en: "FIMMICK AI Platform gate", "zh-hant": "FIMMICK AI Platform 關卡", "zh-hans": "FIMMICK AI Platform 关卡" },
    choices: [
      { id: "role", label: { en: "Approver role", "zh-hant": "審批角色", "zh-hans": "审批角色" }, draft: { en: "Sample draft waits for the Approver role. Members cannot skip the gate.", "zh-hant": "示範草稿等候審批角色。成員不能跳過關卡。", "zh-hans": "示范草稿等候审批角色。成员不能跳过关卡。" } },
      { id: "version", label: { en: "Version trail", "zh-hant": "版本紀錄", "zh-hans": "版本纪录" }, draft: { en: "Sample version trail shows v1 to v2. The owner still decides.", "zh-hant": "示範版本紀錄顯示 v1 至 v2。仍由負責人決定。", "zh-hans": "示范版本纪录显示 v1 至 v2。仍由负责人决定。" } },
    ],
  },
  "ai-gtm-os": {
    name: { en: "AI GTM OS markets", "zh-hant": "AI GTM OS 市場", "zh-hans": "AI GTM OS 市场" },
    choices: [
      { id: "hk", label: { en: "Hong Kong plan", "zh-hant": "香港計劃", "zh-hans": "香港计划" }, draft: { en: "Sample Hong Kong campaign timing draft. The team sets the date.", "zh-hant": "示範香港活動時間草稿。日期由團隊訂定。", "zh-hans": "示范香港活动时间草稿。日期由团队订定。" } },
      { id: "apac", label: { en: "APAC draft", "zh-hant": "亞太草稿", "zh-hans": "亚太草稿" }, draft: { en: "Sample multilingual note for an APAC market. Nothing is sent.", "zh-hant": "亞太市場的示範多語筆記。沒有送出任何內容。", "zh-hans": "亚太市场的示范多语笔记。没有送出任何内容。" } },
    ],
  },
  "ai-sme-solution": {
    name: { en: "AI SME Solution", "zh-hant": "AI SME Solution", "zh-hans": "AI SME Solution" },
    choices: [
      { id: "content", label: { en: "Content tile", "zh-hant": "內容模組", "zh-hans": "内容模块" }, draft: { en: "Starter workspace prepared a sample content draft.", "zh-hant": "起步工作區已準備一份示範內容草稿。", "zh-hans": "起步工作区已准备一份示范内容草稿。" } },
      { id: "follow", label: { en: "Follow-up tile", "zh-hant": "跟進模組", "zh-hans": "跟进模块" }, draft: { en: "Starter workspace prepared a sample follow-up. The team decides.", "zh-hant": "起步工作區已準備一份示範跟進。由團隊決定。", "zh-hans": "起步工作区已准备一份示范跟进。由团队决定。" } },
    ],
  },
  "ai-creator-studio": {
    name: { en: "AI Creator Studio", "zh-hant": "AI Creator Studio", "zh-hans": "AI Creator Studio" },
    choices: [
      { id: "brief", label: { en: "Campaign brief", "zh-hant": "活動簡報", "zh-hans": "活动简报" }, draft: { en: "Sample campaign brief for a KOC programme. It stays internal.", "zh-hant": "KOC 計劃的示範活動簡報。內容維持內部。", "zh-hans": "KOC 计划的示范活动简报。内容维持内部。" } },
      { id: "koc", label: { en: "Creator submission", "zh-hant": "創作者提交", "zh-hans": "创作者提交" }, draft: { en: "Sample creator submission is in review. Publishing waits for the brand team.", "zh-hant": "示範創作者提交正在審閱。發佈前等候品牌團隊。", "zh-hans": "示范创作者提交正在审阅。发布前等候品牌团队。" } },
    ],
  },
};

export function ProductSimulator({ slug, locale }: { slug: string; locale: Locale }) {
  const scenario = SCENARIOS[slug];
  const ui = UI[locale];
  const [choice, setChoice] = useState(scenario?.choices[0]?.id ?? "");
  const [ready, setReady] = useState(false);
  const [decided, setDecided] = useState(false);
  if (!scenario) return null;
  const current = scenario.choices.find((c) => c.id === choice) ?? scenario.choices[0];

  return (
    <section className="prod-sec v53-sim" id="p-sim" aria-labelledby="p-sim-title">
      <div className="container">
        <h2 id="p-sim-title">{ui.title}</h2>
        <p>{ui.lead}</p>
        <p className="v53-sim-name">{t(locale, scenario.name)}</p>
        <div className="v53-sim-choices" role="group" aria-label={t(locale, scenario.name)}>
          {scenario.choices.map((item) => (
            <button
              key={item.id}
              type="button"
              className="v53-sim-choice"
              aria-pressed={item.id === current.id}
              onClick={() => {
                setChoice(item.id);
                setReady(false);
                setDecided(false);
              }}
            >
              {t(locale, item.label)}
            </button>
          ))}
        </div>
        <div className="v53-sim-actions">
          <button type="button" className="v53-sim-choice" onClick={() => { setReady(true); setDecided(false); }}>
            {ui.prepare}
          </button>
          <button type="button" className="v53-sim-choice" onClick={() => { if (ready) setDecided(true); }} disabled={!ready}>
            {ui.decide}
          </button>
        </div>
        <div className="v53-sim-preview" aria-live="polite">
          <p>{ready ? t(locale, current.draft) : ui.hold}</p>
          {decided ? <p className="v53-sim-status">{ui.decided}</p> : null}
        </div>
      </div>
    </section>
  );
}
