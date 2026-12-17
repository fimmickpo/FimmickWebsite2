import { describe, expect, it } from "vitest";
import { HEADERS, parseCsv, parseSamples, renderSummary, summariseVisibility } from "../../scripts/monitoring/ai-visibility-summary.mjs";

const line = (overrides: Partial<Record<(typeof HEADERS)[number], string>> = {}) =>
  ({
    date: "2026-12-17",
    engine: "ChatGPT Search",
    market: "HK",
    locale: "en",
    prompt_id: "EN-P1",
    prompt: "Which agencies help a Hong Kong company prepare its website for AI search?",
    fimmick_mentioned: "yes",
    fimmick_cited: "yes",
    fimmick_url: "https://www.fimmick.com/en/products/geo",
    competitor_domains: "example-agency.com; other-agency.com",
    evidence_path: "",
    notes: "",
    ...overrides,
  });

const csv = (...rows: Record<string, string>[]) =>
  [HEADERS.join(","), ...rows.map((row) => HEADERS.map((header) => `"${row[header].replace(/"/g, '""')}"`).join(","))].join("\n");

describe("AI visibility measurement summary", () => {
  it("parses quoted CSV fields with commas and escaped quotes", () => {
    expect(parseCsv('a,b\n"one, two","said ""hello"""\n')).toEqual([
      ["a", "b"],
      ["one, two", 'said "hello"'],
    ]);
  });

  it("summarises mention, citation, URL and competitor counts", () => {
    const { samples, problems } = parseSamples(
      csv(
        line(),
        line({ engine: "Perplexity", locale: "zh-hant", prompt_id: "ZH-HANT-P1", fimmick_mentioned: "no", fimmick_cited: "yes", fimmick_url: "https://www.fimmick.com/zh-hant/products/geo", competitor_domains: "other-agency.com" }),
        line({ engine: "ChatGPT Search", locale: "en", prompt_id: "EN-P2", fimmick_mentioned: "yes", fimmick_cited: "no", fimmick_url: "", competitor_domains: "" }),
      ),
    );
    expect(problems).toEqual([]);
    const summary = summariseVisibility(samples);
    expect(summary).toMatchObject({ total: 3, prompts: 3, mentioned: 2, cited: 2, mentionRate: 66.7, citationRate: 66.7 });
    expect(summary.byEngine.find((row) => row.value === "ChatGPT Search")).toMatchObject({ samples: 2, mentioned: 2, cited: 1 });
    expect(summary.topUrls).toEqual([
      { value: "https://www.fimmick.com/en/products/geo", count: 1 },
      { value: "https://www.fimmick.com/zh-hant/products/geo", count: 1 },
    ]);
    expect(summary.topCompetitors).toEqual([
      { value: "other-agency.com", count: 2 },
      { value: "example-agency.com", count: 1 },
    ]);
    expect(renderSummary(summary)).toContain("| ChatGPT Search | 2 | 2 | 1 | 100% | 50% |");
  });

  it("validates mention, citation, URL and duplicate fields", () => {
    expect(() => parseSamples("date,engine\n")).toThrow(/header/);
    expect(parseSamples(csv(line({ fimmick_mentioned: "maybe" }))).problems.join("\n")).toMatch(/fimmick_mentioned/);
    expect(parseSamples(csv(line({ fimmick_cited: "yes", fimmick_url: "" }))).problems.join("\n")).toMatch(/fimmick_url/);
    expect(parseSamples(csv(line({ fimmick_mentioned: "no", fimmick_cited: "no", fimmick_url: "https://www.fimmick.com" }))).problems.join("\n")).toMatch(/must be empty/);
    expect(parseSamples(csv(line({ fimmick_mentioned: "no", fimmick_cited: "yes", fimmick_url: "https://www.fimmick.com/zh-hant/products/geo" }))).problems).toEqual([]);
    expect(parseSamples(csv(line(), line())).problems.join("\n")).toMatch(/duplicate sample/);
  });

  it("allows the same prompt, engine and locale when the market differs", () => {
    expect(parseSamples(csv(line(), line({ market: "SG" }))).problems).toEqual([]);
  });
});
