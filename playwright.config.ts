import { defineConfig, devices } from "@playwright/test";

/**
 * Browser regression checks against the production build.
 * Run `npm run build` first; the server below starts `next start` in review
 * mode (SITE_ENV unset → noindex). No enquiry forwarder is configured, so no
 * real message can be sent during tests.
 */
const ENGINE_SET = /(smoke|visual-layer|reflow-focus|menu-a11y|enquiry|craft)\.spec\.ts/;
// A playback-start budget: WebKit starts playback and settles layout later than Blink under four
// parallel workers (the loop players are the visible case). It is set as the project's expect timeout,
// so it applies to every WebKit assertion, not only the loop ones: each polling assertion on the two
// WebKit projects waits up to 15s instead of the 5s default. Fewer workers or retries would slow
// Chromium or hide real failures; this only widens the wait.
const WEBKIT_EXPECT = { timeout: 15_000 };
const PORT = Number(process.env.E2E_PORT || 3100);

export default defineConfig({
  testDir: "tests/e2e",
  timeout: 60_000,
  fullyParallel: true,
  workers: 4,
  reporter: [["list"]],
  use: { baseURL: `http://localhost:${PORT}`, trace: "retain-on-failure" },
  // Chromium runs every spec. Firefox, WebKit and iPhone 14 run the cross-engine set: smoke (home,
  // platform, services, contact, 404, video), visual-layer, reflow-focus, menu-a11y, enquiry and
  // craft (Phase 10). iPad landscape stays on smoke.
  projects: [
    { name: "chromium", use: { ...devices["Desktop Chrome"] } },
    { name: "firefox", use: { ...devices["Desktop Firefox"] }, testMatch: ENGINE_SET },
    { name: "webkit", use: { ...devices["Desktop Safari"] }, testMatch: ENGINE_SET, expect: WEBKIT_EXPECT },
    { name: "Mobile Safari", use: { ...devices["iPhone 14"] }, testMatch: ENGINE_SET, expect: WEBKIT_EXPECT },
    { name: "iPad landscape", use: { ...devices["iPad (gen 7) landscape"] }, testMatch: /smoke\.spec\.ts/ },
  ],
  webServer: {
    command: `npx next start -p ${PORT}`,
    url: `http://localhost:${PORT}/en`,
    // Locally an already-running build is reused; CI always starts the one it just built.
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
    env: { ENQUIRY_FORWARD_URL: "" },
  },
});
