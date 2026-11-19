#!/usr/bin/env node
/** Capture the current v52 hero and the product workflow, including their static states. */
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { chromium } from '@playwright/test';
import sharp from 'sharp';

const out = path.resolve(process.env.MOTION_OUT || 'docs/redesign/awwwards/motion');
const base = process.env.BASE_URL || 'http://localhost:3100';
const viewport = { width: 1440, height: 900 };
await fs.mkdir(out, { recursive: true });
const browser = await chromium.launch();
const checks = {};

async function record(name, capture) {
  const context = await browser.newContext({ viewport, reducedMotion: 'no-preference', recordVideo: { dir: out, size: viewport } });
  const page = await context.newPage();
  const video = page.video();
  try { await capture(page); } finally { await context.close(); }
  await video.saveAs(path.join(out, `${name}.webm`));
  await video.delete();
}

try {
  await record('hero-entrance', async (page) => {
    await page.goto(`${base}/en`, { waitUntil: 'domcontentloaded' });
    const hero = page.locator('.c2-hero');
    assert(await hero.locator('h1').isVisible());
    assert(await hero.locator('.c2-call').isVisible());
    const pause = hero.locator('.c2-pause');
    await pause.waitFor();
    await page.waitForFunction(() => document.querySelector('.c2-video')?.currentTime > 1.2);
    await pause.focus();
    await pause.press('Enter');
    checks.pauseHolds = await hero.locator('video').evaluate(video => video.paused);
    assert(checks.pauseHolds);
    await pause.press('Enter');
    await page.waitForFunction(() => !document.querySelector('.c2-video')?.paused);
    await hero.locator('.c2-skip').click();
    checks.afterSkip = await hero.getAttribute('data-motion');
    assert.equal(checks.afterSkip, 'end-frame');
    await page.reload({ waitUntil: 'networkidle' });
    assert(await hero.locator('.c2-controls').isHidden());
  });

  await record('product-workflow', async (page) => {
    await page.goto(`${base}/en/products/aip`);
    const steps = page.locator('.workflow-steps > li');
    assert.equal(await steps.count(), 3);
    for (const step of await steps.all()) {
      await step.evaluate(el => el.scrollIntoView({ block: 'center', behavior: 'smooth' }));
      await page.waitForTimeout(800);
    }
    checks.stageLabels = await steps.locator('strong').allTextContents();
  });

  const page = await browser.newPage({ viewport, reducedMotion: 'reduce' });
  await page.goto(`${base}/zh-hans`, { waitUntil: 'networkidle' });
  assert(await page.locator('.c2-controls').isHidden());
  assert.equal(await page.locator('.c2-video').getAttribute('src'), null);
  await page.goto(`${base}/zh-hans/products/aip`);
  const list = page.locator('.workflow-steps');
  assert.equal(await list.locator('li:visible').count(), 3);
  checks.reducedMotionLine = await list.evaluate(el => getComputedStyle(el, '::after').animationName);
  assert.equal(checks.reducedMotionLine, 'none');
  await sharp(await list.screenshot()).webp({ quality: 84 }).toFile(path.join(out, 'static-workflow.webp'));
  await fs.writeFile(path.join(out, 'motion-checks.json'), JSON.stringify({ base, viewport, checks }, null, 2) + '\n');
} finally {
  await browser.close();
}
