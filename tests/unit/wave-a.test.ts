import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { v52IdFor, v52ServiceIds } from "@/lib/v52/routes";

const slugs = ["business-intelligence", "content-creative", "customer-experience", "data-hub", "digital-experience", "ecommerce-growth", "koc-community", "social-listening", "whatsapp-automation", "workflow-automation"];

describe("Wave A", () => {
  it("has applied the approved copy", () => {
    expect(() => execFileSync("node", ["scripts/v52/wave-a-apply.mjs", "--check"], { stdio: "pipe" })).not.toThrow();
  });
  it("routes only the approved Simplified Chinese service details through V52", () => {
    for (const slug of slugs) expect(v52IdFor("zh-hans", `/services/${slug}`)).toBe(`services/${slug}`);
    for (const slug of Object.keys(v52ServiceIds).filter((slug) => !slugs.includes(slug))) expect(v52IdFor("zh-hans", `/services/${slug}`)).toBeNull();
    expect(v52IdFor("zh-hans", "/services/ai-training")).toBeNull();
  });
  it("keeps the catalog on one line and removes broken list markup", () => {
    const text = readFileSync("content/v52/catalog.json", "utf8");
    expect(text.split("\n")).toHaveLength(2);
    const catalog = JSON.parse(text);
    for (const id of ["about", "partners", "solutions/property", "products/crm-ops", "products/aip", "products/ai-website", "products/social-listening", "products/geo", "scan"]) expect(catalog.hans[id].main).not.toContain("<br>-");
  });
});
