import { expect, test } from "@playwright/test";

test.use({ javaScriptEnabled: false, viewport: { width: 390, height: 844 } });

const products = [
  { slug: "geo", answers: ["全站文件", "首次体检免费，无需注册", "免费 GEO 账户", "自行决定引用或推荐", "网站团队审核和采用"] },
  { slug: "ai-website", answers: ["双方商定的范围", "经您批准后才会上线", "商定范围时提供时间表"] },
];

for (const { slug, answers } of products) {
  test(`Simplified ${slug} FAQ answers open from the keyboard`, async ({ page }) => {
    await page.goto(`/zh-hans/products/${slug}`);
    const section = page.locator("section.sec").filter({ has: page.getByRole("heading", { name: /常见问题$/, level: 2 }) });
    const items = section.locator("details");
    await expect(items).toHaveCount(answers.length);
    for (const [index, text] of answers.entries()) {
      const item = items.nth(index);
      const question = item.locator("summary");
      const answer = item.locator("p");
      await expect(question).toHaveText(/.+？$/);
      await expect(answer).toBeHidden();
      await question.press("Enter");
      await expect(answer).toBeVisible();
      await expect(answer).toContainText(text);
      await question.press("Space");
      await expect(answer).toBeHidden();
    }
  });
}
