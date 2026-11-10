import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

const root = ".next/server";
const files = [];
function walk(dir) {
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) walk(path);
    else if (/\.(js|mjs|cjs)$/.test(name)) files.push(path);
  }
}
walk(root);

const marker = "--fs-micro: 0.8125rem";
const carriers = files.filter((file) => {
  const text = readFileSync(file, "utf8");
  return text.includes("nf-lang") && text.includes(marker);
});
if (carriers.length === 0) {
  console.error("FAIL no server bundle contains both the 404 nav rule and the inlined token CSS");
  process.exit(1);
}
let fsDependency = false;
for (const file of carriers) {
  const text = readFileSync(file, "utf8");
  const readsStyles = /readFileSync[\s\S]{0,180}app\/styles|app\/styles[\s\S]{0,180}readFileSync/.test(text);
  console.log(`${readsStyles ? "FAIL" : "PASS"} ${file} bytes=${text.length}`);
  if (readsStyles) fsDependency = true;
}
if (fsDependency) process.exit(1);
console.log(`PASS ${carriers.length} bundle file(s) inline the 404 styles with no app/styles readFileSync`);
