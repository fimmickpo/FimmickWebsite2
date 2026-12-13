import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import products from "@/content/v52/pages/products.json";

/**
 * Product pages (content fixes approved 2 Dec 2026; sales-pass corpus 4 Dec 2026): the original layout has seven
 * sections the layout in app/styles/products.css styles by id — the overview under the hero, who it's
 * for, the problem, how it works, what it does, commercial value and ideal fit, what stays with your
 * team — then its screens, if it has any. The test holds that shape, and keeps out the writing-team
 * notes the rewrite removed.
 */
type El = { el?: string; cls?: string; id?: string; c?: Node[] };
type Node = El | string;
const isEl = (n: Node | undefined): n is El => typeof n === "object" && n !== null && !!n.el;
const SHAPE: [string, string[]][] = [
  ["p-overview", ["p", "p"]],
  ["p-who", ["h2", "p"]],
  ["p-problem", ["h2", "ul.bul"]],
  ["p-how", ["h2", "ol.steps"]],
  ["p-does", ["h2", "ul.bul"]],
  ["p-value", ["h2", "ul.bul", "p"]],
  ["p-team", ["h2", "ul.bul"]],
];
const plainStepProducts = new Set([
  "ai-website", "content-studio", "social-listening", "ai-ops",
  "aip", "ai-gtm-os", "ai-sme-solution", "ai-creator-studio",
]);
const kids = (s: El) => (s.c?.find((c): c is El => isEl(c) && c.cls === "container")?.c ?? []).filter(isEl);

describe("product pages keep the sectioned layout", () => {
  for (const [slug, locales] of Object.entries(products as unknown as Record<string, Record<string, Node[]>>)) {
    for (const [locale, tree] of Object.entries(locales)) {
      it(`${slug} (${locale}): sections follow the locale layout`, () => {
        const runs = tree.filter((n): n is El => isEl(n) && n.cls === "prod-sec");
        const sections = locale === "zh-hant" ? SHAPE.filter(([id]) => id !== "p-problem" && id !== "p-team") : SHAPE;
        expect(runs.map((s) => s.id)).toEqual([...sections.map(([id]) => id), ...(runs.length > sections.length ? ["p-screens"] : [])]);
        for (const [i, [id, shape]] of sections.entries()) {
          const got = kids(runs[i]).map((n) => n.el + (n.cls ? `.${n.cls}` : ""));
          if (locale === "zh-hant" && id === "p-overview") {
            expect(got.length).toBeGreaterThanOrEqual(3);
            expect(got.slice(0, -1)).toEqual(Array(got.length - 1).fill("p"));
            expect(got.at(-1)).toBe("div.table-wrap service-compare");
            continue;
          }
          // AI GTM OS closes its feature list with one "built for" line (sales-pass corpus, 4 Dec 2026).
          expect(id === "p-does" && got.length === shape.length + 1 && got.at(-1) === "p" ? got.slice(0, -1) : got).toEqual(shape);
        }
        const steps = kids(runs[sections.findIndex(([id]) => id === "p-how")])[1].c!.filter(isEl);
        expect(steps.length).toBeGreaterThan(1);
        for (const step of steps) {
          if (locale === "zh-hant" && plainStepProducts.has(slug)) {
            expect(step.c).toEqual([expect.stringMatching(/\S/)]);
          } else {
            expect(isEl(step.c?.[0]) && step.c[0].el === "strong").toBe(true);
          }
        }
      });
    }
  }
});

describe("product pages do not publish notes to the writing team", () => {
  const NOTES = [/display name is/i, /this public copy/i, /official product interface/i, /built-in module/i, /not verified product facts/i, /顯示名稱/, /显示名称/, /官方介面/, /官方界面/];
  it("no product page carries a removed note", () => {
    const text = JSON.stringify(products);
    for (const re of NOTES) expect(text, String(re)).not.toMatch(re);
  });
});

describe("hub links never show a raw path as their text", () => {
  it("every on-site link in the page content trees reads as words", () => {
    const dir = path.resolve("content/v52/pages");
    const offenders: string[] = [];
    const walk = (node: unknown, file: string) => {
      if (Array.isArray(node)) return node.forEach((n) => walk(n, file));
      if (!node || typeof node !== "object") return;
      const n = node as { el?: string; c?: unknown[] };
      if (n.el === "a" && n.c?.length === 1 && typeof n.c[0] === "string" && /^\/(en|zh-hant|zh-hans)\//.test(n.c[0])) offenders.push(`${file}: ${n.c[0]}`);
      Object.values(n).forEach((v) => walk(v, file));
    };
    for (const f of fs.readdirSync(dir).filter((f) => f.endsWith(".json"))) walk(JSON.parse(fs.readFileSync(path.join(dir, f), "utf8")), f);
    expect(offenders).toEqual([]);
  });
});

// Closing lines approved 2 Dec 2026 (round 7): every product page ends on a panel whose first line says what
// the call is for, as the solution pages do, then the booking button and the email line.
describe("product pages close with a sentence before the booking button", () => {
  for (const [slug, locales] of Object.entries(products as unknown as Record<string, Record<string, Node[]>>)) {
    for (const [locale, tree] of Object.entries(locales)) {
      it(`${slug} (${locale})`, () => {
        const final = tree.filter(isEl).at(-1)!;
        expect(final.cls).toBe("final");
        const panel = kids(final);
        expect(panel.map((n) => n.el + (n.cls ? `.${n.cls}` : ""))).toEqual(["p", "div.ctas", "p.note"]);
        const line = panel[0].c?.join("") ?? "";
        expect(line).toMatch(locale === "en" ? /^To .+, book a call\.$/ : /^如需.+，(歡迎預約諮詢|欢迎预约咨询)。$/);
      });
    }
  }
});
