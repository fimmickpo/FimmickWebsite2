/**
 * Company-scale claims in the June 2026 guides that the site cannot back up, cut at render: agent and
 * brand counts ("4,000+ AI agents", "500+ brands") and "eight Asian markets", which does not match the
 * locations the site states (docs/content/2026-guides-claims-review.md, section A; removal approved by
 * the site owner on 6 Dec 2026). Also two results credited to unnamed clients (section B), which the case
 * policy does not allow without verification; and two survey figures whose source could not be found
 * (section D). Removal of both groups approved the same day. The stored archive stays
 * as exported.
 *
 * Each entry is exact text from that locale's body. A cut that is a whole paragraph drops it; any other
 * cut removes that text from the paragraph. tests/unit/unverified-claims.test.ts checks every cut still
 * matches its source exactly once, so an edited export cannot let a claim back in silently.
 */
import type { LegacyLocale } from "./i18n";

type Cuts = Partial<Record<LegacyLocale, string[]>>;

// Section B: a result credited to an unnamed client, each its own paragraph.
const STATE_CASE_EN =
  "A mid-sized Hong Kong retailer deployed AI-driven personalisation across their CRM programme in early 2025. Within two quarters, they reported a 23% increase in repeat purchase rate among the AI-managed segment versus the control group. The cost saving from reduced manual campaign execution was meaningful. The revenue lift was six times larger.";
const STATE_CASE_HANT = "一家香港中型零售商於2025年初在其CRM計劃中部署了AI驅動的個人化功能。在兩個季度內，AI管理的客群相比對照組，重複購買率提升了23%。減少人工執行活動所節省的成本相當可觀，而收入增長則是節省金額的六倍。";
const STATE_CASE_HANS = "香港一家中型零售商于2025年初在其CRM项目中部署了AI驱动的个性化营销。两个季度内，与对照组相比，AI管理客户群的复购率提升了23%。减少人工活动执行所节省的成本相当可观，而收入增长则高出六倍。";

export const UNVERIFIED_CLAIM_CUTS: Record<string, Cuts> = {
  "ai-workforce-vs-ai-tools": {
    en: ["FIMMICK has deployed over 4,000 AI agents across more than 500 brands in eight Asian markets. The consistent finding is that brands which invest in an AI workforce platform achieve three to five times the operational efficiency gains within the first twelve months compared to those accumulating AI tools."],
    "zh-hant": ["FIMMICK 已在亞洲八個市場、逾 500 個品牌中部署了超過 4,000 個 AI 代理人。一貫的發現是：投資 AI 員工隊伍平台的品牌，在首十二個月內所實現的運營效率提升，是那些持續累積 AI 工具的品牌的三至五倍。"],
    "zh-hans": ["FIMMICK 已在亚洲八大市场的 500 余个品牌中部署了超过 4,000 个 AI 智能体。一致的发现是：投资 AI 员工队伍平台的品牌，在首个十二个月内实现的运营效率提升，是那些持续积累 AI 工具的品牌的三到五倍。"],
  },
  "ai-marketing-agency-hong-kong-guide": {
    en: ["[FIMMICK's AI Agent Platform](/platform/agents) has deployed over 4,000 agents across more than 500 brands in eight Asian markets, running workflows like these in production every day."],
    "zh-hant": ["[FIMMICK 的 AI 代理人平台](/platform/agents)已在亞洲八個市場、超過 500 個品牌中部署逾 4,000 個代理人，每天在生產環境中持續執行上述各類工作流程。"],
    "zh-hans": ["[FIMMICK的AI代理平台](/platform/agents)已在亚洲八大市场的500余个品牌中部署超过4,000个代理，每天在生产环境中运行上述工作流程。"],
  },
  "answer-engine-optimization-complete-guide": {
    en: ["FIMMICK has been operating in Asian digital markets since 2008 and serves over 500 brands across eight markets. "],
    "zh-hant": ["FIMMICK自2008年起深耕亞洲數位市場，服務逾500個品牌，覆蓋八個市場。"],
    "zh-hans": ["FIMMICK自2008年起在亚洲数字市场运营，服务覆盖八个市场的500多个品牌。"],
  },
  "what-is-an-ai-agent-platform": {
    en: [" With over 4,000 AI agents deployed across 500+ brands in eight Asian markets, the pattern is consistent: organisations that approach AI as a workforce achieve materially better outcomes."],
    "zh-hant": ["在八個亞洲市場、500多個品牌中部署了逾4,000個AI代理人，規律始終如一：將AI視為工作力量的機構，能取得實質更優的成果。"],
    "zh-hans": ["凭借在亚洲八个市场为500多个品牌部署的逾4,000个AI代理，规律始终如一：将AI作为员工队伍来运用的企业，能够取得实质性更优的成果。"],
  },
  "fimmick-vs-sprinklr": {
    en: [" It operates across eight Asian markets.", " Across 500+ brands served and 4,000+ AI agents deployed, the track record is grounded in measurable outcomes."],
    "zh-hant": ["，業務覆蓋亞洲八個市場", "服務逾 500 個品牌、部署超過 4,000 個 AI 代理人，成果有可量化的業績數據為證。"],
    "zh-hans": ["，业务覆盖亚洲八大市场", "基于服务 500+ 品牌、部署 4,000+ AI 代理的丰富经验，FIMMICK 的业绩有可量化的成果为证。"],
  },
  "marketing-automation-hong-kong": {
    en: [" FIMMICK has deployed over 4,000 AI agents across 500+ brands in Asia."],
    "zh-hant": ["FIMMICK 已在亞洲 500 多個品牌中部署超過 4,000 個 AI 代理人。"],
    "zh-hans": ["FIMMICK已在亚洲500多个品牌中部署了超过4,000个AI代理。"],
  },
  "state-of-ai-marketing-asia-2026": {
    en: [" [FIMMICK's AI Agent Platform](/platform/agents) currently has over 4,000 AI agents deployed across client operations in eight markets.", STATE_CASE_EN],
    "zh-hant": ["[FIMMICK的AI代理人平台](/platform/agents)目前已在八個市場的客戶運營中部署超過4,000個AI代理人。", STATE_CASE_HANT],
    "zh-hans": ["[FIMMICK的AI代理平台](/platform/agents)目前已在八个市场的客户运营中部署了超过4,000个AI代理。", STATE_CASE_HANS],
  },
  "fimmick-vs-salesforce-marketing-cloud": {
    en: [
      " Founded in 2008 and headquartered in Hong Kong, FIMMICK has deployed over 4,000 AI agents across 500-plus brands in eight Asian markets.",
      " The team operates across eight Asian markets — local language support, regulatory awareness, and channel expertise are built in.",
    ],
    "zh-hant": ["FIMMICK 於 2008 年創立，總部位於香港，已在八個亞洲市場為逾 500 個品牌部署超過 4,000 個 AI 代理人。", "團隊橫跨八個亞洲市場運營——本地語言支援、法規意識及渠道專業知識均已內建其中。"],
    "zh-hans": ["FIMMICK 成立于 2008 年，总部位于香港，已在亚洲八大市场的 500 余个品牌中部署了超过 4,000 个 AI 代理。", "团队在亚洲八大市场运营，本地语言支持、合规意识和渠道专业知识均为内置能力。"],
  },
  "generative-engine-optimization-guide": {
    en: [" and eight Asian markets", " Over 60% of Hong Kong professionals aged 25 to 44 had used an AI assistant for product or service research at least once in the previous month according to a 2024 survey."],
    "zh-hant": ["及八個亞洲市場", "根據 2024 年的調查，超過 60% 年齡介於 25 至 44 歲的香港專業人士，在過去一個月內曾至少使用過一次 AI 助手進行產品或服務研究。"],
    "zh-hans": ["及八个亚洲市场", "根据 2024 年的一项调查，超过 60% 的香港 25 至 44 岁专业人士在过去一个月内曾至少使用过一次 AI 助手进行产品或服务调研。"],
  },
  // Section D: an HKPC survey with these figures could not be found.
  "corporate-ai-training-hong-kong": {
    en: [" A 2024 survey by the Hong Kong Productivity Council found that over 60% of local enterprises had piloted at least one AI tool in the preceding 12 months, yet fewer than 25% reported that their staff felt confident using it in daily workflows."],
    "zh-hant": ["香港生產力促進局於2024年的調查顯示，超過60%的本地企業在過去12個月內曾試用至少一項AI工具，然而，聲稱員工在日常工作流程中能夠自信使用AI的企業，卻不足25%。"],
    "zh-hans": ["香港生产力促进局2024年的调查显示，超过60%的本地企业在过去12个月内试用了至少一项AI工具，但声称员工能在日常工作流程中自信使用AI的企业，却不足25%。"],
  },
  "marketing-automation-roi-calculation": {
    en: ["A cosmetics brand in Taiwan running a post-purchase re-engagement sequence used a 10% holdout group over 90 days. The automated group generated 22% higher repurchase revenue per customer than the holdout group."],
    "zh-hant": ["台灣一家美妝品牌在執行購後再互動序列時，以 10% 的保留組進行為期 90 天的測試，結果顯示自動化組的人均回購收益比保留組高出 22%。"],
    "zh-hans": ["台湾某化妆品品牌在执行购后再互动序列时，采用 10% 的留存对照组，历时 90 天。结果显示，自动化组的人均复购收入比对照组高出 22%。"],
  },
  "koc-marketing-hong-kong-playbook": {
    en: [
      " FIMMICK operates across eight Asian markets — a KOC program built through FIMMICK can be localised and scaled without rebuilding infrastructure from scratch.",
      ", with community networks spanning all eight Asian markets",
    ],
    "zh-hant": ["FIMMICK 業務覆蓋亞洲八個市場——透過 FIMMICK 建立的 KOC 計劃可在無需重建基礎架構的情況下本地化並擴展。", "，社群網絡遍及亞洲八個市場"],
    "zh-hans": ["FIMMICK 在亚洲八大市场均有运营——通过 FIMMICK 构建的 KOC 项目可实现本地化落地和规模化扩展，无需从零重建基础设施。", "，社群网络覆盖亚洲全部八大市场"],
  },
};

type Block = { t: "h" | "p"; x: string } | { t: "ul"; items: string[] };

/** Applies the cuts for one article body in one locale. Returns the same array when nothing applies. */
export function stripUnverifiedClaims<B extends Block>(blocks: B[], slug: string, locale: LegacyLocale): B[] {
  const cuts = UNVERIFIED_CLAIM_CUTS[slug]?.[locale];
  if (!cuts?.length) return blocks;
  const out: B[] = [];
  for (const b of blocks) {
    if (b.t !== "p") {
      out.push(b);
      continue;
    }
    let x = b.x;
    for (const cut of cuts) if (x.includes(cut)) x = x.replace(cut, "");
    if (x === b.x) out.push(b);
    else if (x.trim()) out.push({ ...b, x: x.trim() });
  }
  return out;
}
