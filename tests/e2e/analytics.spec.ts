import { expect, test, type Page } from "@playwright/test";

// Post-launch measurement (docs/analytics.md). Test builds load no GTM, so the dataLayer is created
// here; navigation is held back (bubble phase, after the capture-phase tracker) so the events stay
// readable on the page that sent them.
type Push = Record<string, unknown> & { event?: string };

async function prepare(page: Page) {
  await page.addInitScript(() => {
    (window as unknown as { dataLayer: unknown[] }).dataLayer = [];
    document.addEventListener("click", (e) => {
      if ((e.target as Element | null)?.closest?.("a[href]")) e.preventDefault();
    });
  });
}
const events = (page: Page, name: string) =>
  page.evaluate((n) => ((window as unknown as { dataLayer: Push[] }).dataLayer || []).filter((p) => p.event === n), name);

test.beforeEach(async ({ page }) => prepare(page));

test("a call to action that opens the form reports its intent and placement", async ({ page }) => {
  await page.goto("/en/platform");
  await page.locator(".cta-band a[href*='/contact']").first().click();
  const [hit] = await events(page, "cta_clicked");
  expect(hit).toMatchObject({ cta: "contact", placement: "closing_band", path: "/en/platform" });
  expect(String(hit.intent)).toMatch(/^[a-z0-9-]+$/);
});

test("the header consultation link reports a booking click from the header", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/en/platform");
  await page.locator(".site-header a[href$='/contact#book']").first().click();
  expect(await events(page, "cta_clicked")).toEqual([expect.objectContaining({ cta: "book", placement: "header", path: "/en/platform" })]);
  expect(await events(page, "outbound_clicked")).toEqual([]);
});

test("every booking call to action reports where it sits", async ({ page }) => {
  // Booking buttons open the request form on /contact#book (docs/analytics.md): cta_clicked with
  // cta "book", by placement; the request itself is lead_submitted. Some of these buttons only show at
  // one width (the sticky bar on phones, the header button on desktop), so the click is dispatched on
  // the element itself.
  const BOOK = "[href$='/contact#book']";
  const cases: [string, string, string][] = [
    ["/en", `.site-header a.header-cta${BOOK}`, "header"],
    ["/en", `.mobile-menu .mm-pinned a${BOOK}`, "header"],
    ["/en", `#hero-cta${BOOK}`, "hero"],
    ["/en/products/geo", `#hero-cta${BOOK}`, "hero"],
    ["/en", `.sticky-bar a${BOOK}`, "sticky_bar"],
    ["/zh-hant", `section.final a${BOOK}`, "closing_band"],
    ["/zh-hans/products/geo", `section.final a${BOOK}`, "closing_band"],
  ];
  for (const [route, selector, placement] of cases) {
    await page.goto(route);
    await page.evaluate(() => ((window as unknown as { dataLayer: unknown[] }).dataLayer.length = 0));
    await page.locator(selector).first().evaluate((a) => (a as HTMLAnchorElement).click());
    expect(await events(page, "cta_clicked"), `${route} ${selector}`).toEqual([{ event: "cta_clicked", cta: "book", intent: "general", placement, path: route }]);
    expect(await events(page, "outbound_clicked"), `${route} ${selector}`).toEqual([]);
  }
  // The footer address is still an email link.
  await page.goto("/en/scan");
  await page.evaluate(() => ((window as unknown as { dataLayer: unknown[] }).dataLayer.length = 0));
  await page.locator(".site-footer a[href^='mailto:']").first().evaluate((a) => (a as HTMLAnchorElement).click());
  expect(await events(page, "outbound_clicked")).toEqual([{ event: "outbound_clicked", kind: "email", placement: "footer", host: "" }]);
});

test("scan calls to action report scan intent, placement and page", async ({ page }) => {
  await page.goto("/en");
  await page.locator(".c2-scan").click();
  expect(await events(page, "cta_clicked")).toEqual([expect.objectContaining({ cta: "scan", intent: "general", placement: "hero", path: "/en" })]);
});

test("query intent is allowlisted instead of copied from the URL", async ({ page }) => {
  await page.goto("/en/products/geo");
  await expect.poll(() => page.evaluate(() => sessionStorage.getItem("fm_landing"))).toContain("/en/products/geo");
  await page.evaluate(() => {
    const link = document.createElement("a");
    link.href = "/en/contact?intent=secret-code#book";
    link.textContent = "Probe";
    document.body.append(link);
    link.click();
  });
  expect(await events(page, "cta_clicked")).toEqual([expect.objectContaining({ cta: "book", intent: "other", path: "/en/products/geo" })]);
  expect(await page.evaluate(() => JSON.parse(sessionStorage.getItem("fm_cta") ?? "{}").intent)).toBe("other");
});

test("the contact form reports start and conversion with safe origin and option context", async ({ page }) => {
  await page.goto(
    "/en/products/geo?utm_source=Newsletter&utm_medium=email&utm_campaign=geo_launch&utm_content=private%40example.com&utm_term=free%20text&ref=secret",
  );
  await page.locator("#hero-cta").click();
  await page.goto("/en/contact");
  let posted = "";
  await page.route("**/api/contact", async (route) => {
    posted = route.request().postData() ?? "";
    await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ ok: true, delivered: true }) });
  });
  await page.locator("#book-name").focus();
  await page.fill("#book-name", "Test Person");
  await page.fill("#book-email", "test@example.com");
  await page.fill("#book-company", "Example Co");
  await page.selectOption("#book-company-size", "51-200");
  await page.selectOption("#book-timeline", "within-3-months");
  await page.selectOption("#book-time", "weekday-morning");
  await page.fill("#book-message", "Private note");
  await page.check("form#book input[name='consent_contact']");
  await page.click("form#book button[type='submit']");
  await expect(page.locator("#book-sent")).toBeVisible();

  const started = await events(page, "form_started");
  expect(started).toHaveLength(1);
  expect(started[0]).toMatchObject({
    form: "call",
    locale: "en",
    path: "/en/contact",
    preferred_time: "",
    source: "",
    industry: "",
    company_size: "",
    timeline: "",
    origin_cta: "book",
    origin_placement: "hero",
    origin_path: "/en/products/geo",
    origin_intent: "general",
  });
  const submitted = await events(page, "lead_submitted");
  expect(submitted).toHaveLength(1);
  expect(submitted[0]).toMatchObject({
    form: "call",
    locale: "en",
    path: "/en/contact",
    preferred_time: "weekday-morning",
    source: "",
    industry: "",
    company_size: "51-200",
    timeline: "within-3-months",
    origin_cta: "book",
    origin_placement: "hero",
    origin_path: "/en/products/geo",
    origin_intent: "general",
  });
  const all = JSON.stringify(await page.evaluate(() => (window as unknown as { dataLayer: unknown[] }).dataLayer));
  expect(all).not.toMatch(/@|Test Person|Example Co|Private note/);
  expect(await page.evaluate(() => sessionStorage.getItem("fm_cta"))).toBeNull();
  const requestFields = new URLSearchParams(posted);
  expect(requestFields.get("origin_cta")).toBe("book");
  expect(requestFields.get("origin_placement")).toBe("hero");
  expect(requestFields.get("origin_path")).toBe("/en/products/geo");
  expect(requestFields.get("origin_intent")).toBe("general");
  expect(requestFields.get("landing_path")).toBe("/en/products/geo");
  expect(requestFields.get("utm_source")).toBe("newsletter");
  expect(requestFields.get("utm_medium")).toBe("email");
  expect(requestFields.get("utm_campaign")).toBe("geo_launch");
  expect(requestFields.get("utm_content")).toBe("");
  expect(requestFields.get("utm_term")).toBe("");
  expect(requestFields.get("company_size")).toBe("51-200");
  expect(requestFields.get("timeline")).toBe("within-3-months");
  expect(requestFields.has("ref")).toBe(false);
});

test("the scan form keeps safe source and industry IDs on the conversion", async ({ page }) => {
  await page.goto("/en/products/geo");
  await page.locator("#hero-cta").click();
  await page.goto("/en/scan");
  await page.route("**/api/scan", (route) => route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ ok: true, delivered: true }) }));
  await page.fill("#scan-name", "Test Person");
  await page.fill("#scan-email", "test@example.com");
  await page.fill("#scan-company", "Example Co");
  await page.fill("#scan-form-url", "https://example.com");
  await page.selectOption("#scan-industry", "property");
  await page.selectOption("#scan-source", "search");
  await page.selectOption("#scan-company-size", "201-1000");
  await page.selectOption("#scan-timeline", "within-6-months");
  await page.check("form#scan-lead input[name='consent_contact']");
  await page.click("form#scan-lead button[type='submit']");
  await expect(page.locator("#lead-sent")).toBeVisible();

  const submitted = await events(page, "lead_submitted");
  expect(submitted).toHaveLength(1);
  expect(submitted[0]).toMatchObject({
    form: "scan",
    locale: "en",
    path: "/en/scan",
    preferred_time: "",
    source: "search",
    industry: "property",
    company_size: "201-1000",
    timeline: "within-6-months",
    origin_cta: "",
    origin_placement: "",
    origin_path: "",
    origin_intent: "",
  });
  const all = JSON.stringify(await page.evaluate(() => (window as unknown as { dataLayer: unknown[] }).dataLayer));
  expect(all).not.toMatch(/@|Test Person|Example Co|example\.com/);
});

test("a booking CTA does not attribute a scan form from another funnel", async ({ page }) => {
  await page.goto("/en/products/geo");
  await page.locator("#hero-cta").click();
  expect(await page.evaluate(() => sessionStorage.getItem("fm_cta"))).toContain('"cta":"book"');
  await page.goto("/en/scan");
  await page.locator("#scan-name").focus();
  expect((await events(page, "form_started"))[0]).toMatchObject({ form: "scan", origin_cta: "", origin_path: "" });
});

test("honeypot success shows the sent message without counting a lead", async ({ page }) => {
  await page.goto("/en/products/geo");
  await page.locator("#hero-cta").click();
  await page.goto("/en/contact");
  await page.route("**/api/contact", (route) => route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ ok: true, delivered: false }) }));
  await page.fill("#book-name", "Test Person");
  await page.fill("#book-email", "test@example.com");
  await page.fill("#book-company", "Example Co");
  await page.check("form#book input[name='consent_contact']");
  await page.click("form#book button[type='submit']");
  await expect(page.locator("#book-sent")).toBeVisible();
  expect(await events(page, "lead_submitted")).toEqual([]);
  expect(await page.evaluate(() => sessionStorage.getItem("fm_cta"))).toContain('"cta":"book"');
});

test("a failed submit reports its status and keeps the CTA origin for a retry", async ({ page }) => {
  await page.goto("/en/products/geo");
  await page.locator("#hero-cta").click();
  await page.goto("/en/contact");
  await page.route("**/api/contact", (route) => route.fulfill({ status: 502, contentType: "application/json", body: JSON.stringify({ ok: false, error: "failed" }) }));
  await page.fill("#book-name", "Test Person");
  await page.fill("#book-email", "test@example.com");
  await page.fill("#book-company", "Example Co");
  await page.check("form#book input[name='consent_contact']");
  await page.click("form#book button[type='submit']");
  await expect(page.locator("#book-error")).toBeVisible();
  expect((await events(page, "lead_failed"))[0]).toMatchObject({
    form: "call",
    status: 502,
    preferred_time: "",
    source: "",
    industry: "",
    origin_cta: "book",
    origin_path: "/en/products/geo",
  });
  expect(await page.evaluate(() => sessionStorage.getItem("fm_cta"))).toContain('"cta":"book"');
});

test("analytics stores no CTA origin without a data layer or with consent denied", async ({ page }) => {
  await page.goto("/en/products/geo");
  await page.evaluate(() => {
    delete (window as unknown as { dataLayer?: unknown[] }).dataLayer;
  });
  await page.locator("#hero-cta").click();
  expect(await page.evaluate(() => sessionStorage.getItem("fm_cta"))).toBeNull();

  await page.goto("/en/products/geo");
  await page.evaluate(() => {
    document.cookie = "fm_cr=1; Path=/";
    sessionStorage.setItem("fm_cta", JSON.stringify({ cta: "book", placement: "hero", path: "/en/products/geo", intent: "general", savedAt: Date.now() }));
  });
  await page.locator("#hero-cta").click();
  expect(await page.evaluate(() => sessionStorage.getItem("fm_cta"))).toBeNull();
  await page.goto("/en/contact");
  await page.locator("#book-name").focus();
  expect((await events(page, "form_started"))[0]).toMatchObject({ form: "call", origin_cta: "", origin_path: "" });
  expect(await page.evaluate(() => sessionStorage.getItem("fm_cta"))).toBeNull();
  expect(await page.evaluate(() => sessionStorage.getItem("fm_landing"))).toBeNull();
  expect(await page.evaluate(() => sessionStorage.getItem("fm_lead_origin"))).toBeNull();
});

test("switching language reports from and to", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/en/services");
  await page.locator(".lang a[href^='/zh-hant']").first().click();
  expect(await events(page, "locale_switched")).toEqual([expect.objectContaining({ from: "en", to: "zh-hant" })]);
});

test("links that leave the site report the host, email and phone links their kind", async ({ page }) => {
  await page.goto("/en/contact");
  await expect(page.locator("form#book")).toBeVisible();
  await page.evaluate(() => {
    const link = document.createElement("a");
    link.href = "https://example.com/path";
    link.textContent = "External probe";
    document.body.append(link);
    link.click();
  });
  await page.locator(".site-footer a[href^='mailto:']").first().click();
  await page.locator(".site-footer a[href^='tel:']").first().click();
  const out = await events(page, "outbound_clicked");
  expect(out).toEqual([
    expect.objectContaining({ kind: "link", host: "example.com", placement: "page" }),
    expect.objectContaining({ kind: "email", host: "", placement: "footer" }),
    expect.objectContaining({ kind: "phone", host: "", placement: "footer" }),
  ]);
  // Never the address or number itself.
  expect(JSON.stringify(out)).not.toMatch(/@|\+852/);
});

test("the contact page emits no enquiry on load and never the address", async ({ page }) => {
  await page.goto("/zh-hans/contact");
  await expect(page.locator("form#book")).toBeVisible();
  await expect(page.locator(".contact-intents a[href='mailto:business@fimmick.com']")).toBeVisible();
  expect(await events(page, "lead_submitted")).toEqual([]);
  expect(await events(page, "lead_failed")).toEqual([]);
  const all = JSON.stringify(await page.evaluate(() => (window as unknown as { dataLayer: unknown[] }).dataLayer));
  expect(all).not.toContain("example.com");
  expect(all).not.toContain("business@fimmick.com");
});

test("a dead end reports its path and where the visitor came from", async ({ page }) => {
  await page.goto("/en/no-such-page");
  await expect.poll(() => events(page, "page_not_found")).toEqual([expect.objectContaining({ path: "/en/no-such-page", referrer: "direct" })]);
});
