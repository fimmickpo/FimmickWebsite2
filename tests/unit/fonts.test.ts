import { createHash } from "node:crypto";
import { readFileSync, readdirSync } from "node:fs";
import { describe, expect, it } from "vitest";

/** Every web font file the site serves, under public/ and app/fonts/. */
function fontFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = `${dir}/${entry.name}`; // "/" on every OS, so the expected paths below match on Windows too
    if (entry.isDirectory()) return fontFiles(path);
    return /\.woff2?$/.test(entry.name) ? [path] : [];
  });
}

const magic = (path: string) => readFileSync(path).subarray(0, 4).toString("latin1");
const HERO_ROBOTO = "public/assets/hero/Roboto-VariableFont_wdth,wght.woff2";

describe("web font files", () => {
  const files = [...fontFiles("public"), ...fontFiles("app/fonts")];

  it("finds the fonts it checks", () => {
    expect(files).toContain(HERO_ROBOTO);
    expect(files.length).toBeGreaterThan(10);
  });

  it("are the format their extension and preload type say", () => {
    // The hero Roboto face was TrueType under a .woff2 name and preloaded as font/woff2.
    const wrong = files.filter((path) => magic(path) !== (path.endsWith(".woff2") ? "wOF2" : "wOFF"));
    expect(wrong).toEqual([]);
  });

  it("the hero Roboto face is the subset script's recorded output", () => {
    const proof = JSON.parse(readFileSync("scripts/hero-roboto-subset-proof.json", "utf8"));
    const bytes = readFileSync(HERO_ROBOTO);
    expect(proof.output).toBe(HERO_ROBOTO);
    expect(proof.outputFormat).toBe("WOFF2");
    expect(createHash("sha256").update(bytes).digest("hex")).toBe(proof.outputSha256);
    expect(bytes.length).toBe(proof.outputBytes);
    expect(proof.outlineMismatches).toBe(0);
    expect(proof.shapeMismatches).toBe(0);
  });
});

describe("Noto Sans TC site subsets (scripts/build-noto-subset.mjs)", () => {
  it("cover every CJK character the site publishes", async () => {
    const { execFileSync } = await import("node:child_process");
    expect(() => execFileSync("node", ["scripts/build-noto-subset.mjs", "--check"], { stdio: "pipe" })).not.toThrow();
  });
});
