/**
 * Company-scale claims in the June 2026 guides that the site cannot back up, cut at render: agent and
 * brand counts ("4,000+ AI agents", "500+ brands") and "eight Asian markets", which does not match the
 * locations the site states (docs/content/2026-guides-claims-review.md, section A; removal approved by
 * the site owner on 6 Dec 2026). Also two results credited to unnamed clients (section B), which the case
 * policy does not allow without verification; and two survey figures whose source could not be found
 * (section D); and industry benchmarks and market prices with no source (section C, UNSOURCED_BENCHMARK_CUTS).
 * Removal of all of these approved the same day. A second pass (section F, SECOND_PASS_CUTS): competitor prices
 * with no date or source, an unsourced multiple and an unverified Edelman attribution; removal approved 7 Dec 2026. The stored archive stays
 * as exported.
 *
 * Each entry is exact text from that locale's body. A cut equal to a whole heading, paragraph or list item
 * drops it (a list left empty goes too); any other cut removes that text from the block. A cut ending in "…"
 * removes from that text to the end of its block (used where quoting the whole sentence would bring
 * characters into the source that no page publishes, which the font-subset check would then demand). tests/unit/unverified-claims.test.ts checks every cut still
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

const cutsFor = (slug: string, locale: LegacyLocale): string[] => [UNVERIFIED_CLAIM_CUTS, UNSOURCED_BENCHMARK_CUTS, SECOND_PASS_CUTS].flatMap((table) => table[slug]?.[locale] ?? []);

/** One text with the cuts applied: null when a cut is the whole text. */
function cutText(text: string, cuts: string[]): string | null {
  if (cuts.some((cut) => cut.trim() === text.trim())) return null;
  let x = text;
  for (const cut of cuts) {
    if (cut.endsWith("…")) {
      const at = x.indexOf(cut.slice(0, -1));
      if (at >= 0) x = x.slice(0, at);
    } else if (x.includes(cut)) x = x.replace(cut, "");
  }
  return x === text ? text : x.trim() || null;
}

/** Applies the cuts for one article body in one locale. Returns the same array when nothing applies. */
export function stripUnverifiedClaims<B extends Block>(blocks: B[], slug: string, locale: LegacyLocale): B[] {
  const cuts = cutsFor(slug, locale);
  if (!cuts.length) return blocks;
  const out: B[] = [];
  for (const b of blocks) {
    if (b.t === "ul") {
      const items = b.items.map((i) => cutText(i, cuts));
      if (items.every((i, n) => i === b.items[n])) out.push(b);
      else if (items.some((i) => i !== null)) out.push({ ...b, items: items.filter((i): i is string => i !== null) });
      continue;
    }
    const x = cutText(b.x, cuts);
    if (x === b.x) out.push(b);
    else if (x !== null) out.push({ ...b, x });
  }
  return out;
}

// Section C: industry benchmarks and market prices with no source. Whole blocks are copied verbatim.
export const UNSOURCED_BENCHMARK_CUTS: Record<string, Cuts> = {
  "state-of-ai-marketing-asia-2026": {
    "en": [
      "Benchmarks: What Good AI Marketing ROI Looks Like in 2026",
      "Content production efficiency: 60-70% lower cost per asset. Campaign optimisation: 20-35% improvement in cost-per-acquisition. CRM engagement: 40-60% higher open rates, 2-3x higher conversion rates. Customer service cost deflection: 40-50% reductions in inbound volume reaching human agents. Churn reduction: 15-25% reduction in 90-day churn rates.",
    ],
    "zh-hant": [
      "基準指標：2026年優秀AI行銷ROI的標準",
      "**內容生產效率：** 每項素材成本降低60-70%",
      "**活動優化：** 每次獲客成本改善20-35%",
      "**CRM互動：** 開信率提升40-60%，轉換率提升2-3倍",
      "**客戶服務成本轉移：** 觸達人工客服的入站量減少40-50%",
      "**流失率降低：** 90天流失率下降15-25%",
    ],
    "zh-hans": [
      "行业基准：2026年优质AI营销ROI的标准",
      "内容生产效率：单个素材成本降低60–70%。活动优化：每次获客成本改善20–35%。CRM互动：开启率提升40–60%，转化率提升2–3倍。客户服务成本转移：进入人工坐席的入线量减少40–50%。客户流失减少：90天流失率降低15–25%。",
    ],
  },
  "marketing-automation-roi-calculation": {
    "en": [
      "Benchmarks for Asia-Pacific Markets",
      "Welcome email sequences: 3x to 5x ROI over non-automated onboarding",
      "Cart abandonment automation: recovery rates of 5% to 15% of abandoned cart value, with average ROI above 400%",
      "Post-purchase upsell sequences: incremental revenue lift of 10% to 25% on the targeted segment",
      "Lead nurture programmes (B2B): 20% to 30% reduction in sales cycle length",
      "Loyalty re-engagement campaigns: reactivation rates of 8% to 18% for dormant customers",
      "Benchmarks for Asia-Pacific markets",
    ],
    "zh-hant": [
      "亞太市場參考基準數據",
      "歡迎電郵序列：相較非自動化的新客引導，ROI 達 3 至 5 倍",
      "購物車放棄自動化：可回收 5% 至 15% 的放棄購物車金額，平均 ROI 超過 400%",
      "購後追加銷售序列：目標客群的增量收益提升 10% 至 25%",
      "潛在客戶培育方案（B2B）：銷售週期縮短 20% 至 30%",
      "忠誠度再活化行銷活動：休眠客戶的再活化率達 8% 至 18%",
      "亞太市場的參考基準數據",
    ],
    "zh-hans": [
      "亚太市场行业基准",
      "欢迎邮件序列：相较非自动化引导，ROI 达 3 至 5 倍",
      "购物车放弃自动化：可挽回 5% 至 15% 的弃购金额，平均 ROI 超 400%",
      "购后追加销售序列：目标客群增量收入提升 10% 至 25%",
      "潜在客户培育项目（B2B）：销售周期缩短 20% 至 30%",
      "忠诚度再互动活动：沉睡客户激活率达 8% 至 18%",
      "亚太市场的行业基准数据",
    ],
  },
  "kol-vs-koc-marketing-hong-kong": {
    "en": [
      "Cost Structures",
      "KOL cost ranges per activation: Mega KOL (1M+ followers) HKD 100,000-300,000+; Macro KOL (100K-1M) HKD 20,000-100,000; Mid-tier KOL (30K-100K) HKD 5,000-25,000; Micro KOL (10K-30K) HKD 1,000-8,000.",
      "KOC cost ranges per activation: Product seeding only HKD 300-800; Product plus cash incentive HKD 800-3,000; Structured ambassador programme HKD 2,000-6,000 per quarter.",
      " Top-tier Hong Kong KOLs command fees ranging from HKD 20,000 to over HKD 200,000 per campaign.",
      " — often HKD 500 to HKD 3,000",
    ],
    "zh-hant": [
      "費用結構",
      "**KOL 每次合作費用參考：**",
      "頂級 KOL（100 萬粉絲以上）：港幣 10 萬至 30 萬元以上",
      "宏觀 KOL（10 萬至 100 萬粉絲）：港幣 2 萬至 10 萬元",
      "中量級 KOL（3 萬至 10 萬粉絲）：港幣 5,000 至 2.5 萬元",
      "微型 KOL（1 萬至 3 萬粉絲）：港幣 1,000 至 8,000 元",
      "**KOC 每次啟動費用參考：**",
      "純產品派發：港幣 300 至 800 元",
      "產品加現金激勵：港幣 800 至 3,000 元",
      "結構化品牌大使計劃：每季度港幣 2,000 至 6,000 元",
      "香港頂級 KOL 的每次活動報價，由港幣 2 萬元至逾 20 萬元不等。",
      "，通常約港幣 500 至 3,000 元",
    ],
    "zh-hans": [
      "成本结构",
      "KOL 单次激活费用参考范围：头部 KOL（粉丝 100 万以上）10 万至 30 万港元以上；宏观 KOL（10 万至 100 万粉丝）2 万至 10 万港元；中腰部 KOL（3 万至 10 万粉丝）5,000 至 2.5 万港元；微型 KOL（1 万至 3 万粉丝）1,000 至 8,000 港元。",
      "KOC 单次激活费用参考范围：纯产品寄送 300 至 800 港元；产品加现金激励 800 至 3,000 港元；结构化品牌大使计划每季度 2,000 至 6,000 港元。",
      "香港顶级 KOL 每次合作的费用从 2 万港元到逾 20 万港元不等。",
      "，通常在 500 至 3,000 港元之间",
    ],
  },
  "whatsapp-marketing-automation-hong-kong": {
    "en": [
      " — open rates on WhatsApp messages consistently exceed 90%",
      " (typically 15-35% for well-targeted WhatsApp campaigns in Hong Kong)",
    ],
    "zh-hant": [
      "——WhatsApp 訊息的開啟率持續超過 90%",
      "（香港精準定向的 WhatsApp 推廣活動通常介乎 15% 至 35%）",
    ],
    "zh-hans": [
      "——WhatsApp 消息的打开率长期稳定在 90% 以上",
      "（香港精准定向 WhatsApp 活动的点击率通常在 15%–35% 之间）",
    ],
  },
  "marketing-automation-hong-kong": {
    "en": [
      " Over 70% of Hong Kong consumers prefer messaging apps over email for brand communication.",
    ],
    "zh-hant": [
      "超過七成香港消費者在與品牌溝通時，偏好即時通訊應用程式而非電郵。",
    ],
    "zh-hans": [
      "超过70%的香港消费者在品牌沟通上更倾向于使用即时通讯应用，而非电子邮件。",
    ],
  },
  "crm-loyalty-programs-asia": {
    "en": [
      " — then discover that fewer than 20% of enrolled members are genuinely active after 12 months",
      ", where consumers hold an average of eight loyalty memberships but actively use fewer than three",
    ],
    "zh-hant": [
      "，卻發現在入會 12 個月後，真正活躍的會員往往不足兩成",
      "消費者平均持有八個忠誠度會籍，但實際使用的卻不足三個，",
    ],
    "zh-hans": [
      "，却发现注册会员中真正活跃的比例在12个月后往往不足20%",
      "消费者平均持有八个忠诚度会员资格，但实际使用的不超过三个，",
    ],
  },
  "corporate-ai-training-hong-kong": {
    "en": [
      " Completion rates for self-directed corporate e-learning programmes average below 15%.",
    ],
    "zh-hant": [
      "企業自主e-learning課程的完成率平均低於15%。",
    ],
    "zh-hans": [
      "企业自主学习电子课程的平均完课率低于15%，",
    ],
  },
  "koc-marketing-hong-kong-playbook": {
    "en": [
      " Research across Asian markets consistently shows micro and nano creators generating 3x to 8x the engagement rate of accounts with 100,000 or more followers.",
    ],
    "zh-hant": [
      "亞洲市場的研究數據一致顯示，微型及奈米創作者的互動率是擁有 10 萬或以上粉絲帳號的 3 至 8 倍。",
    ],
    "zh-hans": [
      "亚洲市场研究数据持续显示，微型和纳米创作者的互动率是拥有 10 万及以上粉丝账号的 3 至 8 倍。",
    ],
  },
};

// Section F: what a second pass found after the removals above.
export const SECOND_PASS_CUTS: Record<string, Cuts> = {
  "fimmick-vs-sprinklr": {
    en: [" Contracts typically start at USD 100,000 per year."],
    "zh-hant": ["，合約通常起步於每年 10 萬美元"],
    "zh-hans": ["，合同通常从每年 10 万美元起步"],
  },
  "fimmick-vs-salesforce-marketing-cloud": {
    en: ["Salesforce Marketing Cloud pricing starts at around USD 1,250 per month for basic tiers and scales rapidly. Enterprise deployments typically run USD 50,000 to USD 500,000 or more annually before implementation costs. "],
    "zh-hant": ["Salesforce Marketing Cloud 的基礎方案定價約由每月 USD 1,250 起，並隨需求快速上升。企業級部署在實施費用之外，年費通常達 USD 50,000 至 USD 500,000 或以上。"],
    "zh-hans": ["Salesforce Marketing Cloud 基础版定价约从每月 1,250 美元起，并随规模快速增长。企业级部署的年度费用通常在 50,000 至 500,000 美元以上，尚不含实施费用。"],
  },
  "first-party-data-strategy-asia": {
    en: [" — brands that frame consent as a benefit see opt-in rates two to three times higher"],
    "zh-hant": ["——以利益框架呈現同意的品牌，其用戶授權率往往高出兩至三倍"],
    "zh-hans": ["——将同意定位为用户利益的品牌，其授权率往往高出两到三倍"],
  },
  "koc-marketing-hong-kong-playbook": {
    // The paragraph's last sentence, from its start to the end.
    en: [" Consumer trust in advertising in Hong Kong is low — a 2023 Edelman Trust Barometer survey found…"],
    "zh-hant": ["香港消費者對廣告的信任度偏低——2023 年愛德曼信任度調查發現…"],
    "zh-hans": ["香港消费者对广告的信任度较低——2023 年爱德曼信任晴雨表调查显示…"],
  },
};
