import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import type { Locale } from "@/lib/i18n";
import { fill, GEO_SCAN_COPY } from "@/lib/v52/geo-scan/copy";
import { getCheckExplanation } from "@/lib/v52/geo-scan/explain";
import { CHECK_KEYS } from "@/lib/v52/geo-scan/types";

const LOCALES: Locale[] = ["en", "zh-hant", "zh-hans"];

type CheckFixture = {
  status: "pass" | "warn" | "fail";
  message: string;
  details?: string;
  diagnostic?: { collection: string; reason?: string };
  geoDetails?: unknown;
};

const passMessages: Record<string, string> = {
  c2_llms_txt: "llms_txt_found",
  c3_bot_access: "bots_all_accessible",
  c4_structured_data: "structured_data_found",
  c5_extractability: "extractability_good",
  c6_llms_full_txt: "llms_full_txt_rich",
  c7_mcp_card: "mcp_card_found",
  c8_sitemap: "sitemap_good",
  c10_headings: "headings_good",
  c12_canonical: "canonical_good",
  c13_render: "server_text_good",
  c14_internal_links: "internal_links_good",
  c15_entity: "entity_schema_found",
  c16_freshness: "freshness_recent",
  c17_citation_density: "citation_density_pass",
  c20_chunkability: "chunkability_pass",
};

const CHECKS: Record<string, CheckFixture> = Object.fromEntries(
  CHECK_KEYS.map((key) => [
    key,
    key === "c1_robots"
      ? { status: "warn", message: "robots_no_ai_rules" }
      : key === "c9_meta_desc"
        ? { status: "warn", message: "meta_desc_length", details: "42 chars (target 50–160)" }
        : key === "c11_faq"
          ? { status: "fail", message: "faq_missing" }
          : key === "c18_factual_density"
            ? {
                status: "fail",
                message: "factual_density_unavailable",
                diagnostic: { collection: "partial", reason: "provider-fallback" },
                geoDetails: { qualityScore: null, uniquenessStatus: "unavailable" },
              }
            : key === "c19_topical_authority"
              ? {
                  status: "warn",
                  message: "topical_authority_unavailable",
                  diagnostic: { collection: "failed", reason: "provider-fallback" },
                  geoDetails: { topicalCoverageScore: 0, detectedClusters: [] },
                }
              : key === "c17_citation_density"
                ? {
                    status: "pass",
                    message: "citation_density_pass",
                    details: "Quality score 72/100",
                    geoDetails: { qualityScore: 72, externalLinks: 2 },
                  }
                : {
                    status: "pass",
                    message: passMessages[key] ?? "check_pass",
                  },
  ]),
) as Record<string, CheckFixture>;

const RESULT = {
  requestedUrl: "https://example.com/",
  url: "https://example.com",
  domain: "example.com",
  industry: "general_b2c",
  region: "global",
  score: 72.5,
  grade: "B",
  accessDenied: false,
  assessed: 18,
  total: 20,
  buckets: {
    core: { earned: 38, max: 45 },
    extended: { earned: 20, max: 30 },
    geo: { earned: 14.5, max: 25 },
  },
  checks: CHECKS,
  fixes: [
    { key: "c1_robots", bucket: "core", assessment: "warn", points: 6, effort: "minutes" },
    { key: "c11_faq", bucket: "extended", assessment: "fail", points: 3, effort: "hours" },
    { key: "c9_meta_desc", bucket: "extended", assessment: "warn", points: 1, effort: "hours" },
  ],
};

const EMPTY_BUCKETS = {
  core: { earned: 0, max: 45 },
  extended: { earned: 0, max: 30 },
  geo: { earned: 0, max: 25 },
};

const jsonBody = (value: unknown) => ({
  contentType: "application/json",
  body: JSON.stringify(value),
});

async function mockOk(page: Page, onRequest?: () => Promise<void>) {
  await page.route("**/api/geo-scan", async (route) => {
    await onRequest?.();
    await route.fulfill({ status: 200, ...jsonBody(RESULT) });
  });
}

for (const locale of LOCALES) {
  test.describe(`${locale} scan`, () => {
    test("validates, scans, renders the result and keeps the consultation form", async ({ page }) => {
      const copy = GEO_SCAN_COPY[locale];
      let apiCalls = 0;
      let release: (() => void) | null = null;
      let gate: Promise<void> | null = null;

      await page.addInitScript(() => {
        (window as unknown as { __scanPrinted: number }).__scanPrinted = 0;
        window.print = () => {
          (window as unknown as { __scanPrinted: number }).__scanPrinted += 1;
        };
      });
      await page.route("**/api/geo-scan", async (route) => {
        apiCalls += 1;
        if (gate) {
          await Promise.race([
            gate,
            new Promise<void>((resolve) => setTimeout(resolve, 1500)),
          ]);
        }
        await route.fulfill({ status: 200, ...jsonBody(RESULT) });
      });

      await page.goto(`/${locale}/scan`);
      const form = page.locator("#geo-scan-form");
      await expect(form).toBeVisible();
      await expect(page.locator("#geo-scan-url")).toHaveAttribute("type", "url");
      await expect(page.locator("#geo-scan-url")).toHaveAttribute("inputmode", "url");
      await expect(page.locator("details.gs-options")).toBeVisible();
      await page.locator("details.gs-options summary").click();
      await expect(form.getByLabel(copy.form.industryLabel)).toHaveValue("general_b2c");
      await expect(form.getByLabel(copy.form.regionLabel)).toHaveValue("global");
      await expect(form.getByLabel(copy.form.industryLabel).locator("option")).toHaveCount(13);
      await expect(form.getByLabel(copy.form.regionLabel).locator("option")).toHaveCount(11);

      await page.getByLabel(copy.form.urlLabel).fill("not a valid url");
      await page.getByRole("button", { name: copy.form.submit }).click();
      await expect(page.locator("#geo-scan-status")).toHaveAttribute("role", "alert");
      await expect(page.locator("#geo-scan-status")).toContainText(copy.errors.invalidUrl);
      await expect(page.getByLabel(copy.form.urlLabel)).toBeFocused();
      expect(apiCalls).toBe(0);
      await expect(page.locator("#geo-scan-result")).toHaveCount(0);

      gate = new Promise<void>((resolve) => {
        release = resolve;
      });
      await page.getByLabel(copy.form.urlLabel).fill("example.com");
      await page.getByRole("button", { name: copy.form.submit }).click();
      await expect(page.locator("#geo-scan-form")).toHaveAttribute("aria-busy", "true");
      await expect(page.getByLabel(copy.form.urlLabel)).toBeDisabled();
      await expect(page.getByRole("button", { name: copy.form.submitting })).toBeDisabled();
      await expect(page.locator("#geo-scan-status")).toContainText(copy.form.scanningStatus);
      release!();
      gate = null;

      await expect(page.locator("#geo-scan-result")).toBeVisible();
      await expect(page.locator("#geo-scan-result-title")).toBeFocused();
      expect(apiCalls).toBe(1);
      await expect(page.locator(".gs-score")).toContainText("72.5");
      await expect(page.locator(".gs-grade")).toHaveText("B");
      await expect(page.locator(".gs-assessed")).toContainText(
        fill(copy.result.assessed, { assessed: 18, total: 20 }),
      );
      await expect(page.getByRole("progressbar")).toHaveCount(3);
      await expect(page.locator(".gs-buckets")).toContainText("38/45");
      await expect(page.locator(".gs-buckets")).toContainText("20/30");
      await expect(page.locator(".gs-buckets")).toContainText("14.5/25");
      await expect(page.locator(".gs-counts")).toContainText(
        fill(copy.result.passed, { count: 15 }),
      );
      await expect(page.locator(".gs-counts")).toContainText(
        fill(copy.result.notAssessed, { count: 2 }),
      );
      await expect(page.locator(".gs-fix")).toHaveCount(3);
      await expect(page.locator(".gs-fix").first()).toContainText(copy.checks.names.c1_robots);
      await expect(page.locator(".gs-fix").first()).toContainText(
        fill(copy.result.priority, { n: 1 }),
      );

      const c11 = page.locator(".gs-check").nth(10);
      const c11Summary = c11.locator("summary");
      await c11Summary.focus();
      await page.keyboard.press("Enter");
      await expect(c11).toHaveAttribute("open", "");
      const explanation = getCheckExplanation("c11_faq", locale);
      await expect(c11).toContainText(copy.checks.detail.fix);
      await expect(c11).toContainText(explanation.fix.fail);
      await c11Summary.focus();
      await page.keyboard.press("Space");
      await expect(c11).not.toHaveAttribute("open", "");

      const c18 = page.locator(".gs-check").nth(17);
      await c18.locator("summary").click();
      await expect(c18.locator(".gs-pill")).toHaveText(copy.checks.statuses.unassessed);
      await expect(c18).toContainText(copy.checks.detail.unassessedNote);
      await expect(c18).toContainText("provider-fallback");

      await page.getByRole("button", { name: copy.result.print }).click();
      expect(
        await page.evaluate(() => (window as unknown as { __scanPrinted: number }).__scanPrinted),
      ).toBe(1);

      await expect(page.locator("#scan-lead")).toHaveAttribute("action", "/api/scan");
      await expect(page.locator("#scan-lead")).toHaveAttribute("method", "post");
      await expect(
        page.locator("#geo-scan-result").getByRole("link", { name: copy.result.consultation }),
      ).toHaveAttribute("href", "#results-call");

      await page.getByRole("button", { name: copy.result.scanAnother }).click();
      await expect(page.locator("#geo-scan-result")).toHaveCount(0);
      await expect(page.getByLabel(copy.form.urlLabel)).toBeFocused();
      await expect(page.getByLabel(copy.form.urlLabel)).toHaveValue("");
    });

    test("maps API and network errors to localized messages without a fake result", async ({ page }) => {
      const copy = GEO_SCAN_COPY[locale];
      let next: { status: number; body: unknown } | "abort" = {
        status: 400,
        body: { error: "INVALID_INPUT" },
      };
      await page.route("**/api/geo-scan", async (route) => {
        if (next === "abort") {
          await route.abort();
          return;
        }
        await route.fulfill({ status: next.status, ...jsonBody(next.body) });
      });
      await page.goto(`/${locale}/scan`);
      await page.getByLabel(copy.form.urlLabel).fill("example.com");

      const cases: Array<[number, string, string]> = [
        [400, "INVALID_INPUT", copy.errors.invalidInput],
        [422, "SCAN_UNREACHABLE", copy.errors.unreachable],
        [429, "RATE_LIMITED", copy.errors.rateLimited],
        [502, "SCAN_PAGE_UNAVAILABLE", copy.errors.pageUnavailable],
        [503, "SCAN_UNAVAILABLE", copy.errors.unavailable],
      ];
      for (const [status, code, message] of cases) {
        next = { status, body: { error: code } };
        await page.getByRole("button", { name: copy.form.submit }).click();
        await expect(page.locator("#geo-scan-result")).toHaveCount(0);
        await expect(page.locator("#geo-scan-status")).toHaveAttribute("role", "alert");
        await expect(page.locator("#geo-scan-status")).toContainText(message);
      }

      next = "abort";
      await page.getByRole("button", { name: copy.form.submit }).click();
      await expect(page.locator("#geo-scan-result")).toHaveCount(0);
      await expect(page.locator("#geo-scan-status")).toContainText(copy.errors.network);
    });

    test("shows the ungraded access-denied state without a score", async ({ page }) => {
      const copy = GEO_SCAN_COPY[locale];
      await page.route("**/api/geo-scan", (route) =>
        route.fulfill({
          status: 200,
          ...jsonBody({
            ...RESULT,
            score: null,
            grade: null,
            accessDenied: true,
            assessed: 0,
            buckets: EMPTY_BUCKETS,
            fixes: [],
          }),
        }),
      );
      await page.goto(`/${locale}/scan`);
      await page.getByLabel(copy.form.urlLabel).fill("example.com");
      await page.getByRole("button", { name: copy.form.submit }).click();
      const result = page.locator("#geo-scan-result");
      await expect(result).toBeVisible();
      await expect(result).toContainText(copy.result.ungradedTitle);
      await expect(result).toContainText(copy.result.ungradedBody);
      await expect(result.locator(".gs-score")).toHaveCount(0);
      await expect(result.locator(".gs-buckets")).toHaveCount(0);
      await expect(result).not.toContainText("0/100");
    });

    test("fits 360, 390 and 1440px and has no axe violations", async ({ page }) => {
      const copy = GEO_SCAN_COPY[locale];
      await mockOk(page);
      for (const width of [360, 390, 1440]) {
        await page.setViewportSize({ width, height: 900 });
        await page.goto(`/${locale}/scan`);
        await page.getByLabel(copy.form.urlLabel).fill("example.com");
        await page.getByRole("button", { name: copy.form.submit }).click();
        await expect(page.locator("#geo-scan-result")).toBeVisible();
        const overflow = await page.evaluate(
          () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
        );
        expect(overflow, `${locale} at ${width}px`).toBeLessThanOrEqual(0);
        if (width === 390 || width === 1440) {
          const results = await new AxeBuilder({ page })
            .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa", "best-practice"])
            .analyze();
          expect(
            results.violations.flatMap((violation) =>
              violation.nodes.map(
                (node) =>
                  `${locale} ${width}: ${violation.id} ${node.target.join(" ")} — ${node.failureSummary ?? ""}`,
              ),
            ),
          ).toEqual([]);
        }
      }
    });
  });
}
