import { describe, expect, it } from "vitest";
// @ts-expect-error plain ESM script without types
import { extractProseHtml } from "../../scripts/v52/cp1b-lib.mjs";

// React writes an empty `<!-- -->` after a text node where the page's server data splits, and that point
// moves when anything else on the page changes size. The prose pin ignores only that separator.
describe("CP1b prose extraction", () => {
  const page = (inner: string) => `<main><div class="prose" lang="zh-Hant-HK">${inner}</div></main>`;

  it("drops React's empty text separator and keeps everything else", () => {
    expect(extractProseHtml(page("<p>名額有限，立即登記！<!-- --></p><ul><li>原文<!-- --></li></ul>"))).toBe(
      "<p>名額有限，立即登記！</p><ul><li>原文</li></ul>",
    );
  });

  it("still sees any other change, including other comments", () => {
    expect(extractProseHtml(page("<p>原文<!-- x --></p>"))).toBe("<p>原文<!-- x --></p>");
    expect(extractProseHtml(page("<p>原文 </p>"))).not.toBe("<p>原文</p>");
  });

  it("fails closed on missing or ambiguous prose", () => {
    expect(extractProseHtml("<main></main>")).toBeNull();
    expect(extractProseHtml(page("<p>a</p>") + page("<p>b</p>"))).toBeNull();
  });
});
