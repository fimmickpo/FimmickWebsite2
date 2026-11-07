import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const root = join(import.meta.dirname, "../..");
const catalog = JSON.parse(readFileSync(join(root, "content/v52/catalog.json"), "utf8"));
const chrome = {
  en: catalog.chrome.en,
  "zh-hant": catalog.chrome["zh-hant"],
  "zh-hans": catalog.chrome["zh-hans"],
};
for (const [locale, html] of Object.entries(chrome)) {
  if (typeof html !== "string" || !html.includes("<footer")) throw new Error(`chrome ${locale} has no footer`);
}
const target = join(root, "lib/v52/not-found-chrome.json");
const output = `${JSON.stringify(chrome)}\n`;
writeFileSync(target, output);
console.log(`wrote ${target} (${output.length} bytes)`);
