import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test, type Page } from "@playwright/test";
import { LOOP_AV1_DECODING, LOOP_MP4_TYPE, LOOP_WEBM_TYPE } from "@/lib/v52/loop-choice";

/**
 * Product loops (components/v52/media): poster first, one plays at a time, never against the visitor.
 * These need the loops wired onto /en (the home page), so they run once that wiring is in.
 */
const LOOP_FILES = /\/media\/product-loops\/.*\.(webm|mp4)/;

const firstLoop = (page: Page) => page.locator("[data-loop]").first();

// Instant, not the page's smooth scroll: Firefox keeps animating after the call, so a later click lands on a moving target.
async function scrollToLoop(page: Page, index = 0) {
  await page.locator("[data-loop]").nth(index).evaluate((el) => el.scrollIntoView({ block: "center", behavior: "instant" }));
}

const isPaused = (page: Page, index = 0) =>
  page.locator("[data-loop] video").nth(index).evaluate((v) => (v as HTMLVideoElement).paused);

const currentSrc = (page: Page, index = 0) =>
  page.locator("[data-loop] video").nth(index).evaluate((v) => (v as HTMLVideoElement).currentSrc);

type LoopKind = "webm" | "mp4";
type LoopEngine = { chosen: LoopKind; playable: Record<LoopKind, boolean> };

/**
 * What this engine tells the page, read the way LoopPlayer reads it: the player picks the AV1 WebM exactly when
 * decodingInfo (same config) says supported && smooth, else the MP4; canPlayType says which files it can play
 * at all (Linux WebKit in CI may decode neither). Decided in the page, not by browser name. `noAnswer` skips
 * the query, for a page whose decodingInfo is stubbed never to answer (the player then takes the MP4).
 */
const loopEngine = (page: Page, noAnswer = false): Promise<LoopEngine> =>
  page.evaluate(
    async ({ config, webmType, mp4Type, noAnswer }) => {
      let smoothAv1 = false;
      try {
        const mc = navigator.mediaCapabilities;
        if (!noAnswer && mc && typeof mc.decodingInfo === "function") {
          const r = await mc.decodingInfo(config as MediaDecodingConfiguration);
          smoothAv1 = r.supported && r.smooth;
        }
      } catch {
        smoothAv1 = false;
      }
      const v = document.createElement("video");
      return {
        chosen: (smoothAv1 ? "webm" : "mp4") as "webm" | "mp4",
        playable: { webm: v.canPlayType(webmType) !== "", mp4: v.canPlayType(mp4Type) !== "" },
      };
    },
    { config: LOOP_AV1_DECODING, webmType: LOOP_WEBM_TYPE, mp4Type: LOOP_MP4_TYPE, noAnswer },
  );

const otherKind = (k: LoopKind): LoopKind => (k === "webm" ? "mp4" : "webm");
/** The file the loop should end up playing: the chosen one, else (after the one-time swap) the other, else none. */
const playsFile = ({ chosen, playable }: LoopEngine): LoopKind | null =>
  playable[chosen] ? chosen : playable[otherKind(chosen)] ? otherKind(chosen) : null;
const endsWith = (k: LoopKind) => (k === "webm" ? /\.webm$/ : /\.mp4$/);

/** Skips a test whose premise is a playing loop in an engine that can play neither file. */
async function skipUnlessLoopsPlay(page: Page) {
  test.skip(playsFile(await loopEngine(page)) === null, "this engine can play neither loop file (canPlayType is empty for both)");
}

/** Records every -loop. request that fails or comes back 400+. */
function watchLoopRequests(page: Page) {
  const bad: string[] = [];
  page.on("requestfailed", (r) => {
    if (/-loop\./.test(r.url())) bad.push(`${r.url()} failed: ${r.failure()?.errorText}`);
  });
  page.on("response", (r) => {
    if (/-loop\./.test(r.url()) && r.status() >= 400) bad.push(`${r.url()} ${r.status()}`);
  });
  return bad;
}

/**
 * After the first loop was asked to play: exactly one source. Where the chosen file plays, it is the one
 * playing and no loop request failed; where only the other plays, the one-time swap plays that; where neither
 * plays, the loop is left paused with the button on Play (the structural part still holds).
 */
async function expectLoopOutcome(page: Page, engine: LoopEngine, bad: string[], answerMayBeLate = false) {
  const sources = firstLoop(page).locator("video source");
  await expect(sources).toHaveCount(1);
  const file = playsFile(engine);
  if (file) {
    await expect.poll(() => isPaused(page)).toBe(false);
    // With answerMayBeLate, the player may have chosen before the engine answered mediaCapabilities, and then it plays the
    // MP4 by design (the "has not answered yet" test below pins that case). Either way one file plays and none is abandoned.
    const accepted = answerMayBeLate && file === "webm" && engine.playable.mp4 ? /\.(webm|mp4)$/ : endsWith(file);
    await expect.poll(() => currentSrc(page)).toMatch(accepted);
    // Long enough for an engine to give up on a source and move to the next (what two sources did on WebKit).
    await page.waitForTimeout(1500);
    if (file === engine.chosen || answerMayBeLate) expect(bad).toEqual([]);
  } else {
    await expect.poll(() => isPaused(page)).toBe(true);
    await expect(firstLoop(page).locator(".vl-loop__btn")).toHaveText("Play");
    expect([LOOP_WEBM_TYPE, LOOP_MP4_TYPE]).toContain(await sources.first().getAttribute("type"));
  }
  await expect(sources).toHaveCount(1);
}

test("a loop below the fold loads only its poster until scrolled to", async ({ page }) => {
  const requests: string[] = [];
  page.on("request", (r) => {
    if (LOOP_FILES.test(r.url())) requests.push(r.url());
  });
  await page.goto("/en");
  await expect(firstLoop(page)).toBeAttached();
  await page.waitForTimeout(1000);
  expect(requests).toHaveLength(0);
  await skipUnlessLoopsPlay(page);

  await scrollToLoop(page);
  await expect.poll(() => isPaused(page)).toBe(false);
  // The request follows play() by a moment (WebKit on a phone: most of a second). Playwright's Windows WebKit
  // fetches an MP4 in its media player, outside the page's network events, so there the clip's metadata
  // arriving (readyState >= HAVE_METADATA) is the evidence instead.
  await expect
    .poll(async () => requests.length > 0 || (await page.locator("[data-loop] video").first().evaluate((v) => (v as HTMLVideoElement).readyState)) >= 1)
    .toBe(true);
});

test("home catalogue cards put copy before the loop and the Play control below the video frame", async ({ page }) => {
  await page.goto("/en");
  const card = page.locator(".catalog .pcard:has(.vl-loop)").first();
  await card.scrollIntoViewIfNeeded();
  const layout = await card.evaluate((c) => {
    const paragraph = c.querySelector(":scope > p")!.getBoundingClientRect();
    const loop = c.querySelector(".vl-loop")!.getBoundingClientRect();
    const frame = c.querySelector(".vl-loop > div")!.getBoundingClientRect();
    const button = c.querySelector(".vl-loop__btn")!.getBoundingClientRect();
    const foot = c.querySelector(".vl-loop__foot")!.getBoundingClientRect();
    const cardBox = c.getBoundingClientRect();
    return {
      paragraphBottom: paragraph.bottom,
      loopTop: loop.top,
      frameBottom: frame.bottom,
      buttonTop: button.top,
      buttonRight: button.right,
      footTop: foot.top,
      cardRight: cardBox.right,
    };
  });
  expect(layout.paragraphBottom).toBeLessThanOrEqual(layout.loopTop + 1);
  expect(layout.footTop).toBeGreaterThanOrEqual(layout.frameBottom - 1);
  expect(layout.buttonTop).toBeGreaterThanOrEqual(layout.frameBottom);
  expect(layout.buttonRight).toBeLessThanOrEqual(layout.cardRight + 1);
});

test.describe("loop sources", () => {
  test("server HTML ships no loop sources", async ({ request }) => {
    const html = await (await request.get("/en")).text();
    const tags = html.match(/<video class="vl-loop__video"[^>]*>.{0,10}/g) ?? [];
    expect(tags.length).toBeGreaterThan(0);
    for (const tag of tags) {
      expect(tag).toContain("data-webm=");
      expect(tag).toContain("data-mp4=");
      expect(tag).toMatch(/>\s*<\/video>/);
    }
    expect(html).not.toMatch(/<video[^>]*vl-loop__video[^>]*>\s*<source/);
  });

  test("reduced motion fetches no loop video until Play", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    const requests: string[] = [];
    page.on("request", (r) => {
      if (LOOP_FILES.test(r.url())) requests.push(r.url());
    });
    await page.goto("/en");
    await expect(firstLoop(page)).toBeAttached();
    await scrollToLoop(page);
    await page.waitForTimeout(1500);
    expect(requests).toHaveLength(0);
    const btn = firstLoop(page).locator(".vl-loop__btn");
    await expect(btn).toHaveText("Play");

    const engine = await loopEngine(page);
    await btn.click();
    await expectLoopOutcome(page, engine, []);
  });

  test("a played loop has one source, chosen by what the engine decodes, and abandons no request", async ({ page, browserName }) => {
    const bad = watchLoopRequests(page);
    await page.goto("/en");
    const engine = await loopEngine(page);
    await scrollToLoop(page);
    // On a busy CI runner WebKit's answer has reached the player after it chose (seen in WebKit and the emulated iPhone), so
    // there either file may play. Chromium and Firefox answer in time and must play the file they decode best.
    await expectLoopOutcome(page, engine, bad, browserName === "webkit");
  });

  for (const [name, caps] of [
    ["has no navigator.mediaCapabilities", "missing"],
    ["has not answered yet", "pending"],
  ] as const) {
    test(`a browser that ${name} plays the MP4 and abandons no request`, async ({ page }) => {
      await page.addInitScript((mode) => {
        Object.defineProperty(Navigator.prototype, "mediaCapabilities", {
          configurable: true,
          get: () => (mode === "missing" ? undefined : { decodingInfo: () => new Promise(() => {}) }),
        });
      }, caps);
      const bad = watchLoopRequests(page);
      await page.goto("/en");
      // The stub hides the engine's answer from loopEngine too, so it reports "mp4" like the player.
      const engine = await loopEngine(page, caps === "pending");
      expect(engine.chosen).toBe("mp4");
      await scrollToLoop(page);
      await expectLoopOutcome(page, engine, bad);
    });
  }

  test("a loop whose chosen file fails plays the other one, once", async ({ page, browserName }) => {
    // Playwright's Windows WebKit fetches media outside the page's network, so a route cannot fail it there.
    test.skip(browserName === "webkit", "media requests are not routable in Playwright's WebKit");
    await page.goto("/en");
    const engine = await loopEngine(page);
    const other = otherKind(engine.chosen);
    test.skip(!engine.playable[other], `this engine cannot play the ${other} fallback`);
    await page.route(new RegExp(`-loop\\.${engine.chosen}$`), (route) => route.fulfill({ status: 404, body: "" }));
    await scrollToLoop(page);
    await expect.poll(() => isPaused(page)).toBe(false);
    await expect.poll(() => currentSrc(page)).toMatch(endsWith(other));
    await expect(firstLoop(page).locator("video source")).toHaveCount(1);
    await expect(firstLoop(page).locator(".vl-loop__btn")).toHaveText("Pause");
  });

  // iOS Low Power Mode with a dead WebM on a device that answers smooth AV1: autoplay is refused; Play fails
  // the WebM and swaps to the MP4, whose play (from the error event, outside the gesture) is refused too and
  // strips it. The next Play must bring back the MP4, not the dead WebM.
  test("after a swap, a refused play re-attaches the file it swapped to", async ({ page, browserName }) => {
    test.skip(browserName === "webkit", "media requests are not routable in Playwright's WebKit");
    await page.addInitScript(() => {
      const w = window as unknown as { __allow: boolean; __playCalls: number };
      w.__allow = false;
      w.__playCalls = 0;
      // Only a play made inside a visitor's click is allowed; every other play is refused like Low Power Mode.
      document.addEventListener("click", () => (w.__allow = true), { capture: true });
      const play = HTMLMediaElement.prototype.play;
      HTMLMediaElement.prototype.play = function (this: HTMLMediaElement) {
        w.__playCalls++;
        if (!w.__allow) return Promise.reject(new DOMException("The request is not allowed.", "NotAllowedError"));
        w.__allow = false;
        return play.call(this);
      };
    });
    const requests: string[] = [];
    page.on("request", (r) => {
      if (LOOP_FILES.test(r.url())) requests.push(r.url());
    });
    await page.goto("/en");
    const engine = await loopEngine(page);
    const other = otherKind(engine.chosen);
    test.skip(!engine.playable[other], `this engine cannot play the ${other} fallback`);
    await page.route(new RegExp(`-loop\\.${engine.chosen}$`), (route) => route.fulfill({ status: 404, body: "" }));
    const video = page.locator("[data-loop] video").first();
    const state = () => video.evaluate((v) => ({ sources: v.querySelectorAll("source").length, paused: (v as HTMLVideoElement).paused }));
    await scrollToLoop(page);
    await expect.poll(() => page.evaluate(() => (window as unknown as { __playCalls: number }).__playCalls)).toBeGreaterThanOrEqual(1);
    await expect.poll(state).toEqual({ sources: 0, paused: true });

    const btn = firstLoop(page).locator(".vl-loop__btn");
    await btn.click(); // the chosen file 404s, the swap's play is refused, and the swapped-to source is stripped
    await expect.poll(() => requests.some((u) => u.endsWith(`.${engine.chosen}`))).toBe(true);
    await expect.poll(state).toEqual({ sources: 0, paused: true });
    await expect(btn).toHaveText("Play");

    await btn.click();
    await expect.poll(() => isPaused(page)).toBe(false);
    await expect.poll(() => currentSrc(page)).toMatch(endsWith(other));
    await expect(firstLoop(page).locator("video source")).toHaveCount(1);
    await expect(btn).toHaveText("Pause");
  });

  test("a loop whose files both fail stays paused on Play and stops trying", async ({ page, browserName }) => {
    test.skip(browserName === "webkit", "media requests are not routable in Playwright's WebKit");
    const requests: string[] = [];
    page.on("request", (r) => {
      if (LOOP_FILES.test(r.url())) requests.push(r.url());
    });
    await page.route(/-loop\.(webm|mp4)$/, (route) => route.fulfill({ status: 404, body: "" }));
    await page.goto("/en");
    await scrollToLoop(page);
    await expect.poll(() => requests.some((u) => u.endsWith(".webm")) && requests.some((u) => u.endsWith(".mp4"))).toBe(true);
    await expect.poll(() => isPaused(page)).toBe(true);
    const btn = firstLoop(page).locator(".vl-loop__btn");
    await expect(btn).toHaveText("Play");
    await expect(firstLoop(page).locator("video source")).toHaveCount(1);
    // No retry loop: scrolling away and back, or pressing Play, fetches nothing more.
    const seen = requests.length;
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
    await page.waitForTimeout(300);
    await scrollToLoop(page);
    await btn.click();
    await page.waitForTimeout(1500);
    expect(requests.length).toBe(seen);
    expect(await isPaused(page)).toBe(true);
    await expect(btn).toHaveText("Play");
  });

  test("a second play does not duplicate sources", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/en");
    await skipUnlessLoopsPlay(page);
    await scrollToLoop(page);
    const btn = firstLoop(page).locator(".vl-loop__btn");
    await btn.click();
    await expect.poll(() => isPaused(page)).toBe(false);
    await btn.click();
    await expect.poll(() => isPaused(page)).toBe(true);
    await btn.click();
    await expect.poll(() => isPaused(page)).toBe(false);
    await expect(firstLoop(page).locator("video source")).toHaveCount(1);
  });
});

test("a refused play leaves the poster and a Play button", async ({ page }) => {
  const errors: Error[] = [];
  page.on("pageerror", (e) => errors.push(e));
  await page.addInitScript(() => {
    const w = window as unknown as { __playCalls: number };
    w.__playCalls = 0;
    HTMLMediaElement.prototype.play = () => {
      w.__playCalls++;
      return Promise.reject(new DOMException("NotAllowedError"));
    };
  });
  await page.goto("/en");
  await scrollToLoop(page);
  // The player is hydrated and wired: it tried to play the loop in view (so "Play" below is its doing).
  await expect.poll(() => page.evaluate(() => (window as unknown as { __playCalls: number }).__playCalls)).toBeGreaterThanOrEqual(1);
  await page.waitForTimeout(800);
  const btn = firstLoop(page).locator(".vl-loop__btn");
  await expect(btn).toHaveText("Play");
  await expect(btn).toHaveAttribute("aria-label", /^Play the .+ clip$/);
  await expect(firstLoop(page).locator(".vl-loop__poster")).toBeVisible();
  expect(errors).toEqual([]);
});

// iOS Low Power Mode refuses autoplay with NotAllowedError. WebKit starts fetching a clip as soon as it has
// sources, so a refused first play must leave the video source-less again (LoopPlayer's settle).
test("a refused autoplay leaves no sources, and a later Play still plays", async ({ page }) => {
  await page.addInitScript(() => {
    const w = window as unknown as { __refuse: boolean; __playCalls: number };
    w.__refuse = true;
    w.__playCalls = 0;
    const play = HTMLMediaElement.prototype.play;
    HTMLMediaElement.prototype.play = function (this: HTMLMediaElement) {
      w.__playCalls++;
      return w.__refuse ? Promise.reject(new DOMException("The request is not allowed.", "NotAllowedError")) : play.call(this);
    };
  });
  await page.goto("/en");
  await scrollToLoop(page);
  await expect.poll(() => page.evaluate(() => (window as unknown as { __playCalls: number }).__playCalls)).toBeGreaterThanOrEqual(1);
  const btn = firstLoop(page).locator(".vl-loop__btn");
  // Settled: the refused play took its source off again, leaving the video empty (NETWORK_EMPTY) and paused.
  await expect
    .poll(() =>
      page
        .locator("[data-loop] video")
        .first()
        .evaluate((v) => ({ sources: v.querySelectorAll("source").length, network: (v as HTMLVideoElement).networkState, paused: (v as HTMLVideoElement).paused })),
    )
    .toEqual({ sources: 0, network: 0, paused: true });
  await expect(btn).toHaveText("Play");
  await skipUnlessLoopsPlay(page);

  // The visitor presses Play once playback is allowed: the source goes back on and the clip plays. Playback is
  // allowed from the click itself (a capture listener runs before the player's), so an intersection update
  // cannot autoplay the loop just before the click and turn that click into a Pause.
  await page.evaluate(() =>
    document.addEventListener("click", () => ((window as unknown as { __refuse: boolean }).__refuse = false), { capture: true, once: true }),
  );
  await btn.click();
  await expect.poll(() => isPaused(page)).toBe(false);
  await expect(firstLoop(page).locator("video source")).toHaveCount(1);
  await expect(btn).toHaveText("Pause");
});

test("a paused loop stays paused after scrolling away and back", async ({ page, browserName }) => {
  await page.goto("/en");
  await skipUnlessLoopsPlay(page);
  await scrollToLoop(page);
  await expect.poll(() => isPaused(page)).toBe(false);
  // Firefox: pause a loop that is really playing (frames advancing), not one whose play() is still pending,
  // or its smooth-scroll intersection updates race the click. Not on WebKit: Playwright's Linux WebKit (CI)
  // ships without the decoders for these clips, so frames never advance there, and pausing a pending play
  // is what a visitor on a slow connection does anyway.
  if (browserName === "firefox") {
    await expect.poll(() => page.locator("[data-loop] video").first().evaluate((v) => (v as HTMLVideoElement).currentTime)).toBeGreaterThan(0);
  }

  await firstLoop(page).locator(".vl-loop__btn").click();
  await expect.poll(() => isPaused(page)).toBe(true);

  await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
  await page.waitForTimeout(500);
  await scrollToLoop(page);
  await page.waitForTimeout(800);
  expect(await isPaused(page)).toBe(true);
  await expect(firstLoop(page).locator(".vl-loop__btn")).toHaveText("Play");
});

test("hiding the tab pauses the playing loop", async ({ page }) => {
  await page.goto("/en");
  await skipUnlessLoopsPlay(page);
  await scrollToLoop(page);
  await expect.poll(() => isPaused(page)).toBe(false);

  const setHidden = (hidden: boolean) =>
    page.evaluate((h) => {
      Object.defineProperty(document, "hidden", { configurable: true, get: () => h });
      Object.defineProperty(document, "visibilityState", { configurable: true, get: () => (h ? "hidden" : "visible") });
      document.dispatchEvent(new Event("visibilitychange"));
    }, hidden);

  await setHidden(true);
  await expect.poll(() => isPaused(page)).toBe(true);
  await setHidden(false);
  await expect.poll(() => isPaused(page)).toBe(false);
});

test("a loop whose files both fail gives up the autoplay slot and its Play pauses nothing", async ({ page, browserName }) => {
  test.skip(browserName === "webkit", "media requests are not routable in Playwright's WebKit");
  await page.setViewportSize({ width: 1440, height: 2400 });
  // The capped desktop hero puts the first job loop in view at mount, so it starts before a route
  // installed after load. Block its two files before navigating: it must fail on its first play.
  const html = await (await page.request.get("/en")).text();
  const firstVideo = html.match(/<figure[^>]*data-loop="[^"]*"[^>]*>[\s\S]*?<video[^>]*>/)?.[0] ?? "";
  const files = [
    firstVideo.match(/data-webm="([^"]+)"/)?.[1] ?? "",
    firstVideo.match(/data-mp4="([^"]+)"/)?.[1] ?? "",
  ];
  expect(files[0]).toBeTruthy();
  expect(files[1]).toBeTruthy();
  await page.route((url) => files.includes(url.pathname), (route) => route.fulfill({ status: 404, body: "" }));
  await page.goto("/en");
  await skipUnlessLoopsPlay(page);
  const loops = page.locator("[data-loop]");
  await expect.poll(() => loops.count()).toBeGreaterThanOrEqual(2);
  const second = await loops.nth(1).locator("video").evaluate((v) => (v as HTMLVideoElement).dataset.webm);
  expect(second).not.toBe(files[0]);
  // The first loop wholly in view and the second at least half (but less): the broken first loop is the more
  // visible, so only skipping it lets the second autoplay.
  // Repeated: sections below the fold skip rendering (content-visibility: auto) until near, so the first
  // scroll can move the layout.
  for (let i = 0; i < 4; i++) {
    await page.evaluate(() => {
      const [a, b] = Array.from(document.querySelectorAll("[data-loop]")).map((el) => el.getBoundingClientRect());
      const top = window.scrollY + b.bottom - window.innerHeight - b.height * 0.2; // b ends 20% below the fold
      window.scrollTo({ top: Math.min(top, window.scrollY + a.top), behavior: "instant" });
    });
    await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => r(null)))));
  }
  const ratio = (i: number) =>
    loops.nth(i).evaluate((el) => {
      const r = el.getBoundingClientRect();
      return (Math.max(0, Math.min(r.bottom, window.innerHeight) - Math.max(r.top, 0))) / r.height;
    });
  expect(await ratio(0)).toBeGreaterThan(await ratio(1));
  expect(await ratio(1)).toBeGreaterThanOrEqual(0.5);
  const playingIndexes = () =>
    page.locator("[data-loop] video").evaluateAll((vs) => vs.flatMap((v, i) => ((v as HTMLVideoElement).paused ? [] : [i])));
  await expect.poll(playingIndexes).toEqual([1]);
  await expect(loops.first().locator(".vl-loop__btn")).toHaveText("Play");

  await loops.first().locator(".vl-loop__btn").click();
  await page.waitForTimeout(800);
  expect(await playingIndexes()).toEqual([1]);
  await expect(loops.first().locator(".vl-loop__btn")).toHaveText("Play");
});

test("only one loop plays at once, and a visitor's Play wins", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 2400 });
  await page.goto("/en");
  await skipUnlessLoopsPlay(page);
  const loops = page.locator("[data-loop]");
  await expect.poll(() => loops.count()).toBeGreaterThanOrEqual(2);
  // Centre the span from the first loop's top to the second's bottom (the two job loops are a job apart,
  // so centring the first alone leaves the second mostly below the viewport).
  await page.evaluate(() => {
    const [a, b] = Array.from(document.querySelectorAll("[data-loop]")).map((el) => el.getBoundingClientRect());
    const mid = window.scrollY + (a.top + b.bottom) / 2;
    window.scrollTo({ top: mid - window.innerHeight / 2, behavior: "instant" });
  });
  const playingIndexes = () =>
    page.locator("[data-loop] video").evaluateAll((vs) => vs.flatMap((v, i) => ((v as HTMLVideoElement).paused ? [] : [i])));
  await expect.poll(async () => (await playingIndexes()).length).toBe(1);

  // Both candidates are at least half in view, so the click (not visibility) decides which one plays.
  const inViewRatio = (i: number) =>
    loops.nth(i).evaluate((el) => {
      const r = el.getBoundingClientRect();
      const visible = Math.max(0, Math.min(r.bottom, window.innerHeight) - Math.max(r.top, 0));
      return r.height > 0 ? visible / r.height : 0;
    });
  expect(await inViewRatio(0)).toBeGreaterThanOrEqual(0.5);
  expect(await inViewRatio(1)).toBeGreaterThanOrEqual(0.5);

  const other = (await playingIndexes())[0] === 0 ? 1 : 0;
  await loops.nth(other).locator(".vl-loop__btn").click();
  await expect.poll(playingIndexes).toEqual([other]);
  await page.waitForTimeout(800);
  expect(await playingIndexes()).toEqual([other]);
});

test("with reduced motion no loop plays", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.addInitScript(() => {
    const w = window as unknown as { __playCalls: number };
    w.__playCalls = 0;
    const play = HTMLMediaElement.prototype.play;
    HTMLMediaElement.prototype.play = function (this: HTMLMediaElement) {
      w.__playCalls++;
      return play.call(this);
    };
  });
  const playCalls = () => page.evaluate(() => (window as unknown as { __playCalls: number }).__playCalls);
  await page.goto("/en");
  const count = await page.locator("[data-loop]").count();
  expect(count).toBeGreaterThan(0);
  for (let i = 0; i < count; i++) {
    await scrollToLoop(page, i);
    await page.waitForTimeout(500);
  }
  const playing = await page
    .locator("[data-loop] video")
    .evaluateAll((vs) => vs.filter((v) => !(v as HTMLVideoElement).paused).length);
  expect(playing).toBe(0);
  expect(await playCalls()).toBe(0);

  // Control: the player is hydrated and wired, so the zero above is reduced motion, not a dead island.
  const last = page.locator("[data-loop]").nth(count - 1);
  await last.locator(".vl-loop__btn").click();
  await expect.poll(playCalls).toBeGreaterThanOrEqual(1);
});

test("the pause button is reachable by keyboard", async ({ page }) => {
  await page.goto("/en");
  let reached = false;
  for (let i = 0; i < 120 && !reached; i++) {
    await page.keyboard.press("Tab");
    reached = await page.evaluate(() => document.activeElement?.classList.contains("vl-loop__btn") ?? false);
  }
  expect(reached).toBe(true);
});

test("the home page shows three job loops, four catalogue loops and the diagrams", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  for (const path of ["/en", "/zh-hant", "/zh-hans"]) {
    await page.goto(path);
    const jobs = page.locator("section.jobs [data-loop]");
    const catalog = page.locator("section.catalog [data-loop]");
    const diagrams = page.locator("ol.vl-diagram");
    await expect(jobs, path).toHaveCount(3);
    await expect(catalog, path).toHaveCount(4);
    await expect(diagrams, path).toHaveCount(4);
    await expect(page.locator("ol.loop-steps.vl-diagram"), path).toHaveCount(3);
    await expect(page.locator("ol.hitl-flow.vl-diagram"), path).toHaveCount(1);
    for (const group of [jobs, catalog, diagrams]) {
      const n = await group.count();
      for (let i = 0; i < n; i++) {
        await group.nth(i).scrollIntoViewIfNeeded();
        await expect(group.nth(i), `${path} #${i}`).toBeVisible();
      }
    }
  }
});

test("home sections never fade: every reveal section is fully opaque at rest, entering and in view", async ({ page }) => {
  // Two viewports, each scrolled through the whole home page: the emulated iPhone took 49 s of the 60 s default on main.
  test.setTimeout(120_000);
  // Motion on (no reduced motion): the scroll-linked reveal runs, and it must move text, never dim it.
  // At 390x844 the jobs section sits at the fold at rest; at 1280x720 the hero fills the first viewport.
  for (const { minAtRest, ...vp } of [
    { width: 1280, height: 720, minAtRest: 0 },
    { width: 390, height: 844, minAtRest: 1 },
  ]) {
    await page.setViewportSize(vp);
    await page.goto("/en");
    const sections = page.locator("section.vl-reveal");
    const n = await sections.count();
    expect(n, `${vp.width}`).toBeGreaterThan(0);
    const settle = () => page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => r(null)))));
    const opacity = (i: number) => sections.nth(i).evaluate((el) => getComputedStyle(el).opacity);

    // At rest: every reveal section that reaches into the first viewport is fully opaque.
    await settle();
    const atRest = await sections.evaluateAll((els) =>
      els.flatMap((el, i) => (el.getBoundingClientRect().top < window.innerHeight ? [i] : [])),
    );
    expect(atRest.length, `${vp.width} sections at rest`).toBeGreaterThanOrEqual(minAtRest);
    for (const i of atRest) expect(await opacity(i), `${vp.width} at rest #${i}`).toBe("1");

    let moving = 0;
    const scrollTimeline = await page.evaluate(() => CSS.supports("animation-timeline: view()"));
    for (let i = 0; i < n; i++) {
      // Entering: the section's top 40 px into the viewport, mid-way through the reveal's range.
      await sections.nth(i).evaluate((el) => {
        const top = el.getBoundingClientRect().top + window.scrollY;
        window.scrollTo({ top: top - window.innerHeight + 40, behavior: "instant" });
      });
      await settle();
      expect(await opacity(i), `${vp.width} entering #${i}`).toBe("1");
      if (await sections.nth(i).evaluate((el) => getComputedStyle(el).transform !== "none")) moving++;

      // In view: scrolled fully in and settled.
      await sections.nth(i).evaluate((el) => el.scrollIntoView({ block: "start", behavior: "instant" }));
      await settle();
      await page.waitForTimeout(100);
      expect(await opacity(i), `${vp.width} in view #${i}`).toBe("1");
    }
    if (scrollTimeline) {
      // Control: the reveal is running in this browser, so the opacity checks above saw it mid-motion.
      expect(moving, `${vp.width} sections mid-rise`).toBeGreaterThan(0);
    } else {
      // No scroll-linked animation here (Firefox): the fallback is no animation at all (opacity is
      // checked as 1 above).
      const names = await sections.evaluateAll((els) => els.map((el) => getComputedStyle(el).animationName));
      for (const name of names) expect(name, `${vp.width} fallback`).toBe("none");
    }
  }
});

test("product heroes show the loop or an approved screen", async ({ page }) => {
  const hero = () => page.locator(".v52-product > section").first();
  for (const path of ["/en/products/geo", "/zh-hant/products/crm-ops", "/zh-hans/products/content-calendar"]) {
    await page.goto(path);
    await expect(hero().locator("[data-loop]"), path).toHaveCount(1);
    await expect(hero().locator("[data-loop] img.vl-loop__poster"), path).toHaveAttribute("fetchpriority", "high");
    await expect(hero().locator("img.infographic"), path).toHaveCount(0);
  }

  await page.goto("/en/products/ad-copilot");
  await expect(hero().locator(".vl-feature")).toHaveCount(1);
  await expect(hero().locator(".vl-feature img")).toHaveAttribute("src", "/media/product-screens/ads-analysis.png");
  await expect(hero().locator(".vl-feature img")).toHaveAttribute("fetchpriority", "high");
  await expect(hero().locator(".vl-feature")).toBeVisible();
  await expect(hero().locator("img.infographic")).toHaveCount(0);
  const stillSrcs = await page.locator("main img.still").evaluateAll((imgs) => imgs.map((img) => img.getAttribute("src")));
  expect(stillSrcs[0]).toBe("/media/product-screens/ads-overview.png");

  await page.setViewportSize({ width: 320, height: 844 });
  await page.evaluate(() => document.fonts.ready);
  await expect.poll(() => hero().locator(".vl-feature").evaluate((card) => {
    const container = card.closest(".container")!;
    const rightEdge = container.getBoundingClientRect().right - parseFloat(getComputedStyle(container).paddingRight);
    return card.getBoundingClientRect().right - rightEdge;
  })).toBeLessThanOrEqual(1);

  await page.goto("/en/products/ai-ops");
  await expect(hero().locator("img.infographic")).toHaveCount(1);
  await expect(hero().locator("[data-loop]")).toHaveCount(0);
  await expect(hero().locator(".vl-feature")).toHaveCount(0);
});

test("solution pages draw their steps and show approved screens only for listed products", async ({ page }) => {
  for (const path of ["/en/solutions/content-production", "/zh-hant/solutions/customer-engagement", "/zh-hans/solutions/property"]) {
    await page.goto(path);
    const main = page.locator("main");
    // Every steps list is a diagram. (The published solution copy has at most one process line, which
    // titles the product list, so no page renders a steps list today: see the Task 8 report.)
    await expect(main.locator("ol.solution-landing-steps:not(.vl-diagram)"), path).toHaveCount(0);

    // Screens: each one sits in a product card and is that product's own approved screen. The card's one
    // link is its h3 (stretched over the card), so the screen is in the card but not in the link.
    const cards = await main.locator(".card--stretch").evaluateAll((articles) =>
      articles.map((card) => {
        const links = card.querySelectorAll("a");
        const caption = card.querySelector(".vl-feature figcaption")?.textContent?.trim() ?? "";
        return {
          href: links[0]?.getAttribute("href") ?? "",
          links: links.length,
          linkInH3: links[0]?.parentElement?.tagName === "H3",
          figureInLink: Boolean(card.querySelector("a .vl-feature, a figure, a img")),
          linkText: links[0]?.textContent?.trim() ?? "",
          caption,
          srcs: Array.from(card.querySelectorAll(".vl-feature img")).map((img) => img.getAttribute("src") ?? ""),
        };
      }),
    );
    expect(cards.length, path).toBeGreaterThan(0);
    for (const card of cards) {
      expect(card.links, `${path} ${card.href}: one link per card`).toBe(1);
      expect(card.linkInH3, `${path} ${card.href}`).toBe(true);
      expect(card.figureInLink, `${path} ${card.href}: the screen is outside the link`).toBe(false);
      if (card.caption) expect(card.linkText, `${path} ${card.href}: no caption in the link`).not.toContain(card.caption);
    }
    // The link's accessible name is the product name alone (not the screen's alt or caption).
    for (const link of await main.locator(".card--stretch h3 a").all()) {
      const name = (await link.textContent())?.trim() ?? "";
      await expect(link).toHaveAccessibleName(name);
    }
    const linkedKeys = cards.map((c) => c.href.match(/\/products\/([^/?#]+)/)?.[1]).filter(Boolean) as string[];
    const allFeatureSrcs = await main.locator(".vl-feature img").evaluateAll((imgs) => imgs.map((i) => i.getAttribute("src") ?? ""));
    expect(allFeatureSrcs.length, path).toBeGreaterThan(0);
    expect(allFeatureSrcs.length, `${path}: every screen is inside a product card`).toBe(cards.reduce((n, c) => n + c.srcs.length, 0));
    const SCREEN_FILE: Record<string, RegExp> = { geo: /\/geo-/, "content-studio": /\/studio-/, "crm-ops": /\/crm-/, "ad-copilot": /\/ads-/ };
    for (const card of cards) {
      if (!card.srcs.length) continue;
      const key = card.href.match(/\/products\/([^/?#]+)/)?.[1] ?? "";
      expect(linkedKeys, path).toContain(key);
      expect(card.srcs, `${path} ${card.href}`).toHaveLength(1);
      expect(card.srcs[0], `${path} ${card.href}`).toMatch(/^\/media\/product-screens\//);
      expect(card.srcs[0], `${path} ${card.href}`).toMatch(SCREEN_FILE[key] ?? /^$/);
    }

    // Each screen is shown whole (natural aspect ratio) and no taller than 320 px.
    for (const box of await main.locator(".vl-feature--card img").evaluateAll((imgs) =>
      (imgs as HTMLImageElement[]).map((i) => ({ w: i.clientWidth, h: i.clientHeight, nw: Number(i.getAttribute("width")), nh: Number(i.getAttribute("height")) })),
    )) {
      expect(box.h).toBeLessThanOrEqual(320);
      expect(Math.abs(box.w / box.h - box.nw / box.nh)).toBeLessThan(0.02);
    }

    // Sections after the hero rise in, except the closing call to action; nothing about a related case.
    const sections = await main.locator("section").evaluateAll((s) => s.filter((el) => !el.parentElement?.closest("section")).map((el) => el.className));
    expect(sections[0], path).toContain("page-hero");
    sections.forEach((c, i) => expect(c.split(" ").includes("vl-reveal"), `${path} section ${i}`).toBe(i > 0 && i < sections.length - 1));
    await expect(main.getByText(/related case|相關個案|相关个案/i), path).toHaveCount(0);
    await expect(main.locator('a[href*="/cases/"]'), path).toHaveCount(0);
  }
});

test("home solution cards show their approved product screen, byte for byte", async ({ page, request }) => {
  for (const locale of ["en", "zh-hant", "zh-hans"]) {
    await page.goto(`/${locale}`);
    const shots = page.locator("section.solutions [data-screen-card]");
    await expect(shots, locale).toHaveCount(3);
    const cards = await shots.evaluateAll((figs) =>
      figs.map((fig) => {
        const img = fig.querySelector("img") as HTMLImageElement;
        return {
          src: img.getAttribute("src") ?? "",
          loading: img.getAttribute("loading"),
          w: Number(img.getAttribute("width")),
          h: Number(img.getAttribute("height")),
          caption: fig.querySelector("figcaption")?.textContent?.trim() ?? "",
          inCard: Boolean(fig.closest("article.pcard")),
          inLink: Boolean(fig.closest("a")),
        };
      }),
    );
    expect(new Set(cards.map((c) => c.src)).size, locale).toBe(3);
    for (const c of cards) {
      expect(c.loading, `${locale} ${c.src}`).toBe("lazy");
      expect(c.w, c.src).toBeGreaterThan(0);
      expect(c.h, c.src).toBeGreaterThan(0);
      expect(c.caption.length, c.src).toBeGreaterThan(0);
      expect(c.inCard, c.src).toBe(true);
      expect(c.inLink, c.src).toBe(false);
      const res = await request.get(c.src);
      expect(res.ok(), c.src).toBe(true);
      const served = createHash("sha256").update(await res.body()).digest("hex");
      const onDisk = createHash("sha256").update(readFileSync(join(process.cwd(), "public", c.src))).digest("hex");
      expect(served, `${locale} ${c.src}`).toBe(onDisk);
    }
  }
});

test("screen cards reserve the still's box before it loads, whole, at most 320 px tall and card-wide", async ({ page }) => {
  for (const vp of [{ width: 390, height: 844 }, { width: 1440, height: 900 }]) {
    await page.setViewportSize(vp);
    for (const path of ["/en", "/en/solutions/content-production"]) {
      // Read at load, before scrolling: the lazy stills below the fold have not arrived yet.
      await page.goto(path, { waitUntil: "load" });
      const boxes = await page.locator(".vl-feature--card").evaluateAll((figs) =>
        figs.map((fig) => {
          const img = fig.querySelector("img") as HTMLImageElement;
          const card = fig.parentElement as HTMLElement; // the card: article.pcard (home) or article.card (solution pages)
          const cs = getComputedStyle(card);
          const r = img.getBoundingClientRect();
          return {
            src: img.getAttribute("src"),
            ar: Number(img.getAttribute("width")) / Number(img.getAttribute("height")),
            w: r.width,
            h: r.height,
            fig: fig.getBoundingClientRect().width,
            content: card.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight),
          };
        }),
      );
      expect(boxes.length, path).toBeGreaterThan(0);
      for (const b of boxes) {
        const at = `${path} ${vp.width} ${b.src}`;
        expect(b.fig, at).toBeGreaterThanOrEqual(b.content - 1);
        expect(b.h, at).toBeLessThanOrEqual(320.5);
        expect(Math.abs(b.w / b.h - b.ar) / b.ar, `${at} ${b.w}x${b.h}`).toBeLessThan(0.02);
      }
    }
  }
});

/**
 * Phase 11: the product and home sections below the first screen are `content-visibility: auto`
 * (v52-pages.css), so the browser skips their layout until they near the viewport. They must still be
 * reachable, steady, revealed and printed.
 */
test.describe("sections that skip rendering until near the viewport", () => {
  const settle = (page: Page) => page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => r(null)))));

  /** Scrolls from top to bottom in steps of 80 % of the viewport, waiting for each step to render. */
  async function scrollThrough(page: Page) {
    for (let i = 0; i < 80; i++) {
      const done = await page.evaluate(() => {
        window.scrollBy({ top: Math.round(window.innerHeight * 0.8), behavior: "instant" });
        return window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2;
      });
      await settle(page);
      await page.waitForTimeout(60);
      if (done) break;
    }
  }

  test("an in-page anchor into a skipped section lands on its heading", async ({ page }) => {
    // Another product page first, so the site fonts are cached: WebKit aims the smooth fragment scroll once, and a
    // Roboto swap during it overshoots by about 200 px on iPhone 14 even with content-visibility switched off (3 of 8
    // runs, Phase 11). That race is not what this test is about.
    await page.goto("/en/products/crm-ops", { waitUntil: "load" });
    await page.evaluate(() => document.fonts.ready);
    await page.goto("/en/products/geo#p-context", { waitUntil: "load" });
    // Below the fixed header and inside the viewport: the smooth scroll is aimed once, so it lands right only if
    // the sections it passes keep their height as they are drawn (v52-pages.css renders them all for a target).
    const place = () => page.locator("#p-context h2").evaluate((el) => {
      const r = el.getBoundingClientRect();
      return { top: Math.round(r.top), bottom: Math.round(r.bottom), header: Math.round(document.querySelector(".site-header")?.getBoundingClientRect().bottom ?? 0), height: window.innerHeight };
    });
    const landed = async () => {
      const p = await place();
      expect(p.top, JSON.stringify(p)).toBeGreaterThanOrEqual(p.header - 1);
      expect(p.bottom, JSON.stringify(p)).toBeLessThanOrEqual(p.height);
    };
    await expect(landed).toPass({ timeout: 10_000 });
    // Still there once the page has settled.
    await page.waitForTimeout(500);
    await landed();

    // A link to the same anchor from the top of the page (a same-document jump) lands there too.
    await page.goto("/en/products/geo", { waitUntil: "load" });
    await page.evaluate(() => document.fonts.ready);
    await page.evaluate(() => { location.hash = "p-context"; });
    await expect(landed).toPass({ timeout: 10_000 });
  });

  for (const path of ["/en/products/geo", "/zh-hant/products/geo", "/en", "/zh-hant"]) {
    test(`${path}: scrolling to the end shifts nothing, and every reveal ends whole`, async ({ page }) => {
      await page.addInitScript(() => {
        const w = window as unknown as { __shift: number };
        w.__shift = 0;
        if (PerformanceObserver.supportedEntryTypes?.includes("layout-shift")) {
          new PerformanceObserver((list) => {
            for (const e of list.getEntries() as unknown as { value: number; hadRecentInput: boolean }[]) if (!e.hadRecentInput) w.__shift += e.value;
          }).observe({ type: "layout-shift", buffered: true });
        }
      });
      await page.goto(path, { waitUntil: "load" });
      await page.evaluate(() => document.fonts.ready);
      // The rule is live in engines that support it (a control, so the checks below are not vacuous).
      if (await page.evaluate(() => CSS.supports("content-visibility: auto"))) {
        const skipped = await page.locator("main section").evaluateAll((els) => els.filter((el) => getComputedStyle(el).contentVisibility === "auto").length);
        expect(skipped).toBeGreaterThan(0);
      }
      await scrollThrough(page);
      await page.waitForTimeout(300);
      expect(await page.evaluate(() => (window as unknown as { __shift: number }).__shift)).toBeLessThanOrEqual(0.1);

      // Every reveal section has played and stays whole: fully opaque, at rest.
      const reveals = await page.locator(".vl-reveal").evaluateAll((els) => els.map((el) => {
        const cs = getComputedStyle(el);
        return { id: el.id || el.className, opacity: cs.opacity, transform: cs.transform };
      }));
      expect(reveals.length).toBeGreaterThan(0);
      for (const r of reveals) {
        expect(r.opacity, r.id).toBe("1");
        expect(["none", "matrix(1, 0, 0, 1, 0, 0)"], r.id).toContain(r.transform);
      }
      // Every screen card has entered: ScreenReveal's IntersectionObserver saw it. The home pages have them (the solution
      // cards); the GEO pages render none (their screens are still figures), so there the check is empty.
      const cards = page.locator("[data-screen-card]");
      if (path === "/en") expect(await cards.count()).toBeGreaterThan(0);
      await expect.poll(() => cards.evaluateAll((els) => els.filter((el) => !el.hasAttribute("data-in")).length)).toBe(0);
    });
  }

  for (const path of ["/en/products/geo", "/zh-hant/products/geo"]) {
    test(`${path}: a soft Back from a link in the page returns to the same section`, async ({ page }) => {
      // An in-page link is an App Router navigation, so Back is a popstate in the same document: the navigation type stays
      // the first load's, and the boot script's popstate listener (app/[locale]/layout.tsx) sets data-cv-off.
      await page.setViewportSize({ width: 390, height: 844 });
      const section = page.locator("#p-value");
      const top = () => section.locator("h2").evaluate((el) => Math.round(el.getBoundingClientRect().top));
      await page.goto(path, { waitUntil: "load" });
      await page.evaluate(() => document.fonts.ready);
      await scrollThrough(page);
      await section.evaluate((el) => { el.scrollIntoView({ behavior: "instant" }); window.scrollBy({ top: -120, behavior: "instant" }); });
      await settle(page);
      await page.waitForTimeout(300);
      const before = await top();
      await page.evaluate(() => { (window as unknown as { __sameDoc: boolean }).__sameDoc = true; });
      // A script click, so Playwright does not scroll the link into view first.
      await page.locator('main a[href$="/solutions/property"]').first().evaluate((a) => (a as HTMLAnchorElement).click());
      await page.waitForURL(/\/solutions\/property$/);
      await page.waitForTimeout(500);
      await page.goBack();
      await page.waitForURL(/\/products\/geo$/);
      expect(await page.evaluate(() => (window as unknown as { __sameDoc?: boolean }).__sameDoc), "a soft navigation").toBe(true);
      await expect(async () => expect(Math.abs((await top()) - before), "after Back").toBeLessThanOrEqual(24)).toPass({ timeout: 10_000 });
      await page.waitForTimeout(500);
      expect(Math.abs((await top()) - before), "after Back, settled").toBeLessThanOrEqual(24);
    });
  }

  test("Back and reload return to the same spot", async ({ page }) => {
    // Without the bfcache (Playwright's case, and many real ones) the browser restores the old scroll offset into a
    // freshly laid-out page; the layout's boot script marks those loads (data-cv-off) so every section has its real height.
    const top = () => page.locator("#p-context h2").evaluate((el) => Math.round(el.getBoundingClientRect().top));
    await page.goto("/en/products/geo", { waitUntil: "load" });
    await page.evaluate(() => document.fonts.ready);
    await scrollThrough(page);
    await page.locator("#p-context").evaluate((el) => { el.scrollIntoView({ behavior: "instant" }); window.scrollBy({ top: -120, behavior: "instant" }); });
    await settle(page);
    await page.waitForTimeout(300);
    const before = await top();
    expect(await page.evaluate(() => document.documentElement.hasAttribute("data-cv-off"))).toBe(false);

    await page.goto("/en/products/ai-website", { waitUntil: "load" });
    await page.goBack({ waitUntil: "load" });
    await expect(async () => expect(Math.abs((await top()) - before), "after Back").toBeLessThanOrEqual(24)).toPass({ timeout: 10_000 });
    await page.waitForTimeout(500);
    expect(Math.abs((await top()) - before), "after Back, settled").toBeLessThanOrEqual(24);

    await page.reload({ waitUntil: "load" });
    await expect(async () => expect(Math.abs((await top()) - before), "after reload").toBeLessThanOrEqual(24)).toPass({ timeout: 10_000 });
    await page.waitForTimeout(500);
    expect(Math.abs((await top()) - before), "after reload, settled").toBeLessThanOrEqual(24);
  });

  test("nothing in the first viewport skips rendering", async ({ page, browserName }) => {
    test.skip(browserName !== "chromium", "a selector check; one engine is enough");
    for (const vp of [{ width: 390, height: 844 }, { width: 1440, height: 900 }]) {
      await page.setViewportSize(vp);
      for (const path of ["/en", "/zh-hant", "/en/products/geo", "/zh-hant/products/geo"]) {
        await page.goto(path, { waitUntil: "load" });
        await page.evaluate(() => document.fonts.ready);
        const visibleAuto = await page.evaluate(() => [...document.querySelectorAll("body *")]
          .filter((el) => getComputedStyle(el).contentVisibility === "auto" && el.getBoundingClientRect().top < window.innerHeight)
          .map((el) => `${el.tagName.toLowerCase()}${el.id ? "#" + el.id : ""}.${String(el.className).split(" ")[0]}`));
        expect(visibleAuto, `${path} at ${vp.width}`).toEqual([]);
        // Control: the rule is live on this page, below the fold.
        expect(await page.evaluate(() => [...document.querySelectorAll("main section")].some((el) => getComputedStyle(el).contentVisibility === "auto")), path).toBe(true);
      }
    }
  });

  test("printing renders every section", async ({ page }) => {
    for (const path of ["/en", "/en/products/geo"]) {
      await page.goto(path, { waitUntil: "load" });
      if (!(await page.evaluate(() => CSS.supports("content-visibility: auto")))) continue;
      const sections = page.locator("main section, footer.site-footer");
      expect(await sections.evaluateAll((els) => els.filter((el) => getComputedStyle(el).contentVisibility === "auto").length), path).toBeGreaterThan(0);
      await page.emulateMedia({ media: "print" });
      const values = await sections.evaluateAll((els) => [...new Set(els.map((el) => getComputedStyle(el).contentVisibility))]);
      expect(values, path).toEqual(["visible"]);
      await page.emulateMedia({ media: "screen" });
    }
  });
});
