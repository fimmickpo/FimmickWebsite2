/**
 * Company-scale claims in the June 2026 guides that the site cannot back up, cut at render: agent and
 * brand counts ("4,000+ AI agents", "500+ brands") and "eight Asian markets", which does not match the
 * locations the site states (docs/content/2026-guides-claims-review.md, section A; removal approved by
 * the site owner on 6 Dec 2026). The stored archive stays as exported.
 *
 * Each entry is exact text from that locale's body. A cut that is a whole paragraph drops it; any other
 * cut removes that text from the paragraph. tests/unit/unverified-claims.test.ts checks every cut still
 * matches its source exactly once, so an edited export cannot let a claim back in silently.
 */
import type { LegacyLocale } from "./i18n";

type Cuts = Partial<Record<LegacyLocale, string[]>>;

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
    en: [" [FIMMICK's AI Agent Platform](/platform/agents) currently has over 4,000 AI agents deployed across client operations in eight markets."],
    "zh-hant": ["[FIMMICK的AI代理人平台](/platform/agents)目前已在八個市場的客戶運營中部署超過4,000個AI代理人。"],
    "zh-hans": ["[FIMMICK的AI代理平台](/platform/agents)目前已在八个市场的客户运营中部署了超过4,000个AI代理。"],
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
    en: [" and eight Asian markets"],
    "zh-hant": ["及八個亞洲市場"],
    "zh-hans": ["及八个亚洲市场"],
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
