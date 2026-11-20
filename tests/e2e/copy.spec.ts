import { expect, test } from "@playwright/test";

/** Headlines and the locked v5.2 hero. The sample-card captions are no longer on the home page. */

test("inner-page headlines carry the editorial accent", async ({ page }) => {
  await page.goto("/en/platform");
  await expect(page.locator("h1 em.accent")).toHaveText("One workflow you can run.");
  await page.goto("/en/industries");
  await expect(page.locator("h1 em.accent")).toHaveText("configured for your sector.");
  await page.goto("/zh-hant/industries");
  await expect(page.locator("h1 em.accent")).toHaveText("按你的行業配置");
});

test("the hero states the idea in each language", async ({ page }) => {
  await page.goto("/en");
  await expect(page.locator("h1")).toHaveText(/AI Solutions\s*for the AI Age/);
  await expect(page.locator(".c2-hero")).toContainText("AI prepares the work, your people decide.");
  await expect(page.locator("main")).toContainText("Public-source scope is assessed per project");
  await page.goto("/zh-hant");
  await expect(page.locator("h1")).toHaveText(/為 AI 時代而設的\s*AI 方案/);
  await expect(page.locator(".c2-hero")).toContainText("AI 負責準備，決定權在您的團隊。");
  await page.goto("/zh-hans");
  await expect(page.locator("h1")).toHaveText(/为 AI 时代而设的\s*AI 方案/);
  await expect(page.locator(".c2-hero")).toContainText("AI 负责准备，决定权在您的团队。");
  await expect(page.locator(".hero-card")).toHaveCount(0);
});

test("case pages read job, what changed, who decided, now offered as", async ({ page }) => {
  await page.goto("/en/case-studies/omni-channel-retail-intelligence");
  const top = (selector: string, text?: RegExp) =>
    (text ? page.locator(selector, { hasText: text }) : page.locator(selector)).first().evaluate((el) => el.getBoundingClientRect().top + window.scrollY);
  const job = await top("main .eyebrow", /^Problem$/);
  const changed = await top("main .section-head", /Before and after/);
  const decided = await top("main .decision-callout");
  const offered = await top("main .eyebrow", /^Now offered as$/);
  expect([job, changed, decided, offered]).toEqual([...[job, changed, decided, offered]].sort((a, b) => a - b));
  await expect(page.locator("main .section-head", { hasText: /Before and after/ })).toContainText("Key signals now sit in one view");
  const offeredBlock = page.locator("main .stack", { has: page.locator(".eyebrow", { hasText: /^Now offered as$/ }) });
  await expect(offeredBlock.locator('a[href^="/en/products/"]').first()).toBeVisible();
});

test("the Simplified Property case emphasizes both example labels, including early rollout", async ({ page }) => {
  await page.goto("/zh-hans/cases/property");
  const agency = "例子一：地产代理。";
  const management = "例子二：物业管理团队。";
  await expect(page.locator("main p > em")).toHaveText([
    agency, management, agency, management, "例子一：地产代理（推行初期）。", management,
  ]);
  await expect(page.locator("main")).not.toContainText("*例子");
});

test("the Simplified About page has unnumbered section headings", async ({ page }) => {
  await page.goto("/zh-hans/about#group");
  await expect(page.getByRole("main").getByRole("heading", { level: 2 })).toHaveText([
    "我们的工作方式", "团队", "集团", "联系我们",
  ]);
  await expect(page.locator("h2#group")).toHaveText("集团");
});

test("legacy detail-page heroes say each thing once", async ({ page }) => {
  for (const path of ["/en/solutions/market-intelligence", "/en/industries/retail-ecommerce", "/en/platform"]) {
    await page.goto(path);
    const repeats = await page.locator("main").evaluate((main) => {
      const norm = (s: string | null) => (s ?? "").replace(/\s+/g, " ").trim();
      const hero = main.querySelector(".page-hero") ?? main;
      const phrases = [hero.querySelector("h1"), hero.querySelector(".lead")].map((el) => norm(el?.textContent ?? null)).filter(Boolean);
      const blocks = [...main.querySelectorAll("h1, h2, h3, p, li, dd")].map((el) => norm(el.textContent));
      return phrases.filter((phrase) => blocks.filter((b) => b === phrase).length > 1);
    });
    expect.soft(repeats, path).toEqual([]);
  }
});
