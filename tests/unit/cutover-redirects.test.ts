import { createRequire } from "node:module";
import { describe, expect, it } from "vitest";

type Token = { name: string | number; pattern: string; modifier: string };
type Params = Record<string, string | string[]>;
const { parse, compile, match } = createRequire(import.meta.url)("next/dist/compiled/path-to-regexp") as {
  parse: (path: string) => Array<string | Token>;
  compile: (path: string) => (params: Params) => string;
  match: (path: string) => (path: string) => false | { params: Params };
};
import nextConfig from "../../next.config";
import { CUTOVER_PENDING, cutoverRedirects, ruleIsLive } from "@/lib/cutover-redirects";
import { publicPages } from "@/lib/pages";

type Rule = { source: string; destination: string; has?: unknown };

/** One concrete URL per combination of a pattern's alternatives. */
function samples(source: string): string[] {
  const tokens = parse(source).filter((token): token is { name: string | number; pattern: string; modifier: string } => typeof token !== "string");
  const options = tokens.map((token) => {
    const pattern = token.pattern;
    const alts = pattern.includes("|") && !pattern.startsWith("[") ? pattern.split("|") : ["sample"];
    if (token.modifier === "*" || token.modifier === "+") return alts.map((alt: string) => [alt]);
    return alts;
  });
  const names = tokens.map((token) => String(token.name));
  const combos: Record<string, string | string[]>[] = [];
  const walk = (index: number, acc: Record<string, string | string[]>) => {
    if (combos.length > 48) return;
    if (index === options.length) {
      combos.push({ ...acc });
      return;
    }
    for (const value of options[index]) walk(index + 1, { ...acc, [names[index]]: value });
  };
  walk(0, {});
  const build = compile(source);
  return combos.map((params) => build(params));
}

/** First matching rule, then the destination path with any hash removed. */
function hop(rules: Rule[], path: string): { rule: Rule; next: string } | null {
  for (const rule of rules) {
    if (rule.has) continue;
    const hit = match(rule.source)(path);
    if (!hit) continue;
    const next = compile(rule.destination)(hit.params).split("#")[0];
    return { rule, next };
  }
  return null;
}

function expectNoChains(rules: Rule[], label: string) {
  const seen = new Set<string>();
  for (const rule of rules) {
    if (rule.has) continue;
    for (const url of samples(rule.source)) {
      if (seen.has(url)) continue;
      seen.add(url);
      const first = hop(rules, url);
      expect(first, `${label} ${url}`).not.toBeNull();
      expect(first!.next, `${label} loop ${url}`).not.toBe(url);
      const second = hop(rules, first!.next);
      expect(second, `${label} chain ${url} -> ${first!.next} via ${first!.rule.source}`).toBeNull();
    }
  }
}

describe("cutover redirect map", () => {
  it("keeps rules whose target page does not exist out of next.config", async () => {
    const live = await nextConfig.redirects!();
    const served = new Set(live.map((rule) => `${rule.source} -> ${rule.destination}`));
    expect(CUTOVER_PENDING.length).toBeGreaterThan(0);
    for (const rule of CUTOVER_PENDING) {
      expect(ruleIsLive(rule), rule.page).toBe(false);
      expect(served.has(`${rule.source} -> ${rule.destination}`), rule.source).toBe(false);
    }
    for (const rule of cutoverRedirects.filter(ruleIsLive)) expect(served.has(`${rule.source} -> ${rule.destination}`), rule.source).toBe(true);
    expect(cutoverRedirects.some((rule) => /\/products\/(?:aiso|geo)/.test(rule.source + rule.destination))).toBe(false);
    const built = new Set(publicPages().map((page) => page.path));
    for (const rule of cutoverRedirects) expect(ruleIsLive(rule), rule.page).toBe(built.has(rule.page));
  });

  it("sends ai-transformation, its subpages and the service URL straight to products", () => {
    const live = cutoverRedirects.filter(ruleIsLive);
    const cases = [
      ["/en/services/ai-transformation", "/en/products"],
      ["/zh-hant/ai-transformation", "/zh-hant/products"],
      ["/zh-hans/ai-transformation/workflow-agent-design", "/zh-hans/products"],
      ["/zh-hk/services/ai-transformation", "/zh-hant/products"],
      ["/zh-cn/ai-transformation/governance-adoption", "/zh-hans/products"],
      ["/en/workforce/cx", null],
    ] as const;
    for (const [from, to] of cases) {
      const landed = hop(live, from);
      if (to === null) expect(landed, from).toBeNull();
      else expect(landed?.next, from).toBe(to);
    }
  });

  it("lists the retired case slugs before the general case-studies rule", () => {
    const sources = cutoverRedirects.map((rule) => rule.source);
    const retired = sources.indexOf("/:loc(en|zh-hant|zh-hans)/case-studies/:slug(regional-beauty-loyalty-orchestration|asia-operating-footprint)");
    const general = sources.indexOf("/:loc(en|zh-hant|zh-hans)/case-studies/:slug");
    expect(retired).toBeGreaterThanOrEqual(0);
    expect(general).toBeGreaterThan(retired);
    expect(CUTOVER_PENDING.some((rule) => rule.source === "/events" && rule.page === "/seminars")).toBe(true);
    expect(CUTOVER_PENDING.some((rule) => rule.source === "/events/:slug" && rule.page === "/seminars/past")).toBe(true);
    expect(CUTOVER_PENDING.some((rule) => rule.source.endsWith("/ai-workshop") && rule.page === "/seminars")).toBe(true);
    expect(CUTOVER_PENDING.some((rule) => rule.page === "/cases")).toBe(true);
  });

  it("has no loops or chains in the live redirect list", async () => {
    expectNoChains((await nextConfig.redirects!()) as Rule[], "live");
  });

  it("has no loops or chains in the full map, including rules still waiting on a page", () => {
    expectNoChains(cutoverRedirects, "map");
  });
});
