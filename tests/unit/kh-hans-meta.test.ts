import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import articleIndex from "@/content/legacy/article-index.json";
import { applyKhHansPins, authorizedPayloadEntries, sourceEmittedValue } from "@/lib/kh-hans-meta";
import payload from "@/lib/kh-hans-pins.generated.json";
import { pageMetadata } from "@/lib/seo";
import { authorizedPinMap, manifestBindingFailures } from "@/scripts/v52/kh-manifest-binding.mjs";
import pins from "@/scripts/v52/fixtures/kh-meta-overrides.json";

type ArticleMeta = { title: string; summary: string; contentLanguage?: string };
type Article = { slug: string; locales: { en?: ArticleMeta; "zh-hant"?: ArticleMeta; "zh-hans"?: ArticleMeta } };

const reels = "/zh-hans/knowledge-hub/instagram-2022-top-10-hashtags-reels-and-selection-tips";

function sourceMeta(route: string) {
  const slug = route.split("/").pop() ?? "";
  const article = (articleIndex as Article[]).find((item) => item.slug === slug);
  if (!article) throw new Error(`missing ${slug}`);
  const own = Boolean(article.locales["zh-hans"]);
  const source = own ? "zh-hans" : article.locales.en?.contentLanguage === "en" ? "en" : article.locales["zh-hant"] ? "zh-hant" : "en";
  const meta = article.locales[source];
  if (!meta) throw new Error(`missing meta ${slug}`);
  return meta;
}

describe("zh-hans knowledge-hub metadata pins", () => {
  it("binds all 225 pins to the current source and leaves the Reels titles unpinned", () => {
    expect(pins.applyAuthorized).toBe(true);
    expect(pins.entries).toHaveLength(225);
    expect(pins.runtimeAlignment["KHM-041"].action).toBe("hold");
    expect(pins.runtimeAlignment["KHM-040"].target_id).toBe("KHT-202");
    expect(pins.entries.some((entry) => entry.route === reels && entry.field.endsWith("title"))).toBe(false);
    for (const entry of pins.entries) {
      const meta = sourceMeta(entry.route);
      expect(sourceEmittedValue(meta.title, meta.summary, entry.field), entry.target_id).toBe(entry.before);
    }
  });

  it("refuses a pin whose source text no longer matches", () => {
    const entry = pins.entries.find((item) => item.field === "title");
    if (!entry) throw new Error("missing title pin");
    const meta = sourceMeta(entry.route);
    const base = pageMetadata({ locale: "en", path: "/knowledge-hub/x", title: meta.title, description: meta.summary.slice(0, 300), type: "article" });
    expect(() => applyKhHansPins(entry.route, { title: "Changed title", summary: meta.summary }, base)).toThrow(`kh pin drift ${entry.route} title`);
  });

  it("writes the description pin and keeps the Reels document title on the source", () => {
    const pin = pins.entries.find((entry) => entry.target_id === "KHT-202");
    if (!pin) throw new Error("missing KHT-202");
    const meta = sourceMeta(reels);
    const base = pageMetadata({ locale: "zh-hant", path: "/knowledge-hub/instagram-2022-top-10-hashtags-reels-and-selection-tips", title: meta.title, description: meta.summary.slice(0, 300), type: "article" });
    const applied = applyKhHansPins(reels, meta, base);
    expect(applied.description).toBe(pin.literal);
    expect(applied.title).toEqual(base.title);
    expect(applied.alternates).toEqual(base.alternates);
  });

  it("rejects a recomputed literal that still claims the authorized manifest hash", () => {
    const bytes = readFileSync("scripts/v52/fixtures/kh-authorized-manifest.json");
    const altered = structuredClone(pins);
    const entry = altered.entries.find((item) => item.target_id === "KHT-001");
    if (!entry) throw new Error("missing KHT-001");
    entry.literal = `${entry.literal} unauthorized`;
    entry.newValue = entry.literal;
    entry.newHash = createHash("sha256").update(entry.literal).digest("hex");
    expect(altered.manifestSha256).toBe("b77087c8517ed5d830b0826591e98ecde4e8488f499092872a579a2d76a677f1");
    expect(manifestBindingFailures(altered, bytes)).toContain("unauthorized manifest literal KHT-001");
    expect(() => authorizedPinMap(altered, bytes)).toThrow("unauthorized manifest literal KHT-001");
    expect(manifestBindingFailures(pins, null)).toEqual(["kh authorized manifest missing"]);
    const incomplete = structuredClone(pins);
    const broken = incomplete.entries[0] as { literal?: string; newHash?: string };
    delete broken.literal;
    delete broken.newHash;
    expect(manifestBindingFailures(incomplete, bytes).length).toBeGreaterThan(0);
    expect(manifestBindingFailures(pins, bytes)).toEqual([]);
  });

  it("does not apply a complete 225-entry payload when authorization is false", () => {
    const denied = { applyAuthorized: false, entries: pins.entries };
    expect(pins.entries).toHaveLength(225);
    expect(denied.entries).toHaveLength(225);
    expect(() => authorizedPayloadEntries(denied)).toThrow("kh pin payload is not authorized");
    expect(payload.applyAuthorized).toBe(true);
    expect(authorizedPayloadEntries(payload)).toHaveLength(225);
    const entry = pins.entries.find((item) => item.target_id === "KHT-001");
    if (!entry) throw new Error("missing KHT-001");
    const meta = sourceMeta(entry.route);
    const base = pageMetadata({ locale: "en", path: "/knowledge-hub/x", title: meta.title, description: meta.summary.slice(0, 300), type: "article" });
    const applied = applyKhHansPins(entry.route, meta, base);
    expect(applied.title).toEqual({ absolute: entry.literal });
  });
});
