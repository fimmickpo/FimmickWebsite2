import { readdirSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";
import { describe, expect, it } from "vitest";

const ROOT = join(process.cwd(), "lib", "v52", "geo-scan");
const PUBLIC_URL_MODULE = join(ROOT, "public-url.ts");

function sourceFiles(directory: string): string[] {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) return sourceFiles(path);
    return entry.isFile() && entry.name.endsWith(".ts") ? [path] : [];
  });
}

const BARE_FETCH = /(?<![.\w$])fetch\s*\(/;
const FORBIDDEN_REMOTE_OR_PROVIDER_CODE = [
  "callOpenRouter",
  "OPENROUTER_API_KEY",
  "process.env",
  "node:http",
  "node:https",
  "node:net",
  "node:tls",
  "node:dns",
  "node:child_process",
  "parse5",
  "tldts",
  "/.well-known/",
];

describe("Phase 2A offline boundary", () => {
  const files = sourceFiles(ROOT);
  const offlineFiles = files.filter((file) => file !== PUBLIC_URL_MODULE);

  it("contains the supplied-content and scoring modules", () => {
    const names = files.map((file) => relative(ROOT, file).replaceAll("\\", "/"));
    expect(names).toEqual(
      expect.arrayContaining([
        "types.ts",
        "scoring.ts",
        "scan-input.ts",
        "context.ts",
        "robots-policy.ts",
        "sitemap-urls.ts",
        "checks/visibleText.ts",
        "checks/structuredData.ts",
        "checks/chunkability.ts",
      ]),
    );
    expect(names.length).toBeGreaterThanOrEqual(24);
  });

  it.each(offlineFiles)(
    "%s makes no direct network or provider call",
    (file) => {
      const source = readFileSync(file, "utf8");
      expect(source).not.toMatch(BARE_FETCH);
      for (const marker of FORBIDDEN_REMOTE_OR_PROVIDER_CODE) {
        expect(source, `${relative(ROOT, file)} contains ${marker}`).not.toContain(marker);
      }
    },
  );

  it("keeps public-url.ts as the isolated SSRF transport boundary", () => {
    const source = readFileSync(PUBLIC_URL_MODULE, "utf8");
    expect(source).not.toMatch(BARE_FETCH);
    for (const marker of [
      "emitFetchEvidence",
      "scan-evidence",
      "callOpenRouter",
      "OPENROUTER_API_KEY",
      "process.env",
      "parse5",
      "tldts",
    ]) {
      expect(source).not.toContain(marker);
    }
    for (const required of [
      "node:dns/promises",
      "node:http",
      "node:https",
      "node:net",
      "export function createPublicUrlFetcher",
      "export const fetchPublicUrl",
    ]) {
      expect(source).toContain(required);
    }
  });

  it("keeps runtime dependencies at the existing three packages", () => {
    const manifest = JSON.parse(readFileSync(join(process.cwd(), "package.json"), "utf8")) as {
      dependencies: Record<string, string>;
    };
    expect(Object.keys(manifest.dependencies).sort()).toEqual(["next", "react", "react-dom"]);
  });
});
