import { describe, expect, it } from "vitest";
import { articleIndex, articleListing } from "@/lib/resources";
import { applyKhHansPins, sourceEmittedValue } from "@/lib/kh-hans-meta";
import { pageMetadata } from "@/lib/seo";
import pins from "@/scripts/v52/fixtures/kh-meta-overrides.json";

const reels = "/zh-hans/knowledge-hub/instagram-2022-top-10-hashtags-reels-and-selection-tips";

function sourceMeta(route: string) {
  const slug = route.split("/").pop() ?? "";
  const article = articleIndex.find((item) => item.slug === slug);
  if (!article) throw new Error(`missing ${slug}`);
  return articleListing(article, "zh-hans").meta;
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
});
