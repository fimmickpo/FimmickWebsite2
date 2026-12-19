"use client";

import { useState } from "react";
import type { Locale } from "@/lib/i18n";

type Loc = Record<Locale, string>;
const t = (locale: Locale, copy: Loc) => copy[locale];

const UI: Record<Locale, { title: string; lead: string; prepare: string; decide: string; hold: string }> = {
  en: {
    title: "Try a sample review",
    lead: "AI prepares the draft. Your team decides the next step.",
    prepare: "Prepare draft",
    decide: "Team decides",
    hold: "Choose a scenario, then let AI prepare the draft.",
  },
  "zh-hant": {
    title: "試用示範審閱",
    lead: "AI 準備草稿，下一步由您的團隊決定。",
    prepare: "準備草稿",
    decide: "團隊決定",
    hold: "先選一個情境，再讓 AI 準備草稿。",
  },
  "zh-hans": {
    title: "试用示范审阅",
    lead: "AI 准备草稿，下一步由您的团队决定。",
    prepare: "准备草稿",
    decide: "团队决定",
    hold: "先选一个情境，再让 AI 准备草稿。",
  },
};

type Choice = { id: string; label: Loc };

const SCENARIOS: Record<string, { name: Loc; choices: Choice[]; decided: Loc }> = {
  geo: {
    name: { en: "GEO / AI SEO readiness", "zh-hant": "GEO / AI SEO 就緒度", "zh-hans": "GEO / AI SEO 就绪度" },
    choices: [
      { id: "facts", label: { en: "Official facts", "zh-hant": "官方事實", "zh-hans": "官方事实" } },
      { id: "schema", label: { en: "Structured markup", "zh-hant": "結構化標記", "zh-hans": "结构化标记" } },
    ],
    decided: { en: "Your team marked the page ready for the next site update.", "zh-hant": "團隊已把此頁標為可排入下一次網站更新。", "zh-hans": "团队已把此页标为可排入下一次网站更新。" },
  },
  "ai-website": {
    name: { en: "AI Website path", "zh-hant": "AI Website 動線", "zh-hans": "AI Website 动线" },
    choices: [
      { id: "visit", label: { en: "Visit", "zh-hant": "瀏覽", "zh-hans": "浏览" } },
      { id: "convert", label: { en: "Enquiry path", "zh-hant": "查詢動線", "zh-hans": "查询动线" } },
    ],
    decided: { en: "Your team approved the visit path through to the consultation button.", "zh-hant": "團隊已確認由瀏覽走到諮詢按鈕的動線。", "zh-hans": "团队已确认由浏览走到咨询按钮的动线。" },
  },
  "content-studio": {
    name: { en: "AI Content Studio drafts", "zh-hant": "AI Content Studio 草稿", "zh-hans": "AI Content Studio 草稿" },
    choices: [
      { id: "linkedin", label: { en: "LinkedIn draft", "zh-hant": "LinkedIn 草稿", "zh-hans": "LinkedIn 草稿" } },
      { id: "edm", label: { en: "EDM draft", "zh-hant": "EDM 草稿", "zh-hans": "EDM 草稿" } },
    ],
    decided: { en: "Brand tone stayed locked. Your team marked the draft ready to schedule.", "zh-hant": "品牌語氣維持鎖定。團隊已把草稿標為可排期。", "zh-hans": "品牌语气维持锁定。团队已把草稿标为可排期。" },
  },
  "content-calendar": {
    name: { en: "AI Content Calendar", "zh-hant": "AI Content Calendar", "zh-hans": "AI Content Calendar" },
    choices: [
      { id: "draft", label: { en: "Tuesday draft", "zh-hant": "週二草稿", "zh-hans": "周二草稿" } },
      { id: "review", label: { en: "In review", "zh-hant": "待審項目", "zh-hans": "待审项目" } },
    ],
    decided: { en: "Your team moved the Tuesday item from pending to scheduled.", "zh-hant": "團隊已把週二項目由待審改為已排期。", "zh-hans": "团队已把周二项目由待审改为已排期。" },
  },
  "ad-copilot": {
    name: { en: "AI Ad Copilot", "zh-hant": "AI Ad Copilot", "zh-hans": "AI Ad Copilot" },
    choices: [
      { id: "meta", label: { en: "Meta analysis", "zh-hant": "Meta 分析", "zh-hans": "Meta 分析" } },
      { id: "google", label: { en: "Google Ads note", "zh-hant": "Google Ads 筆記", "zh-hans": "Google Ads 笔记" } },
    ],
    decided: { en: "Your team kept the recommendation for media review. Meta stays analysis-only.", "zh-hant": "團隊把建議留給媒體審閱。Meta 維持只作分析。", "zh-hans": "团队把建议留给媒体审阅。Meta 维持只作分析。" },
  },
  "social-listening": {
    name: { en: "Public social themes", "zh-hant": "公開社交主題", "zh-hans": "公开社交主题" },
    choices: [
      { id: "fb", label: { en: "Facebook public", "zh-hant": "Facebook 公開討論", "zh-hans": "Facebook 公开讨论" } },
      { id: "threads", label: { en: "Instagram and Threads", "zh-hant": "Instagram 與 Threads", "zh-hans": "Instagram 与 Threads" } },
    ],
    decided: { en: "Your team accepted the public-theme summary for the next content review.", "zh-hant": "團隊已採用這份公開主題摘要，供下一次內容審閱。", "zh-hans": "团队已采用这份公开主题摘要，供下一次内容审阅。" },
  },
  "crm-ops": {
    name: { en: "AI CRM follow-up", "zh-hant": "AI CRM 跟進", "zh-hans": "AI CRM 跟进" },
    choices: [
      { id: "enquiry", label: { en: "Sample enquiry", "zh-hant": "示範查詢", "zh-hans": "示范查询" } },
      { id: "renewal", label: { en: "Sample renewal", "zh-hant": "示範續約", "zh-hans": "示范续约" } },
    ],
    decided: { en: "Approved. Your team sends the follow-up.", "zh-hant": "已批准 · 由團隊送出", "zh-hans": "已批准 · 由团队送出" },
  },
  "ai-ops": {
    name: { en: "AI Ops routing", "zh-hant": "AI Ops 分派", "zh-hans": "AI Ops 分派" },
    choices: [
      { id: "handover", label: { en: "Handover", "zh-hant": "交接", "zh-hans": "交接" } },
      { id: "routine", label: { en: "Routine task", "zh-hant": "例行工作", "zh-hans": "例行工作" } },
    ],
    decided: { en: "Your team confirmed the dispatch.", "zh-hant": "團隊已確認分派完成。", "zh-hans": "团队已确认分派完成。" },
  },
  aip: {
    name: { en: "FIMMICK AI Platform gate", "zh-hant": "FIMMICK AI Platform 關卡", "zh-hans": "FIMMICK AI Platform 关卡" },
    choices: [
      { id: "role", label: { en: "Approver role", "zh-hant": "審批角色", "zh-hans": "审批角色" } },
      { id: "version", label: { en: "Version trail", "zh-hant": "版本紀錄", "zh-hans": "版本纪录" } },
    ],
    decided: { en: "The Approver recorded v2 on the approval trail.", "zh-hant": "審批角色已在版本紀錄寫上 v2。", "zh-hans": "审批角色已在版本纪录写上 v2。" },
  },
  "ai-gtm-os": {
    name: { en: "AI GTM OS markets", "zh-hant": "AI GTM OS 市場", "zh-hans": "AI GTM OS 市场" },
    choices: [
      { id: "hk", label: { en: "Hong Kong plan", "zh-hant": "香港計劃", "zh-hans": "香港计划" } },
      { id: "apac", label: { en: "APAC draft", "zh-hant": "亞太草稿", "zh-hans": "亚太草稿" } },
    ],
    decided: { en: "Your team confirmed the market checklist and the date.", "zh-hant": "團隊已確認市場清單與日期。", "zh-hans": "团队已确认市场清单与日期。" },
  },
  "ai-sme-solution": {
    name: { en: "AI SME Solution", "zh-hant": "AI SME Solution", "zh-hans": "AI SME Solution" },
    choices: [
      { id: "content", label: { en: "Content tile", "zh-hant": "內容模組", "zh-hans": "内容模块" } },
      { id: "follow", label: { en: "Follow-up tile", "zh-hant": "跟進模組", "zh-hans": "跟进模块" } },
    ],
    decided: { en: "Your team kept the highlighted module for the next working session.", "zh-hant": "團隊保留這個模組，供下一次工作使用。", "zh-hans": "团队保留这个模块，供下一次工作使用。" },
  },
  "ai-creator-studio": {
    name: { en: "AI Creator Studio", "zh-hant": "AI Creator Studio", "zh-hans": "AI Creator Studio" },
    choices: [
      { id: "brief", label: { en: "Campaign brief", "zh-hant": "活動簡報", "zh-hans": "活动简报" } },
      { id: "koc", label: { en: "Creator submission", "zh-hant": "創作者提交", "zh-hans": "创作者提交" } },
    ],
    decided: { en: "Your team marked the submission scheduled for release.", "zh-hant": "團隊已把提交標為排期發佈。", "zh-hans": "团队已把提交标为排期发布。" },
  },
};

export function ProductSimulator({ slug, locale }: { slug: string; locale: Locale }) {
  const scenario = SCENARIOS[slug];
  const ui = UI[locale];
  const [choice, setChoice] = useState(scenario?.choices[0]?.id ?? "");
  const [ready, setReady] = useState(false);
  const [decided, setDecided] = useState(false);
  if (!scenario) return null;
  const current = scenario.choices.find((item) => item.id === choice) ?? scenario.choices[0];
  const state = decided ? "is-decided" : ready ? "is-ready" : "is-hold";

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
        <div className={`v53-bench ${state}`} data-product={slug} data-choice={current.id} aria-live="polite">
          <Workbench slug={slug} locale={locale} choice={current.id} ready={ready} decided={decided} hold={ui.hold} />
        </div>
        <div className="v53-sim-actions">
          <button type="button" className="v53-sim-choice" onClick={() => { setReady(true); setDecided(false); }}>
            {ui.prepare}
          </button>
          <button type="button" className="v53-sim-choice" onClick={() => { if (ready) setDecided(true); }} disabled={!ready}>
            {ui.decide}
          </button>
        </div>
        {decided ? <p className="v53-sim-status">{t(locale, scenario.decided)}</p> : null}
      </div>
    </section>
  );
}

function Workbench({ slug, locale, choice, ready, decided, hold }: { slug: string; locale: Locale; choice: string; ready: boolean; decided: boolean; hold: string }) {
  if (!ready) return <p className="v53-bench-hold">{hold}</p>;
  if (slug === "geo") return <GeoBench locale={locale} choice={choice} decided={decided} />;
  if (slug === "ai-website") return <WebBench locale={locale} choice={choice} decided={decided} />;
  if (slug === "content-studio") return <StudioBench locale={locale} choice={choice} decided={decided} />;
  if (slug === "content-calendar") return <CalendarBench locale={locale} choice={choice} decided={decided} />;
  if (slug === "ad-copilot") return <AdsBench locale={locale} choice={choice} decided={decided} />;
  if (slug === "social-listening") return <ListenBench locale={locale} choice={choice} decided={decided} />;
  if (slug === "crm-ops") return <CrmBench locale={locale} choice={choice} decided={decided} />;
  if (slug === "ai-ops") return <OpsBench locale={locale} choice={choice} decided={decided} />;
  if (slug === "aip") return <AipBench locale={locale} choice={choice} decided={decided} />;
  if (slug === "ai-gtm-os") return <GtmBench locale={locale} choice={choice} decided={decided} />;
  if (slug === "ai-sme-solution") return <SmeBench locale={locale} choice={choice} decided={decided} />;
  return <CreatorBench locale={locale} choice={choice} decided={decided} />;
}

function GeoBench({ locale, choice, decided }: { locale: Locale; choice: string; decided: boolean }) {
  const messy = choice === "facts"
    ? t(locale, { en: "About us. We do many things. Call maybe.", "zh-hant": "關於我們。我們做很多事。或者致電。", "zh-hans": "关于我们。我们做很多事。或者致电。" })
    : t(locale, { en: "Page text with no entity, offer, or location.", "zh-hant": "頁面文字沒有主體、服務或地點。", "zh-hans": "页面文字没有主体、服务或地点。" });
  return (
    <div className="v53-bench-split">
      <div className="v53-pane">
        <p className="v53-pane-label">{t(locale, { en: "Page snippet", "zh-hant": "頁面片段", "zh-hans": "页面片段" })}</p>
        <p className="v53-messy">{messy}</p>
      </div>
      <div className="v53-pane is-schema">
        <p className="v53-pane-label">{t(locale, { en: "Schema nodes", "zh-hant": "結構化節點", "zh-hans": "结构化节点" })}</p>
        <ul className="v53-nodes">
          <li>Organization</li>
          <li>{choice === "facts" ? "Official facts" : "Offer"}</li>
          <li>sameAs</li>
        </ul>
        <p className={decided ? "v53-pill is-ok" : "v53-pill is-gate"}>{decided ? t(locale, { en: "Ready for the next update", "zh-hant": "可排入下一次更新", "zh-hans": "可排入下一次更新" }) : t(locale, { en: "Waiting at the gate", "zh-hant": "停在審閱關卡", "zh-hans": "停在审阅关卡" })}</p>
      </div>
    </div>
  );
}

function WebBench({ locale, choice, decided }: { locale: Locale; choice: string; decided: boolean }) {
  const step = decided ? "cta" : choice === "convert" ? "path" : "land";
  return (
    <div className="v53-browser">
      <div className="v53-browser-bar"><i /><i /><i /><span>brand.example</span></div>
      <div className={`v53-wire is-${step}`}>
        <span className={step === "land" || decided ? "is-on" : ""}>{t(locale, { en: "Landing", "zh-hant": "著陸", "zh-hans": "着陆" })}</span>
        <span className={step === "path" || decided ? "is-on" : ""}>{t(locale, { en: "Offer", "zh-hant": "服務", "zh-hans": "服务" })}</span>
        <span className={step === "cta" ? "is-on" : ""}>{t(locale, { en: "Consultation", "zh-hant": "諮詢", "zh-hans": "咨询" })}</span>
      </div>
    </div>
  );
}

function StudioBench({ locale, choice, decided }: { locale: Locale; choice: string; decided: boolean }) {
  return (
    <article className={`v53-draft is-${choice}`}>
      <p className="v53-pill">{t(locale, { en: "Brand tone locked", "zh-hant": "品牌語氣已鎖定", "zh-hans": "品牌语气已锁定" })}</p>
      <h3>{choice === "edm" ? "EDM" : "LinkedIn"}</h3>
      <p>{choice === "edm"
        ? t(locale, { en: "Subject, short note, and one clear next step.", "zh-hant": "主旨、短訊，以及一個清楚的下一步。", "zh-hans": "主旨、短信，以及一个清楚的下一步。" })
        : t(locale, { en: "Opening line, proof point, and a review note.", "zh-hant": "開場一句、一個依據，以及審閱備註。", "zh-hans": "开场一句、一个依据，以及审阅备注。" })}</p>
      <p className={decided ? "v53-pill is-ok" : "v53-pill is-gate"}>{decided ? t(locale, { en: "Ready to schedule", "zh-hant": "可排期", "zh-hans": "可排期" }) : t(locale, { en: "Draft", "zh-hant": "草稿", "zh-hans": "草稿" })}</p>
    </article>
  );
}

function CalendarBench({ locale, choice, decided }: { locale: Locale; choice: string; decided: boolean }) {
  const days = locale === "en" ? ["Mon", "Tue", "Wed"] : locale === "zh-hant" ? ["一", "二", "三"] : ["一", "二", "三"];
  return (
    <div className="v53-cal">
      {days.map((day, i) => (
        <div key={day} className={i === 1 ? "v53-cal-cell is-on" : "v53-cal-cell"}>
          <span>{day}</span>
          {i === 1 ? <span className={decided ? "v53-pill is-ok" : "v53-pill is-gate"}>{decided ? t(locale, { en: "Scheduled", "zh-hant": "已排期", "zh-hans": "已排期" }) : choice === "review" ? t(locale, { en: "Pending", "zh-hant": "待審", "zh-hans": "待审" }) : t(locale, { en: "Pending", "zh-hant": "待審", "zh-hans": "待审" })}</span> : null}
        </div>
      ))}
    </div>
  );
}

function AdsBench({ locale, choice, decided }: { locale: Locale; choice: string; decided: boolean }) {
  const bars = choice === "meta" ? [42, 78, 36, 64] : [55, 48, 82, 40];
  return (
    <div className="v53-ads">
      <div className="v53-bars" aria-hidden="true">
        {bars.map((h, i) => <span key={i} className={i === (choice === "meta" ? 1 : 2) ? "is-waste" : ""} style={{ height: `${h}%` }} />)}
      </div>
      <aside className="v53-note">
        <p>{choice === "meta"
          ? t(locale, { en: "Meta analysis only. Review the highlighted spend before any change.", "zh-hant": "Meta 只作分析。先審閱標示的花費，再決定是否調整。", "zh-hans": "Meta 只作分析。先审阅标示的花费，再决定是否调整。" })
          : t(locale, { en: "Google Ads note for the media team. Every adjustment stays with them.", "zh-hant": "給媒體團隊的 Google Ads 筆記。每項調整由他們決定。", "zh-hans": "给媒体团队的 Google Ads 笔记。每项调整由他们决定。" })}</p>
        {decided ? <p className="v53-pill is-ok">{t(locale, { en: "Kept for review", "zh-hant": "留待審閱", "zh-hans": "留待审阅" })}</p> : null}
      </aside>
    </div>
  );
}

function ListenBench({ locale, choice, decided }: { locale: Locale; choice: string; decided: boolean }) {
  const pills = choice === "fb"
    ? ["Facebook", t(locale, { en: "Service question", "zh-hant": "服務查詢", "zh-hans": "服务查询" }), t(locale, { en: "Store hours", "zh-hant": "營業時間", "zh-hans": "营业时间" })]
    : ["Instagram", "Threads", t(locale, { en: "Product mention", "zh-hant": "產品提及", "zh-hans": "产品提及" })];
  return (
    <div className="v53-listen">
      <div className="v53-radar" aria-hidden="true" />
      <div className="v53-pills">{pills.map((pill) => <span key={pill} className="v53-pill">{pill}</span>)}</div>
      <p>{t(locale, { en: "Public Facebook, Instagram, and Threads only.", "zh-hant": "只涵蓋 Facebook、Instagram 與 Threads 的公開內容。", "zh-hans": "只涵盖 Facebook、Instagram 与 Threads 的公开内容。" })}</p>
      {decided ? <p className="v53-pill is-ok">{t(locale, { en: "Summary accepted", "zh-hant": "摘要已採用", "zh-hans": "摘要已采用" })}</p> : null}
    </div>
  );
}

function CrmBench({ locale, choice, decided }: { locale: Locale; choice: string; decided: boolean }) {
  return (
    <ol className="v53-timeline">
      <li className="is-on">{choice === "renewal" ? t(locale, { en: "Renewal window opened", "zh-hant": "續約窗口已開", "zh-hans": "续约窗口已开" }) : t(locale, { en: "Enquiry A arrived", "zh-hant": "查詢 A 已到達", "zh-hans": "查询 A 已到达" })}</li>
      <li className="is-on">{t(locale, { en: "Context gathered for the owner", "zh-hant": "已整理負責人所需背景", "zh-hans": "已整理负责人所需背景" })}</li>
      <li className={decided ? "is-on" : ""}>{decided ? t(locale, { en: "Approved · Team sends", "zh-hant": "已批准 · 由團隊送出", "zh-hans": "已批准 · 由团队送出" }) : t(locale, { en: "Follow-up draft ready", "zh-hant": "跟進草稿已備好", "zh-hans": "跟进草稿已备好" })}</li>
    </ol>
  );
}

function OpsBench({ locale, choice, decided }: { locale: Locale; choice: string; decided: boolean }) {
  const owner = choice === "routine" ? "B" : "A";
  return (
    <div className="v53-ops">
      <p className="v53-ticket">{t(locale, { en: "Ticket", "zh-hant": "工作單", "zh-hans": "工作单" })} → {t(locale, { en: "Owner", "zh-hant": "負責人", "zh-hans": "负责人" })} {owner}</p>
      <div className="v53-queues">
        <span className={owner === "A" ? "is-on" : ""}>{t(locale, { en: "Owner A", "zh-hant": "負責人 A", "zh-hans": "负责人 A" })}</span>
        <span className={owner === "B" ? "is-on" : ""}>{t(locale, { en: "Owner B", "zh-hant": "負責人 B", "zh-hans": "负责人 B" })}</span>
      </div>
      {decided ? <p className="v53-pill is-ok">{t(locale, { en: "Dispatch complete", "zh-hant": "分派完成", "zh-hans": "分派完成" })}</p> : null}
    </div>
  );
}

function AipBench({ locale, choice, decided }: { locale: Locale; choice: string; decided: boolean }) {
  return (
    <div className="v53-aip">
      <div className="v53-roles">
        <span className={choice === "role" ? "is-on" : ""}>{t(locale, { en: "Admin", "zh-hant": "管理員", "zh-hans": "管理员" })}</span>
        <span className="is-on is-gate">{t(locale, { en: "Approver", "zh-hant": "審批", "zh-hans": "审批" })}</span>
      </div>
      <p className="v53-trail">{decided ? "v1 → v2" : "v1"}</p>
      {choice === "version" ? <p>{t(locale, { en: "The trail stays visible to the owner.", "zh-hant": "版本紀錄對負責人保持可見。", "zh-hans": "版本纪录对负责人保持可见。" })}</p> : null}
    </div>
  );
}

function GtmBench({ locale, choice, decided }: { locale: Locale; choice: string; decided: boolean }) {
  const nodes = choice === "apac" ? ["HK", "SG", "JP"] : ["HK"];
  return (
    <div className="v53-gtm">
      <div className="v53-map">{nodes.map((node) => <span key={node} className="is-on">{node}</span>)}</div>
      <ul>
        <li>{t(locale, { en: "Local offer line", "zh-hant": "本地服務一句", "zh-hans": "本地服务一句" })}</li>
        <li>{t(locale, { en: "Language check", "zh-hant": "語言核對", "zh-hans": "语言核对" })}</li>
        <li className={decided ? "is-on" : ""}>{t(locale, { en: "Team sets the date", "zh-hant": "日期由團隊訂定", "zh-hans": "日期由团队订定" })}</li>
      </ul>
    </div>
  );
}

function SmeBench({ locale, choice, decided }: { locale: Locale; choice: string; decided: boolean }) {
  return (
    <div className="v53-sme">
      <span className={choice === "content" ? "is-on" : ""}>{t(locale, { en: "Content", "zh-hant": "內容", "zh-hans": "内容" })}</span>
      <span className={choice === "follow" ? "is-on" : ""}>{t(locale, { en: "Follow-up", "zh-hant": "跟進", "zh-hans": "跟进" })}</span>
      {decided ? <p className="v53-pill is-ok">{t(locale, { en: "Module kept", "zh-hant": "模組已保留", "zh-hans": "模块已保留" })}</p> : null}
    </div>
  );
}

function CreatorBench({ locale, choice, decided }: { locale: Locale; choice: string; decided: boolean }) {
  return (
    <div className="v53-creator">
      <article className={choice === "brief" ? "is-on" : ""}>
        <p>{t(locale, { en: "Campaign brief · v1", "zh-hant": "活動簡報 · v1", "zh-hans": "活动简报 · v1" })}</p>
      </article>
      <article className={choice === "koc" ? "is-on" : ""}>
        <p>{decided ? t(locale, { en: "Creator submission · scheduled for release", "zh-hant": "創作者提交 · 排期發佈", "zh-hans": "创作者提交 · 排期发布" }) : t(locale, { en: "Creator submission · v2 note", "zh-hant": "創作者提交 · v2 註記", "zh-hans": "创作者提交 · v2 注记" })}</p>
      </article>
    </div>
  );
}
