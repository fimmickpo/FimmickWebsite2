#!/usr/bin/env node
/** Renders public/og.png (1200×630) for the new positioning. `node scripts/build-og.mjs` */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "@playwright/test";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const logo = `data:image/png;base64,${fs.readFileSync(path.join(root, "public", "brand", "fimmick-logo.png")).toString("base64")}`;
const html = `<!doctype html><html><head><meta charset="utf-8"><style>
*{box-sizing:border-box;margin:0}body{width:1200px;height:630px;font-family:Roboto,"Segoe UI",sans-serif;background:#fff;color:#000000;position:relative;overflow:hidden}
.bg{position:absolute;inset:0;background:radial-gradient(700px 400px at 100% 0%,rgba(235,0,139,.12),transparent 65%),radial-gradient(600px 380px at 0% 100%,rgba(139,197,64,.18),transparent 65%)}
.wrap{position:absolute;left:72px;top:64px;right:72px}img{height:44px}
h1{font-size:64px;letter-spacing:-.035em;line-height:1.05;margin-top:64px;max-width:760px}
p{font-size:26px;color:#6b6b6a;margin-top:22px;font-weight:600}
.flow{position:absolute;left:72px;bottom:64px;display:flex;gap:12px}
.flow span{padding:12px 18px;border-radius:12px;background:#f5f5f4;font-weight:800;font-size:20px}
.flow span:nth-child(2){background:#fde6f3;color:#a8006a}.flow span:nth-child(3){background:#eaf5dc;color:#343434}.flow span:nth-child(4){background:#2a2a29;color:#fff}
</style></head><body><div class="bg"></div><div class="wrap"><img src="${logo}"><h1>Put AI into real business work.</h1><p>Agentic AI Platform &amp; Business Solutions</p></div>
<div class="flow"><span>Source</span><span>Prepared work</span><span>Human decision</span><span>Usable result</span></div></body></html>`;

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
await page.setContent(html, { waitUntil: "networkidle" });
await page.evaluate(() => document.fonts.ready);
await page.screenshot({ path: path.join(root, "public", "og.png") });
await browser.close();
console.log("og.png", fs.statSync(path.join(root, "public", "og.png")).size);
