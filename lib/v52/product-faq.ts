// The Simplified catalogue has the FAQ headings. The questions follow the
// English and Traditional product pages, using the current first-scan terms.
const productQuestions: Partial<Record<string, readonly [string, string][]>> = {
  "products/geo": [
    ["GEO / AI SEO 体检会检查什么？", "输入公开网址后，体检会检查网站首页以及 robots.txt、llms.txt 和网站地图等全站文件，评估 AI 搜索工具能否读取网站内容。"],
    ["体检免费吗？", "首次体检免费，无需注册。"],
    ["可以保存体检结果吗？", "可以。创建免费 GEO 账户即可保存扫描结果，之后可登录账户查看报告。"],
    ["分数越高，AI 就一定会推荐我的网站吗？", "分数反映网站的就绪程度。各个 AI 搜索工具会自行决定引用或推荐哪些网站。"],
    ["还有其他 AI 搜索就绪度评估工具吗？", "有。FIMMICK 的 GEO / AI SEO 体检会列出修正建议，供您的网站团队审核和采用。如需协助，您可以和我们商定优先处理哪些修正。"],
  ],
  "products/ai-website": [
    ["网站是按固定套餐交付的吗？", "每个网站都按您的业务需求确定范围。FIMMICK 会根据双方商定的范围建站。"],
    ["谁来决定网站何时上线？", "由您的团队决定。我们会与您一起检查网站，经您批准后才会上线。"],
    ["建站需要多长时间？", "工期取决于项目范围。我们会在与您商定范围时提供时间表。"],
  ],
};

const escapeText = (text: string) => text.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");

export function fillHansProductFaq(html: string, id: string): string {
  const questions = productQuestions[id];
  if (!questions) return html;
  // Only fill the empty container. A catalogue that supplies answers takes precedence.
  return html.replace(/(<div class="sec-head"><h2>(?:\d+\. )?常见问题<\/h2><\/div>)(?=<\/div><\/section>)/,
    heading => heading + '<div class="faq">' + questions.map(([question, answer]) =>
      `<details class="faq-item"><summary>${escapeText(question)}</summary><p>${escapeText(answer)}</p></details>`).join("") + "</div>");
}
