import { expect, test, type Page } from "@playwright/test";

/** Award pass 2, Phase 3: headlines, hero and disclaimers. */

test("inner-page headlines carry the editorial accent", async ({ page }) => {
  await page.goto("/en/platform");
  await expect(page.locator("h1 em.accent")).toHaveText("One workflow you can run.");
  await page.goto("/en/services/digitalmarketing");
  await expect(page.locator("h1")).toHaveText("Campaigns that run as one system");
  await expect(page.locator("h1 em.accent")).toHaveText("as one system");
  await page.goto("/zh-hant/services/digitalmarketing");
  await expect(page.locator("h1 em.accent")).toHaveText("一體化運作");
});

test("the hero states the idea, and the black stage accents the first AI", async ({ page }) => {
  await page.goto("/en");
  await expect(page.locator("h1")).toHaveText("AI Solutions for the AI Age");
  await expect(page.locator("h1 em.accent")).toHaveText("AI");
  await expect(page.locator(".cine-hero__sub")).toHaveText("AI prepares the work, your people decide.");
  await expect(page.locator(".cine-hero__copy p")).toHaveCount(2);
  await expect(page.locator(".cine-hero__body")).toHaveCount(0);
  await expect(page.getByText("Insight briefs, launch content")).toHaveCount(0);
  await expect(page.getByText("AI products for the work that wins customers")).toHaveCount(0);
  await page.goto("/zh-hant");
  await expect(page.locator("h1")).toHaveText("為 AI 時代而設的 AI 方案");
  await expect(page.locator("h1 em.accent")).toHaveText("AI");
  await expect(page.locator(".cine-hero__sub")).toHaveText("AI 負責準備，決定權在您的團隊。");
  await expect(page.locator(".cine-hero__copy p")).toHaveCount(2);
  await expect(page.getByText("為贏得客戶的關鍵工作而設的 AI 產品")).toHaveCount(0);
  const emphasis = await page.locator("h1 em.accent").evaluate((el) => getComputedStyle(el).getPropertyValue("text-emphasis-style") || getComputedStyle(el).getPropertyValue("-webkit-text-emphasis-style"));
  expect(emphasis).toContain("none");
  await page.goto("/zh-hans");
  await expect(page.locator("h1")).toHaveText("为 AI 时代而设的 AI 方案");
  await expect(page.locator("h1 em.accent")).toHaveText("AI");
  await expect(page.locator(".cine-hero__sub")).toHaveText("AI 负责准备，决定权在您的团队。");
  await expect(page.locator(".cine-hero__copy p")).toHaveCount(2);
  await expect(page.getByText("为赢得客户的关键工作而设的 AI 产品")).toHaveCount(0);
  await expect(page.getByText("由 AI 準備，由您決定")).toHaveCount(0);
  await expect(page.getByText("待確認")).toHaveCount(0);
});

test("the hero sample card shows only the current locale's caption", async ({ page }) => {
  const cases = [
    {
      path: "/en",
      text: "Meet the 750 ml bottle that stays put in your bag. Double-wall stainless steel, a lid that locks, and three colours: Harbour Blue, Stone and Lime. Which one is yours?",
      absent: "放進袋中也安心",
    },
    {
      path: "/zh-hant",
      text: "750 毫升，放進袋中也安心。雙層不銹鋼、杯蓋設鎖扣，三款顏色：海港藍、岩石灰、青檸。您會選哪一款？",
      absent: "Meet the 750 ml bottle",
    },
    {
      path: "/zh-hans",
      text: "750 毫升，放进包里也安心。双层不锈钢、杯盖设锁扣，三款颜色：海港蓝、岩石灰、青柠。您会选哪一款？",
      absent: "Meet the 750 ml bottle",
    },
  ] as const;
  for (const item of cases) {
    await page.goto(item.path);
    const drafts = page.locator(".hero-card__draft");
    await expect(drafts, item.path).toHaveCount(1);
    await expect(drafts, item.path).toHaveText(item.text);
    await expect(page.locator(".hero-card"), item.path).not.toContainText(item.absent);
  }
  await page.goto("/zh-hant");
  await expect(page.locator(".hero-card__notice")).toContainText("讓你看清流程");
  await page.goto("/zh-hans");
  await expect(page.locator(".hero-card__notice")).toContainText("让你看清流程");
});

test("caption cards, the night frame, and the page payload use only that locale's sentence", async ({ page, request }) => {
  const en = "Meet the 750 ml bottle that stays put in your bag. Double-wall stainless steel, a lid that locks, and three colours: Harbour Blue, Stone and Lime. Which one is yours?";
  const hant = "750 毫升，放進袋中也安心。雙層不銹鋼、杯蓋設鎖扣，三款顏色：海港藍、岩石灰、青檸。您會選哪一款？";
  const hans = "750 毫升，放进包里也安心。双层不锈钢、杯盖设锁扣，三款颜色：海港蓝、岩石灰、青柠。您会选哪一款？";
  const cases = [
    { path: "/zh-hant", text: hant, lang: "zh-Hant", first: "750 毫升，放進袋中也安心。" },
    { path: "/zh-hans", text: hans, lang: "zh-Hans", first: "750 毫升，放进包里也安心。" },
  ] as const;

  const enHtml = await (await request.get("/en")).text();
  expect(enHtml).toContain(`<p lang="en">${en}</p>`);
  expect(enHtml).toContain("Meet the 750 ml bottle that stays put in your bag.");
  expect(enHtml).toContain(`<p lang="zh-Hant-HK">${hant}</p>`);

  for (const item of cases) {
    const html = await (await request.get(item.path)).text();
    expect(html, item.path).not.toContain("Meet the 750 ml");
    expect(html, item.path).toContain(`<p lang="${item.lang}">${item.text}</p>`);
    expect(html, item.path).toContain(`<p lang="${item.lang}">${item.first}`);

    await page.goto(item.path);
    const artifact = page.locator(".artifact--captions .caption-card");
    await expect(artifact, item.path).toHaveCount(1);
    await expect(artifact.locator("p[lang]"), item.path).toHaveAttribute("lang", item.lang);
    await expect(artifact.locator("p[lang]"), item.path).toHaveText(item.text);
    const night = page.locator(".caption-card--night");
    await expect(night, item.path).toHaveCount(1);
    await expect(night.locator("p[lang]"), item.path).toHaveAttribute("lang", item.lang);
    await expect(night.locator("p[lang]"), item.path).toHaveText(`${item.first} …`);
  }

  await page.goto("/en");
  await expect(page.locator(".artifact--captions .caption-card")).toHaveCount(2);
  await expect(page.locator(".artifact--captions .caption-card").first().locator("p[lang]")).toHaveText(en);
  await expect(page.locator(".artifact--captions .caption-card").nth(1).locator("p[lang]")).toHaveText(hant);
  await expect(page.locator(".caption-card--night")).toHaveCount(2);
  await expect(page.locator(".caption-card--night").first().locator("p[lang]")).toHaveText("Meet the 750 ml bottle that stays put in your bag. …");
  await expect(page.locator(".caption-card--night").nth(1).locator("p[lang]")).toHaveText("750 毫升，放進袋中也安心。 …");
});

test("each hero fact highlights only that locale's phrase", async ({ page }) => {
  const expected = {
    "/en": ["750 ml", "Double-wall stainless steel", "lid that locks", "three colours: Harbour Blue, Stone and Lime"],
    "/zh-hant": ["750 毫升", "雙層不銹鋼", "杯蓋設鎖扣", "三款顏色：海港藍、岩石灰、青檸"],
    "/zh-hans": ["750 毫升", "双层不锈钢", "杯盖设锁扣", "三款颜色：海港蓝、岩石灰、青柠"],
  } as const;
  for (const [path, phrases] of Object.entries(expected)) {
    await page.goto(path);
    const chips = page.locator(".hero-fact");
    await expect(chips, path).toHaveCount(phrases.length);
    for (let i = 0; i < phrases.length; i++) {
      const chip = chips.nth(i);
      const lit = page.locator(".hero-card [data-lit]");
      // A single hover can be lost when the font swaps under the pointer. Re-enter inside the poll.
      await expect.poll(async () => {
        await chip.hover();
        return lit.count();
      }, { timeout: 8_000 }).toBe(1);
      await expect(lit, `${path} fact ${i}`).toHaveText(phrases[i]);
    }
  }
});

test("the hero sample card stays clear of the header", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  for (const size of [
    { width: 1280, height: 800 },
    { width: 1280, height: 720 },
    { width: 375, height: 812 },
  ]) {
    await page.setViewportSize(size);
    for (const path of ["/en", "/zh-hant", "/zh-hans"]) {
      await page.goto(path);
      await page.evaluate(() => document.fonts.ready);
      const gap = await page.evaluate(() => {
        const header = document.querySelector(".site-header")!.getBoundingClientRect().bottom;
        const card = document.querySelector(".hero-card")!.getBoundingClientRect().top;
        return card - header;
      });
      // The photo's top margin is the designed gap. The card must not cross the header.
      expect(gap, `${path} @ ${size.width}x${size.height}`).toBeGreaterThanOrEqual(24);
    }
  }
});

test("the hero copy stays inside the hero at 1280 px and on a phone", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  for (const size of [
    { width: 1280, height: 800 },
    { width: 390, height: 844 },
  ]) {
    await page.setViewportSize(size);
    for (const path of ["/en", "/zh-hant", "/zh-hans"]) {
      await page.goto(path);
      await page.evaluate(() => document.fonts.ready);
      const fit = await page.locator(".cine-hero").evaluate((el) => {
        const hero = el.getBoundingClientRect();
        const spills = (selector: string) => {
          const box = el.querySelector(selector)!.getBoundingClientRect();
          return box.left < hero.left - 1 || box.right > hero.right + 1;
        };
        const accent = el.querySelector("h1 em.accent");
        let accentLines = 0;
        if (accent && document.documentElement.lang === "en") {
          const range = document.createRange();
          range.selectNodeContents(accent);
          const tops = [...range.getClientRects()].map((r) => r.top).sort((a, b) => a - b);
          // Word masks nest spans a few pixels apart; a new line jumps by most of the line height.
          accentLines = tops.filter((top, i) => i === 0 || top - tops[i - 1] > 30).length;
        }
        return { scroll: el.scrollWidth > el.clientWidth + 1, title: spills("h1"), sub: spills(".cine-hero__sub"), accentLines };
      });
      expect(fit.scroll, `${path} @ ${size.width}`).toBe(false);
      expect(fit.title, `${path} @ ${size.width}`).toBe(false);
      expect(fit.sub, `${path} @ ${size.width}`).toBe(false);
      if (path === "/en") expect(fit.accentLines, `accent @ ${size.width}`).toBe(1);
    }
  }
});

/** Distinct line tops of a word inside an element: one entry means the word sits on one line. */
async function lineTops(page: Page, selector: string, word: string) {
  return page.locator(selector).first().evaluate((el, word) => {
    const text = el.textContent ?? "";
    const at = text.indexOf(word);
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    let offset = 0;
    let node: Node | null;
    while ((node = walker.nextNode())) {
      const len = node.textContent!.length;
      if (at >= 0 && at >= offset && at + word.length <= offset + len) {
        const range = document.createRange();
        range.setStart(node, at - offset);
        range.setEnd(node, at - offset + word.length);
        return [...new Set([...range.getClientRects()].map((r) => Math.round(r.top)))];
      }
      offset += len;
    }
    return [];
  }, word);
}

test("Chinese hero text never breaks inside a word at 390 px (時代, 決定)", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/zh-hant");
  await page.waitForTimeout(1500);
  expect(await lineTops(page, "h1", "時代")).toHaveLength(1);
  expect(await lineTops(page, ".cine-hero__sub", "決定")).toHaveLength(1);
});

test("the homepage carries one sample notice; 'Illustrative' and 'people decide' stay rare", async ({ page }) => {
  await page.goto("/en");
  // DOM text, not innerText: content-visibility skips the off-screen bands in innerText.
  const counts = await page.locator("main").evaluate((main) => {
    let illustrative = 0;
    let decide = 0;
    const walker = document.createTreeWalker(main, NodeFilter.SHOW_TEXT);
    let n: Node | null;
    while ((n = walker.nextNode())) {
      const text = n.textContent ?? "";
      decide += (text.match(/people decide/gi) ?? []).length;
      // Photo pills belong to the Phase 6 badge policy, whose own test caps the full count.
      if (!n.parentElement?.closest(".photo__label")) illustrative += (text.match(/illustrative/gi) ?? []).length;
    }
    return { illustrative, decide };
  });
  expect(counts.illustrative).toBeLessThanOrEqual(3);
  expect(counts.decide).toBeLessThanOrEqual(2);
  await expect(page.getByText("Everything on this page runs on sample data")).toHaveCount(1);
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
  // The outcome is the observable state that leads the what-changed block.
  await expect(page.locator("main .section-head", { hasText: /Before and after/ })).toContainText("Key signals now sit in one view");
  // Now offered as links to the product the case reuses.
  const offeredBlock = page.locator("main .stack", { has: page.locator(".eyebrow", { hasText: /^Now offered as$/ }) });
  await expect(offeredBlock.locator('a[href^="/en/products/"]').first()).toBeVisible();
});

test("detail-page heroes say each thing once (headline and lead appear once in main)", async ({ page }) => {
  for (const path of ["/en/solutions/market-intelligence", "/en/products/social-listening", "/en/services/digitalmarketing", "/en/industries/retail-ecommerce"]) {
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
