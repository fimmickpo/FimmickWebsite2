import type { L, Locale } from "@/lib/i18n";
import { href, t, zh } from "@/lib/i18n";
import { paths } from "@/lib/routes";
import { productById, promotedProductIds, isPromotedProduct } from "@/content/products";
import { serviceById } from "@/content/services";
import { industries, industryById } from "@/content/industries";
import { cases, caseKindLabel } from "@/content/cases";
import { members, memberGroups, ecosystemBoundary } from "@/content/ecosystem";
import { platformLayers, sampleScenario } from "@/content/platform";
import { programme, programmeNote, workstreamById } from "@/content/transformation";
import type { IndustryId } from "@/content/types";
import { PlatformLayers } from "./diagrams/PlatformLayers";
import { BeforeAfter, type BaStep } from "./diagrams/BeforeAfter";
import { IndustryMap, type IndustryView } from "./diagrams/IndustryMap";
import { Roadmap } from "./diagrams/Roadmap";
import { EcosystemMap } from "./diagrams/EcosystemMap";

/* The blocks that draw a client diagram. They live apart from blocks.tsx (and from the example
   viewers in blocks-examples.tsx) so a page importing other blocks does not ship these client references. */

const tr = <T,>(value: L<T>, locale: Locale) => t(value, locale);

/* ---------------------------------------------------------------- diagrams */

export function PlatformLayersBlock({ locale, variant = "dark" }: { locale: Locale; variant?: "dark" | "light" }) {
  const en = locale === "en";
  return (
    <PlatformLayers
      variant={variant}
      layers={platformLayers.map((l) => ({ id: l.id, number: l.number, name: tr(l.name, locale), question: tr(l.question, locale), explanation: tr(l.explanation, locale), shows: tr(l.shows, locale), scenarioLabel: tr(l.scenario.label, locale), scenarioItems: tr(l.scenario.items, locale) }))}
      steps={sampleScenario.steps.map((s) => tr(s, locale))}
      labels={en ? { shows: "What this layer shows", scenario: "In the sample", select: "Platform layers", journey: "Sample scenario steps" } : { shows: zh("此層展示", locale), scenario: zh("示例中", locale), select: zh("平台層", locale), journey: zh("示例情境步驟", locale) }}
    />
  );
}

export function BeforeAfterBlock({ locale }: { locale: Locale }) {
  const en = locale === "en";
  const before: BaStep[] = en
    ? [
        { title: "Brief arrives by email", copy: "Facts sit in an attachment and a chat thread.", kind: "manual", tag: "Manual" },
        { title: "Copy written from memory", copy: "Claims are retyped; colour names drift.", kind: "pain", tag: "Risk" },
        { title: "Approval in chat", copy: "“Looks good” in a group chat; no record of what was approved.", kind: "pain", tag: "Risk" },
        { title: "Re-edits after approval", copy: "Changes made after sign-off go unnoticed.", kind: "pain", tag: "Risk" },
        { title: "Files emailed around", copy: "Final version unclear; nothing reusable next time.", kind: "manual", tag: "Manual" },
      ]
    : [
        { title: zh("以電郵收到簡報", locale), copy: zh("資料散落在附件及聊天記錄中。", locale), kind: "manual", tag: zh("人手", locale) },
        { title: zh("憑記憶撰寫文案", locale), copy: zh("宣稱重新打字；顏色名稱出錯。", locale), kind: "pain", tag: zh("風險", locale) },
        { title: zh("在聊天中批核", locale), copy: zh("群組中一句「好」，卻沒有記錄批准了甚麼。", locale), kind: "pain", tag: zh("風險", locale) },
        { title: zh("批准後再修改", locale), copy: zh("確認後的改動無人察覺。", locale), kind: "pain", tag: zh("風險", locale) },
        { title: zh("以電郵傳送檔案", locale), copy: zh("最終版本不清，下次無法重用。", locale), kind: "manual", tag: zh("人手", locale) },
      ];
  const after: BaStep[] = en
    ? [
        { title: "Approved facts as the source", copy: "The brief links to one list of approved facts.", kind: "system", tag: "Data" },
        { title: "Drafts prepared from the facts", copy: "Variants show which facts they used.", kind: "ai", tag: "AI prepares" },
        { title: "Named reviewer decides", copy: "Approve, edit or return — each decision is recorded.", kind: "human", tag: "People decide" },
        { title: "Edits reset approval", copy: "Changing an approved draft sends it back for review.", kind: "human", tag: "Control" },
        { title: "Export with record", copy: "Selected items leave with sources and review notes.", kind: "system", tag: "Record" },
      ]
    : [
        { title: zh("以已確認資料作來源", locale), copy: zh("簡報連結到一份已確認資料清單。", locale), kind: "system", tag: zh("資料", locale) },
        { title: zh("根據資料準備草稿", locale), copy: zh("每個版本都列明所用資料。", locale), kind: "ai", tag: zh("AI 準備", locale) },
        { title: zh("由指定審閱人決定", locale), copy: zh("批准、修改或退回，每個決定都有記錄。", locale), kind: "human", tag: zh("由人決定", locale) },
        { title: zh("修改即需重新批核", locale), copy: zh("已批准的草稿一經修改便退回審閱。", locale), kind: "human", tag: zh("管控", locale) },
        { title: zh("連記錄一併匯出", locale), copy: zh("選定內容連同來源及審閱意見輸出。", locale), kind: "system", tag: zh("記錄", locale) },
      ];
  return (
    <BeforeAfter
      before={before}
      after={after}
      labels={en ? { before: "Before: passing work on by hand", after: "After: reviewed workflow", group: "Compare workflows", note: "Process comparison only. No time or cost savings are claimed; results depend on your workflow and are measured after a first deployment." } : { before: zh("之前：由人手把工作交給下一位同事", locale), after: zh("之後：經審閱的流程", locale), group: zh("比較流程", locale), note: zh("此為流程比較，並不聲稱節省任何時間或成本；實際成效視乎您的流程，並於首次部署後量度。", locale) }}
    />
  );
}

export function IndustryMapBlock({ locale, ids }: { locale: Locale; ids?: IndustryId[] }) {
  const en = locale === "en";
  const list = ids ? ids.map(industryById) : industries;
  const views: IndustryView[] = list.map((i) => {
    const evidenceCase = cases.find((c) => c.industries.includes(i.id) && c.kind === "client-work");
    return {
      id: i.id,
      name: tr(i.name, locale),
      short: promotedProductIds(i.products).map((p) => productById(p).name).join(" · "),
      problem: tr(i.problem, locale),
      journey: i.journey.map((j) => ({ step: tr(j.step, locale), copy: tr(j.copy, locale), human: !!j.human, who: j.human ? (en ? "Your team decides" : zh("由您的團隊決定", locale)) : j.product && isPromotedProduct(j.product) ? productById(j.product).name : "" })),
      products: promotedProductIds(i.products).map((p) => ({ label: productById(p).name, href: href(locale, paths.product(p)) })),
      services: i.services.map((s) => ({ label: tr(serviceById(s).name, locale), href: href(locale, paths.service(s)) })),
      evidence: evidenceCase ? { label: tr(evidenceCase.title, locale), href: href(locale, paths.case(evidenceCase.slug)), kind: tr(caseKindLabel[evidenceCase.kind], locale) } : undefined,
      proof: tr(i.proof, locale),
      output: tr(i.output, locale),
      cta: { label: en ? `Discuss ${tr(i.name, locale)}` : zh(`討論${tr(i.name, locale)}方案`, locale), href: href(locale, paths.contact({ intent: "configuration", industry: i.id })) },
      detail: { label: en ? "Full industry page" : zh("查看完整行業頁面", locale), href: href(locale, paths.industry(i.id)) },
    };
  });
  return <IndustryMap industries={views} labels={en ? { group: "Choose a sector", products: "Products", services: "Services", evidence: "Evidence", output: "Output", noEvidence: "No published case for this sector yet — the workflow shown is a labelled example." } : { group: zh("選擇行業", locale), products: zh("產品", locale), services: zh("服務", locale), evidence: zh("證據", locale), output: zh("成果", locale), noEvidence: zh("此行業暫未有公開案例——所示流程為已標示的示例。", locale) }} />;
}

export function RoadmapBlock({ locale }: { locale: Locale }) {
  const en = locale === "en";
  return (
    <Roadmap
      steps={programme.map((p) => ({
        id: p.id,
        number: p.number,
        name: tr(p.name, locale),
        decision: tr(p.decision, locale),
        inputs: tr(p.inputs, locale),
        deliverable: tr(p.deliverable, locale),
        humanRole: tr(p.humanRole, locale),
        link: p.workstream
          ? { label: tr(workstreamById(p.workstream).name, locale), href: href(locale, paths.workstream(p.workstream)) }
          : p.service
            ? { label: tr(serviceById(p.service).name, locale), href: href(locale, paths.service(p.service)) }
            : undefined,
      }))}
      labels={en ? { group: "Programme workstreams", decision: "Leadership decision", inputs: "Inputs", deliverable: "Deliverable", human: "Human responsibility", note: tr(programmeNote, locale) } : { group: zh("計劃工作範疇", locale), decision: zh("管理層決定", locale), inputs: zh("輸入", locale), deliverable: zh("成果", locale), human: zh("人手責任", locale), note: tr(programmeNote, locale) }}
    />
  );
}

export function EcosystemMapBlock({ locale }: { locale: Locale }) {
  const en = locale === "en";
  return (
    <EcosystemMap
      groups={memberGroups.map((g) => ({
        id: g.id,
        name: tr(g.name, locale),
        copy: tr(g.copy, locale),
        members: members
          .filter((m) => m.group === g.id)
          .map((m) => ({
            id: m.id,
            name: m.name,
            role: tr(m.role, locale),
            relationship: tr(m.relationship, locale),
            audience: tr(m.audience, locale),
            why: tr(m.why, locale),
            services: m.services.map((s) => ({ label: tr(serviceById(s).name, locale), href: href(locale, paths.service(s)) })),
            industries: m.industries.map((i) => ({ label: tr(industryById(i).name, locale), href: href(locale, paths.industry(i)) })),
            detail: { label: en ? `Explore ${m.name}` : zh(`了解 ${m.name}`, locale), href: href(locale, paths.member(m.id)) },
            external: m.externalUrl ? { label: tr(m.externalUrl.label, locale), href: m.externalUrl.url } : undefined,
          })),
      }))}
      labels={en ? { group: "Ecosystem members", audience: "Audience", relationship: "Relationship to FIMMICK", services: "Related services", industries: "Relevant industries", why: "Why it matters:", boundary: tr(ecosystemBoundary, locale) } : { group: zh("生態系統成員", locale), audience: zh("受眾", locale), relationship: zh("與 FIMMICK 的關係", locale), services: zh("相關服務", locale), industries: zh("相關行業", locale), why: zh("重要之處：", locale), boundary: tr(ecosystemBoundary, locale) }}
    />
  );
}
