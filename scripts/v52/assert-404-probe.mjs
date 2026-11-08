import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";

const probes = [
  ["/zh-hant/platform/nope", "zh-Hant-HK", "找不到此頁面", [["EN", "/en/platform/nope"], ["繁", "/zh-hant/platform/nope"], ["简", "/zh-hans/platform/nope"]]],
  ["/zh-hant/knowledge-hub/nope", "zh-Hant-HK", "找不到此頁面", [["EN", "/en/knowledge-hub/nope"], ["繁", "/zh-hant/knowledge-hub/nope"], ["简", "/zh-hans/knowledge-hub/nope"]]],
  ["/zh-hans/nope", "zh-Hans", "找不到此页面", [["EN", "/en/nope"], ["繁", "/zh-hant/nope"], ["简", "/zh-hans/nope"]]],
  ["/en/nope", "en", "We couldn’t find that page", [["EN", "/en/nope"], ["繁", "/zh-hant/nope"], ["简", "/zh-hans/nope"]]],
  ["/en/services/not-a-service", "en", "We couldn’t find that page", [["EN", "/en/services/not-a-service"], ["繁", "/zh-hant/services/not-a-service"], ["简", "/zh-hans/services/not-a-service"]]],
  ["/totally-unknown", "en", "We couldn’t find that page", [["EN", "/en"], ["繁", "/zh-hant"], ["简", "/zh-hans"]]],
  ["/x", "en", "We couldn’t find that page", [["EN", "/en"], ["繁", "/zh-hant"], ["简", "/zh-hans"]]],
];

const ordinaryPaths = ["/en", "/zh-hant", "/zh-hans", "/en/scan"];
const sans = 'Roboto, Roboto, ui-sans-serif, system-ui, sans-serif';

export function samplePassingReport() {
  const fonts = [];
  const clicks = [];
  for (const [path, lang, heading, links] of probes) {
    fonts.push({
      path,
      status: 404,
      expectLang: lang,
      expectHeading: heading,
      body: sans,
      h1: sans,
      nav: sans,
      variable: "Roboto",
      h1Text: heading,
      lang,
      navCount: 3,
    });
    for (const [text, href] of links) {
      const home = href === "/en" || href === "/zh-hant" || href === "/zh-hans";
      clicks.push({
        from: path,
        text,
        href,
        landed: href,
        status: home ? 200 : 404,
        lang: href.startsWith("/zh-hant") ? "zh-Hant-HK" : href.startsWith("/zh-hans") ? "zh-Hans" : "en",
      });
    }
  }
  return {
    ordinary: ordinaryPaths.map((path) => ({ path, status: 200 })),
    fonts,
    clicks,
  };
}

function familyFailures(path, name, family) {
  if (typeof family !== "string" || !family.toLowerCase().includes("sans-serif")) return [`${path} ${name} font missing sans-serif`];
  if (family.includes("Times New Roman")) return [`${path} ${name} font Times New Roman`];
  return [];
}

export function probeFailures(report) {
  const failures = [];
  if (!report || typeof report !== "object") return ["report missing"];
  const fonts = Array.isArray(report.fonts) ? report.fonts : [];
  const clicks = Array.isArray(report.clicks) ? report.clicks : [];
  const ordinary = Array.isArray(report.ordinary) ? report.ordinary : [];
  if (fonts.length !== 7) failures.push(`probe count ${fonts.length} expected 7`);
  if (clicks.length !== 21) failures.push(`click count ${clicks.length} expected 21`);
  if (ordinary.length !== 4) failures.push(`ordinary count ${ordinary.length} expected 4`);
  for (const path of ordinaryPaths) {
    const row = ordinary.find((item) => item.path === path);
    if (!row) failures.push(`ordinary missing ${path}`);
    else if (row.status !== 200) failures.push(`ordinary ${path} status ${row.status} expected 200`);
  }
  for (const row of fonts) {
    if (row.status !== 404) failures.push(`${row.path} status ${row.status} expected 404`);
    if (row.lang !== row.expectLang) failures.push(`${row.path} lang ${row.lang} expected ${row.expectLang}`);
    if (row.h1Text !== row.expectHeading) failures.push(`${row.path} h1 mismatch`);
    if (row.navCount !== 3) failures.push(`${row.path} nav ${row.navCount} expected 3`);
    if (row.variable !== "Roboto") failures.push(`${row.path} font variable ${row.variable} expected Roboto`);
    failures.push(...familyFailures(row.path, "body", row.body));
    failures.push(...familyFailures(row.path, "h1", row.h1));
    failures.push(...familyFailures(row.path, "nav", row.nav));
  }
  for (const row of clicks) {
    if (row.landed !== row.href) failures.push(`click ${row.from} ${row.text} landed ${row.landed} expected ${row.href}`);
    const home = row.href === "/en" || row.href === "/zh-hant" || row.href === "/zh-hans";
    const expectStatus = home ? 200 : 404;
    const expectLang = String(row.href).startsWith("/zh-hant") ? "zh-Hant-HK" : String(row.href).startsWith("/zh-hans") ? "zh-Hans" : "en";
    if (row.status !== expectStatus) failures.push(`click ${row.from} ${row.text} status ${row.status} expected ${expectStatus}`);
    if (row.lang !== expectLang) failures.push(`click ${row.from} ${row.text} lang ${row.lang} expected ${expectLang}`);
  }
  return failures;
}

const isDirectRun = process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href;
if (isDirectRun) {
  if (process.argv[2] === "--print-sample") {
    process.stdout.write(JSON.stringify(samplePassingReport()));
  } else {
    const failures = probeFailures(JSON.parse(readFileSync(process.argv[2], "utf8")));
    for (const failure of failures) console.error(`FAIL ${failure}`);
    if (failures.length) process.exit(1);
    console.log("PASS probe guard");
  }
}
