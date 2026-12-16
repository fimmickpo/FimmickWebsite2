import { describe, expect, it } from "vitest";
import { analyzeExtractability } from "@/lib/v52/geo-scan/checks/extractability";

const paragraph = (wordCount: number) =>
  `<html><body><p>${Array(wordCount).fill("signal").join(" ")}</p></body></html>`;

describe("analyzeExtractability", () => {
  it("passes at 200 or more words", () => {
    expect(analyzeExtractability(paragraph(250))).toEqual({
      status: "pass",
      message: "extractability_good",
      details: "~250 words",
    });
  });

  it("warns at 50-199 words and fails below 50", () => {
    expect(analyzeExtractability(paragraph(80))).toEqual({
      status: "warn",
      message: "extractability_low",
      details: "~80 words",
    });
    expect(analyzeExtractability(paragraph(12))).toEqual({
      status: "fail",
      message: "extractability_poor",
      details: "~12 words",
    });
  });

  it("does not count words inside script or style tags", () => {
    const html = `<script>${Array(300).fill("scriptword").join(" ")}</script><style>${Array(300).fill("styleword").join(" ")}</style><p>hello world</p>`;
    expect(analyzeExtractability(html).status).toBe("fail");
  });
});
