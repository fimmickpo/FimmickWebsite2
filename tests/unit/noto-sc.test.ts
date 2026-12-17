import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { toHans } from "@/lib/hans";
import { notoScCore, notoScFaces } from "@/lib/noto-sc";

const CJK = /[⺀-⿟　-〿㄀-ㄯ㐀-䶿一-鿿豈-﫿︰-﹏＀-￯]/gu;

function rangesOf(css: string, group?: string): Set<string> {
  const set = new Set<string>();
  for (const [, file, ranges] of css.matchAll(/src:\s*url\("\/fonts\/noto-sc\/noto-sans-sc-([a-z]+)-[0-9a-f]+\.woff2"\)[^;]*;\s*unicode-range:\s*([^;]+);/g)) {
    if (group && file !== group) continue;
    for (const part of ranges.split(",")) {
      const [a, b] = part.trim().replace(/^U\+/i, "").split("-");
      for (let cp = parseInt(a, 16); cp <= parseInt(b ?? a, 16); cp += 1) set.add(String.fromCodePoint(cp));
    }
  }
  return set;
}

const css = readFileSync("public/fonts/noto-sans-sc.css", "utf8");

describe("Noto Sans SC site subsets (scripts/build-noto-sc-subset.mjs)", () => {
  it("cover every zh-Hans CJK character the site publishes", () => {
    expect(() => execFileSync("node", ["scripts/build-noto-sc-subset.mjs", "--check"], { stdio: "pipe" })).not.toThrow();
  });

  it("puts the home and chrome characters in the core files and reads those files from lib/noto-sc", () => {
    expect(notoScCore.length).toBeGreaterThan(0);
    for (const href of notoScCore) expect(notoScFaces).toContain(href);
    const core = rangesOf(css, "core");
    const homeChrome = toHans(
      ["content/v52/pages/home.json", "content/v52/pages/chrome.json", "lib/v52/locale-switch.ts"]
        .map((file) => readFileSync(file, "utf8"))
        .join("\n"),
    );
    const homeChars = [...new Set(homeChrome.match(CJK) ?? [])];
    expect(homeChars.length).toBeGreaterThan(100);
    expect(homeChars.filter((ch) => !core.has(ch))).toEqual([]);
  });

  it("ships every referenced woff2 file with the right magic bytes", () => {
    const files = readdirSync("public/fonts/noto-sc").filter((name) => name.endsWith(".woff2"));
    expect(files.length).toBeGreaterThan(0);
    const referenced = [...css.matchAll(/url\("\/fonts\/noto-sc\/([^"]+\.woff2)"\)/g)].map((m) => m[1]);
    for (const file of referenced) {
      const path = join("public/fonts/noto-sc", file);
      expect(existsSync(path), file).toBe(true);
      expect(readFileSync(path).subarray(0, 4).toString("latin1"), file).toBe("wOF2");
    }
    expect(new Set(referenced)).toEqual(new Set(files));
  });
});
