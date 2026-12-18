import { describe, expect, it } from "vitest";
import { NEW_GEO_METHOD_COPY_FOR_APPROVAL as copy } from "@/content/geo-methodology";

describe("GEO methodology draft", () => {
  it("matches the stateless scan and drops the retired account claims", () => {
    const text = JSON.stringify(copy);
    expect(text).toMatch(/does not create an account/);
    expect(text).toMatch(/does not store a PDF/);
    expect(text).not.toMatch(/account to save|share it with a link|Fix Pack|authorised account|帳戶即可保存/);
    expect(text).not.toMatch(/free GEO scan|免費 GEO 體檢/i);
  });
});
