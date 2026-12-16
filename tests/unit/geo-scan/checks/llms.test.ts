import { describe, expect, it } from "vitest";
import { analyzeLlmsFullTxt } from "@/lib/v52/geo-scan/checks/llmsFullTxt";
import { analyzeLlmsTxt } from "@/lib/v52/geo-scan/checks/llmsTxt";

const BASE = "https://example.test";

describe("analyzeLlmsTxt", () => {
  it("passes non-empty content and warns on an empty file", () => {
    expect(analyzeLlmsTxt("# About\nThis site sells widgets.")).toEqual({
      status: "pass",
      message: "llms_txt_found",
    });
    expect(analyzeLlmsTxt("   ")).toEqual({ status: "warn", message: "llms_txt_empty" });
  });
});

describe("analyzeLlmsFullTxt", () => {
  it("counts title, lines and Markdown links", () => {
    const text =
      "# Example\n> Summary\n## Pages\n- [One](https://example.test/one)\n- [Two](https://example.test/two)\n- [Three](https://example.test/three)\n";
    expect(analyzeLlmsFullTxt(text, BASE)).toEqual({
      status: "pass",
      message: "llms_full_txt_rich",
      details: "3 URLs, 6 lines",
    });
  });

  it("resolves relative links, deduplicates bare URLs and ignores unsafe schemes", () => {
    const text =
      "# Example\n> Summary\n## Pages\n- [One](/one)\nhttps://example.test/one\n- [Two](https://example.test/two)\n- [Three](https://example.test/three)\n- [Unsafe](javascript:alert(1))";
    expect(analyzeLlmsFullTxt(text, BASE)).toEqual({
      status: "pass",
      message: "llms_full_txt_rich",
      details: "3 URLs, 8 lines",
    });
  });

  it("warns on sparse content and fails on an empty file", () => {
    expect(analyzeLlmsFullTxt("# Example\n- [One](https://example.test/one)", BASE)).toEqual({
      status: "warn",
      message: "llms_full_txt_sparse",
      details: "1 URLs, 2 lines",
    });
    expect(analyzeLlmsFullTxt("  ", BASE)).toEqual({
      status: "fail",
      message: "llms_full_txt_missing",
    });
  });
});
