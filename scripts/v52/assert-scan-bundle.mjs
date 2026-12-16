#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";

const appDir = path.join(process.cwd(), ".next", "server", "app");
const chunkDir = path.join(process.cwd(), ".next", "static", "chunks");

function scriptSources(file) {
  const html = fs.readFileSync(file, "utf8");
  return [...html.matchAll(/<script[^>]+src="([^"]+)"/g)].map((match) => match[1]);
}

function chunkText(src) {
  const match = /^\/_next\/static\/chunks\/(.+\.js)$/.exec(src);
  if (!match) return "";
  return fs.readFileSync(path.join(chunkDir, match[1]), "utf8");
}

let failures = 0;
for (const locale of ["en", "zh-hant", "zh-hans"]) {
  const homeFile = path.join(appDir, `${locale}.html`);
  const scanFile = path.join(appDir, locale, "scan.html");
  if (!fs.existsSync(homeFile) || !fs.existsSync(scanFile)) {
    console.error(`assert-scan-bundle: missing built HTML for ${locale}`);
    failures += 1;
    continue;
  }
  const home = scriptSources(homeFile);
  const homeSet = new Set(home);
  const scanOnly = scriptSources(scanFile).filter((src) => !homeSet.has(src));
  const scanCode = scanOnly.map(chunkText).join("\n");
  const homeCode = home.map(chunkText).join("\n");
  if (
    !scanOnly.length ||
    !scanCode.includes("geo-scan-form") ||
    !scanCode.includes("Scanning public signals")
  ) {
    console.error(`assert-scan-bundle: ${locale} /scan has no route-local scanner chunk`);
    failures += 1;
  }
  if (
    homeCode.includes("geo-scan-form") ||
    homeCode.includes("Scanning public signals")
  ) {
    console.error(`assert-scan-bundle: ${locale} home loads scanner code`);
    failures += 1;
  }
}

if (failures) process.exit(1);
console.log("assert-scan-bundle: scanner code is route-local in all locales");
