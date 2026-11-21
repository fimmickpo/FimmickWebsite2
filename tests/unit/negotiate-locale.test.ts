import { describe, expect, it } from "vitest";
import { negotiateLocale } from "@/lib/negotiate-locale";

describe("negotiateLocale", () => {
  it.each([
    [null, "en"],
    ["", "en"],
    ["*", "en"],
    ["en-US,en;q=0.9", "en"],
    ["zh-HK,zh;q=0.9,en;q=0.8", "zh-hant"],
    ["zh-TW", "zh-hant"],
    ["zh-Hant-HK", "zh-hant"],
    ["zh", "zh-hant"],
    ["zh-CN,zh;q=0.9", "zh-hans"],
    ["zh-Hans-CN", "zh-hans"],
    ["zh-SG", "zh-hans"],
    ["fr-FR,en;q=0.5,zh-CN;q=0.4", "en"],
    ["fr-FR,zh-CN;q=0.6,en;q=0.5", "zh-hans"],
    ["en;q=0.2,zh-HK;q=0.8", "zh-hant"],
    ["zh-HK;q=0", "en"],
    ["de-DE", "en"],
  ])("%s → %s", (header, locale) => {
    expect(negotiateLocale(header)).toBe(locale);
  });
});
