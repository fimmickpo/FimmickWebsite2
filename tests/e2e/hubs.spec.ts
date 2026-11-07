import { expect, test } from "@playwright/test";

/** Award pass 2, Phase 5: the hubs read as an editorial list, one row per record. */

test.beforeEach(async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
});

for (const { path, rows } of [
  { path: "/en/functions", rows: 7 },
  { path: "/en/platform", rows: 0 },
]) {
  test(`${path}: editorial rows, no card grid, the row link is named by its headline`, async ({ page }) => {
    await page.goto(path);
    await expect(page.locator(".card-grid, .hub-card")).toHaveCount(0);
    const list = page.locator(".editorial-row");
    if (rows) await expect(list).toHaveCount(rows);
    else expect(await list.count()).toBeGreaterThanOrEqual(10);
    for (const row of await list.all()) {
      const links = row.locator("a");
      await expect(links).toHaveCount(1);
      const headline = (await row.locator("h3").innerText()).replace(/\s+/g, " ").trim();
      await expect(links.first()).toHaveAccessibleName(headline);
    }
    await expect(page.locator("main")).not.toContainText(/Learn more/);
  });
}

test("products and functions name what the link opens", async ({ page }) => {
  await page.goto("/en/products");
  await expect(page.locator("h1")).toBeVisible();
  await expect(page.getByRole("link", { name: "FIMMICK GEOAIMax OS" }).first()).toBeVisible();
  await expect(page.locator("body")).not.toContainText("GEO / AI SEO");
  await page.goto("/en/functions");
  await expect(page.locator(".editorial-row__cue").first()).toHaveText(/See the workflows/);
});

test("the services hub names the specialist services and stays neutral on how they are bought", async ({ page }) => {
  await page.goto("/en/services");
  await expect(page.getByRole("link", { name: /Digital Marketing/ }).first()).toBeVisible();
  await expect(page.getByRole("link", { name: /SEO, GEO & AEO/ }).first()).toBeVisible();
  await expect(page.locator("main")).not.toContainText("Commission a service on its own");
  await expect(page.locator("main")).not.toContainText("subscription is not required");
});
