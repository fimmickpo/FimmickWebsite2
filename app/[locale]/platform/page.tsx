// Route sheets (8.2.3), first so they keep their place before component sheets.
import "@/app/styles/diagrams.css";
import "@/app/styles/examples.css";
import type { Metadata } from "next";
import { JsonLd } from "@/components/JsonLd";
import { href, t, zh, type L } from "@/lib/i18n";
import { resolveLocale, type LocaleParams } from "@/lib/page";
import { pageMetadata, webPageJsonLd } from "@/lib/seo";
import { paths } from "@/lib/routes";
import { solutions } from "@/content/solutions";
import { productById, promotedProductIds } from "@/content/products";
import { governanceBoundary } from "@/content/platform";
import { capabilities } from "@/content/platform-pages";
import { ui } from "@/content/ui";
import { Shell } from "@/components/shell/Shell";
import { localePath } from "@/lib/v52/server-pathname";
import { PageHero, SectionHead, LinkButton } from "@/components/ui";
import { EditorialList, EnquirySection } from "@/components/blocks";
import { BeforeAfterBlock, PlatformLayersBlock } from "@/components/blocks-diagrams";
import { ExampleBlock } from "@/components/blocks-examples";
import { FlowScene } from "@/components/diagrams/FlowScene";

const copy = {
  title: { en: "FIMMICK AI Platform — Agentic AI Platform", zh: "FIMMICK AI Platform — 企業 AI 智能體平台" },
  lead: {
    en: "FIMMICK AI Platform connects approved data, AI tasks and human approvals into workflows your team can run and check. Four layers answer four business questions.",
    zh: "FIMMICK AI Platform 把已確認的資料、AI 任務及人手批核連成團隊可以運作及檢查的流程。四個層面回答四個業務問題。",
  },
};

/** `cue` names what the row opens; rows without one show the arrow alone. */
const platformDetail: { path: string; title: L; copy: L; cue?: L }[] = [
  { path: "/platform/architecture", cue: ui.readArchitecture, title: { en: "How the platform works", zh: "平台如何運作" }, copy: { en: "Follow one job from the first input to the final record and see who is responsible along the way.", zh: "由最初提供資料到最後留下紀錄，看看一項工作如何完成，以及各環節由誰負責。" } },
  { path: "/platform/agents", cue: ui.meetAgents, title: { en: "AI agents & tasks", zh: "AI 智能體與任務" }, copy: { en: "See what each agent needs and how you decide which tasks it can take on.", zh: "了解智能體需要哪些資料及工具，以及您如何決定可交由它處理的任務。" } },
  { path: "/platform/marketplace", cue: ui.seeTemplates, title: { en: "Workflow templates", zh: "流程範本" }, copy: { en: "Choose a workflow template to adapt to your data and review team.", zh: "選擇適合的流程範本，再配合您的資料及審閱安排作調整。" } },
  { path: "/platform/integrations", title: { en: "Integrations", zh: "系統串接" }, copy: { en: "See what each connection to your content management system, CRM, messaging or data can do and who approves it.", zh: "了解內容管理、客戶管理、訊息及資料系統各可如何串接，以及由誰批准。" } },
  { path: "/platform/governance", title: { en: "Governance", zh: "管治" }, copy: { en: "Purpose-limited access, human decisions and visible records.", zh: "按目的限制存取、由人決策，以及清晰可見的記錄。" } },
  { path: "/platform/pricing", title: { en: "Pricing & engagement", zh: "收費及合作模式" }, copy: { en: "What drives cost and how we quote after scoping.", zh: "影響費用的因素，以及界定範圍後如何報價。" } },
];

export async function generateMetadata({ params }: LocaleParams): Promise<Metadata> {
  const locale = await resolveLocale(params);
  return pageMetadata({ locale, path: "/platform", title: t(copy.title, locale), description: t(copy.lead, locale) });
}

export default async function PlatformPage({ params }: LocaleParams) {
  const locale = await resolveLocale(params);
  const en = locale === "en";
  return (
    <Shell locale={locale} pathname={localePath(locale, "platform")}>
    <>
      <JsonLd data={webPageJsonLd({ locale, path: "/platform", title: t(copy.title, locale), description: t(copy.lead, locale) })} />
      <PageHero
        locale={locale}
        crumbs={[{ label: en ? "Platform" : zh("平台", locale) }]}
        eyebrow={en ? "Platform" : zh("平台", locale)}
        title={en ? "Four layers. One workflow you can run." : zh("四個層面，一個可以運作的流程。", locale)}
        accent={en ? "One workflow you can run." : zh("一個可以運作的流程", locale)}
        lead={t(copy.lead, locale)}
        actions={
          <>
            <LinkButton to={href(locale, "/contact?intent=demo")} variant="accent">{t(ui.requestDemo, locale)}</LinkButton>
            <LinkButton to="#layers" variant="ghost">{en ? "The four layers" : zh("四個層面", locale)}</LinkButton>
          </>
        }
        aside={<FlowScene locale={locale} />}
      />
      <section className="section section--night" id="layers">
        <div className="container">
          <SectionHead
            eyebrow={en ? "Four layers · one scenario" : zh("四個層面·一個情境", locale)}
            title={en ? "Brand context → content preparation → human review → selected export → record" : zh("品牌資料 → 內容準備 → 人手審閱 → 選定匯出 → 記錄", locale)}
            lead={en ? "Select a layer to see what it does in the sample scenario. On smaller screens every layer is listed in order." : zh("選擇一個層面，查看它在示例情境中的作用。在較小的螢幕上，所有層面會按次序列出。", locale)}
          />
          <PlatformLayersBlock locale={locale} />
        </div>
      </section>
      <section className="section">
        <div className="container">
          <SectionHead eyebrow={en ? "Before and after" : zh("前後對比", locale)} title={en ? "What changes in the work" : zh("工作有何改變", locale)} />
          <BeforeAfterBlock locale={locale} />
        </div>
      </section>
      <section className="section section--surface">
        <div className="container">
          <SectionHead eyebrow={en ? "The same scenario, hands-on" : zh("同一情境，親身試用", locale)} title={en ? "Edit the draft, review it, export the sample" : zh("修改草稿、審閱，再匯出示例", locale)} />
          <ExampleBlock locale={locale} id="content" />
        </div>
      </section>
      <section className="section">
        <div className="container">
          <SectionHead eyebrow={en ? "What runs on the platform" : zh("平台上運作的工作", locale)} title={en ? "Each business job, and the products behind it" : zh("每項業務工作，以及背後的產品", locale)} />
          <EditorialList
            rows={solutions.map((s) => ({
              id: s.id,
              href: href(locale, paths.solution(s.id)),
              label: t(s.name, locale),
              headline: t(s.job, locale),
              accent: s.headlineAccent ? t(s.headlineAccent, locale) : undefined,
              line: t(s.deliverable, locale),
              aside: (
                <ul className="editorial-row__list">
                  {promotedProductIds(s.products).map((p) => <li key={p}>{productById(p).name}</li>)}
                </ul>
              ),
            }))}
          />
          <div className="editorial-next">
            <SectionHead eyebrow={en ? "Capabilities" : zh("功能", locale)} title={en ? "What the platform does across those jobs" : zh("平台在這些工作中的功能", locale)} />
          </div>
          <EditorialList
            rows={[
              ...capabilities.map((c) => ({
                id: c.id,
                href: href(locale, paths.capability(c.id)),
                label: t(c.name, locale),
                headline: t(c.title, locale),
                line: t(c.eyebrow, locale),
                cue: `${t(ui.explore, locale)}${en ? " " : ""}${t(c.name, locale)}`,
              })),
              {
                id: "functions",
                href: href(locale, "/functions"),
                headline: en ? "Workflows by function" : zh("按職能劃分的流程", locale),
                line: en ? "Marketing, operations, finance, HR, customer experience, expansion and leadership." : zh("市場、營運、財務、人力資源、顧客體驗、市場拓展及管理層。", locale),
                cue: t(ui.seeWorkflows, locale),
              },
            ]}
          />
          <div className="editorial-next">
            <SectionHead eyebrow={en ? "Your workflow" : zh("您的工作流程", locale)} title={en ? "How AI prepares work and where your team takes control" : zh("AI 如何準備工作，哪些環節由團隊把關", locale)} />
          </div>
          <EditorialList
            rows={platformDetail.map((d) => ({
              id: d.path,
              href: href(locale, d.path),
              headline: t(d.title, locale),
              line: t(d.copy, locale),
              cue: d.cue ? t(d.cue, locale) : undefined,
            }))}
          />
          <p className="micro muted" style={{ marginTop: 24 }}>{t(governanceBoundary, locale)}</p>
        </div>
      </section>
      <EnquirySection locale={locale} title={en ? "See the platform on your workflow" : zh("以您的流程了解平台", locale)} body={en ? "A demo request is reviewed by our team; we confirm a time with you by email." : zh("我們的團隊會審閱示範要求，並以電郵與您確認時間。", locale)} primary={{ label: t(ui.requestDemo, locale), to: "/contact?intent=demo" }} secondary={{ label: t(ui.discussConfiguration, locale), to: "/contact?intent=configuration" }} />
    </>
    </Shell>
  );
}
