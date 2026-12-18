import { describe, expect, it } from "vitest";
import hubs from "@/content/v52/pages/hubs.json";
import products from "@/content/v52/pages/products.json";
import { v52Catalog } from "@/lib/v52/catalog";

const geo = products.geo as Record<string, unknown>;
const forbidden = /authorised account|signs in and claims|weekly AI-agent|ongoing monthly monitoring|每週持續監察|每周持续监察|登入並認領|登录并认领|已授權帳戶|已授权账户|競品 AI|竞品 AI/;

describe("Track 5 GEO copy matches the stateless scan", () => {
  it.each(["en", "zh-hant", "zh-hans"])("%s product page does not keep the account or weekly-monitoring claims", (locale) => {
    const text = JSON.stringify(geo[locale]);
    expect(text).not.toMatch(forbidden);
    expect(text).toMatch(locale === "en" ? /does not create an account/ : /不會建立帳戶|不会建立账户/);
    expect(text).toMatch(locale === "en" ? /this visit/i : /今次到訪|这次访问/);
  });

  it("uses the same stateless description in the catalog and product hub", () => {
    const catalog = v52Catalog();
    expect(catalog.pages["products/geo"].en.description).toMatch(/does not create an account or measure citations/);
    expect(JSON.stringify(hubs)).not.toMatch(forbidden);
  });
});
