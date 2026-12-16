import { readdirSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";
import { describe, expect, it } from "vitest";

const ROOT = join(process.cwd(), "lib", "v52", "geo-scan");
const PUBLIC_URL_MODULE = join(ROOT, "public-url.ts");
const AI_MODULE = join(ROOT, "ai.ts");
const LAYER2_MODULE = join(ROOT, "authority", "layer2-signals.ts");

function sourceFiles(directory: string): string[] {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) return sourceFiles(path);
    return entry.isFile() && entry.name.endsWith(".ts") ? [path] : [];
  });
}

const BARE_FETCH = /(?<![.\w$])fetch\s*\(/;
const NODE_NETWORK_IMPORTS = [
  "node:http",
  "node:https",
  "node:net",
  "node:tls",
  "node:dns",
  "node:child_process",
];
const FORBIDDEN_VENDOR_CODE = [
  "scan-evidence",
  "emitFetchEvidence",
  "parse5",
  "tldts",
];

describe("Phase 2A offline boundary", () => {
  const files = sourceFiles(ROOT);
  const nonFetchingFiles = files.filter(
    (file) => file !== PUBLIC_URL_MODULE && file !== AI_MODULE,
  );
  const nonUrlFiles = files.filter((file) => file !== PUBLIC_URL_MODULE);
  const nonProviderEnvFiles = files.filter(
    (file) => file !== AI_MODULE && file !== LAYER2_MODULE,
  );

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

  it.each(nonFetchingFiles)(
    "%s makes no bare fetch call",
    (file) => {
      const source = readFileSync(file, "utf8");
      expect(source).not.toMatch(BARE_FETCH);
    },
  );

  it.each(nonUrlFiles)("%s does not import Node network primitives", (file) => {
    const source = readFileSync(file, "utf8");
    for (const marker of NODE_NETWORK_IMPORTS) {
      expect(source, `${relative(ROOT, file)} contains ${marker}`).not.toContain(marker);
    }
  });

  it.each(nonProviderEnvFiles)("%s does not read provider environment", (file) => {
    const source = readFileSync(file, "utf8");
    expect(source).not.toContain("process.env");
    expect(source).not.toContain("OPENROUTER_API_KEY");
  });

  it.each(files)("%s has no evidence-system or third-party parser vendoring", (file) => {
    const source = readFileSync(file, "utf8");
    for (const marker of FORBIDDEN_VENDOR_CODE) {
      expect(source, `${relative(ROOT, file)} contains ${marker}`).not.toContain(marker);
    }
  });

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

  it("keeps provider fetch URLs constant and scoped to ai.ts and layer2-signals.ts", () => {
    const aiSource = readFileSync(AI_MODULE, "utf8");
    expect(aiSource).toContain("OPENROUTER_CHAT_URL");
    expect(aiSource).toContain("fetch(OPENROUTER_CHAT_URL");
    expect(aiSource).toContain("OPENROUTER_API_KEY");

    const layer2Source = readFileSync(LAYER2_MODULE, "utf8");
    expect(layer2Source).not.toMatch(BARE_FETCH);
    expect(layer2Source).toContain("WIKIPEDIA_API");
    expect(layer2Source).toContain("TRANCO_API");
    expect(layer2Source).toContain("createPublicUrlFetcher");
    expect(layer2Source).toContain("fetchPublicUrl");
    expect(layer2Source).toContain("process.env.WIKIPEDIA_USER_AGENT");
  });

  it.each([
    "checks/robots.ts",
    "checks/llmsTxt.ts",
    "checks/llmsFullTxt.ts",
    "checks/sitemap.ts",
    "checks/botAccess.ts",
    "checks/mcpCard.ts",
  ])("%s requires an injected PublicUrlFetch", (relativePath) => {
    const source = readFileSync(join(ROOT, relativePath), "utf8");
    expect(source).not.toMatch(BARE_FETCH);
    expect(source).toMatch(/fetcher:\s*PublicUrlFetch(?!\s*=)/);
    expect(source).not.toMatch(/fetcher:\s*PublicUrlFetch\s*=\s*fetch/);
  });

  it("keeps runtime dependencies at the existing three packages", () => {
    const manifest = JSON.parse(readFileSync(join(process.cwd(), "package.json"), "utf8")) as {
      dependencies: Record<string, string>;
    };
    expect(Object.keys(manifest.dependencies).sort()).toEqual(["next", "react", "react-dom"]);
  });
});
