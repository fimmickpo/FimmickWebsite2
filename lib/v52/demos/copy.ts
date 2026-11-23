/**
 * Product demo copy: the walkthrough captions and the sample-screen labels on the product pages.
 * New strings, drafted to the brand guideline (書面語, 您, no exclamation marks, product UI with synthetic
 * data labelled Sample / 示例, the GEO disclaimer beside any scan claim). Each screen shows only what its
 * product page already states. Pending marketing sign-off. zh-Hans is the zh-Hant text through lib/hans.ts.
 */
export type DemoText = { en: string; "zh-hant": string };

export const DEMO_LABELS = {
  sample: { en: "Sample", "zh-hant": "示例" },
  play: { en: "Play walkthrough", "zh-hant": "播放流程" },
  pause: { en: "Pause", "zh-hant": "暫停" },
  steps: { en: "Walkthrough steps", "zh-hant": "流程步驟" },
  synthetic: { en: "Sample with synthetic data.", "zh-hant": "示例，所用資料均為虛構。" },
} satisfies Record<string, DemoText>;

export const NEW_DEMO_COPY_FOR_APPROVAL = {
  geo: {
    title: { en: "GEO / AI SEO scan", "zh-hant": "GEO / AI SEO 體檢" },
    note: {
      en: "It measures readiness; it does not track AI mentions or guarantee citations.",
      "zh-hant": "體檢量度的是就緒程度，並非 AI 實際提及次數，亦不保證被引用。",
    },
    captions: [
      { en: "Enter your website address.", "zh-hant": "輸入網站地址。" },
      { en: "The scan checks the page and site-wide files.", "zh-hant": "體檢會檢查網頁及全站檔案。" },
      { en: "Read each check and which fixes to take first.", "zh-hant": "查看每項檢查，以及應先處理的修正。" },
      { en: "Your web team reviews and applies the fixes.", "zh-hant": "由您的網站團隊審閱並套用修正。" },
      { en: "Re-scan to check each fix.", "zh-hant": "重新體檢，確認每項修正。" },
    ],
    ui: {
      address: { en: "Website address", "zh-hant": "網站地址" },
      run: { en: "Run free scan", "zh-hant": "免費體檢" },
      scanning: { en: "Scanning", "zh-hant": "體檢中" },
      checking: { en: "Checking", "zh-hant": "檢查中" },
      found: { en: "Found", "zh-hant": "已找到" },
      missing: { en: "Missing", "zh-hant": "未找到" },
      readiness: { en: "Readiness", "zh-hant": "就緒程度" },
      core: { en: "Core", "zh-hant": "Core" },
      extended: { en: "Extended", "zh-hant": "Extended" },
      geoGroup: { en: "GEO", "zh-hant": "GEO" },
      fixFirst: { en: "Fix first", "zh-hant": "優先修正" },
      fix1: { en: "Add an llms.txt file", "zh-hant": "加入 llms.txt 檔案" },
      fix2: { en: "Add FAQ schema to service pages", "zh-hant": "為服務頁加入 FAQ schema" },
      fix3: { en: "Give each page a clear title", "zh-hant": "為每頁設定清晰標題" },
      evidence: { en: "Evidence coverage: 12 of 14 checks", "zh-hant": "證據覆蓋：14 項中的 12 項" },
      applied: { en: "Applied by your web team", "zh-hant": "已由網站團隊套用" },
      inReview: { en: "In review", "zh-hant": "審閱中" },
      control: { en: "Nothing changes on your site until your team applies it.", "zh-hant": "網站團隊套用前，網站不會有任何改動。" },
      rescan: { en: "Re-scan", "zh-hant": "重新體檢" },
      passed: { en: "Now passing", "zh-hant": "現已通過" },
    },
  },
} as const;
