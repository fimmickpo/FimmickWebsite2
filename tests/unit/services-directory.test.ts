import { describe, expect, it } from "vitest";
import hubs from "@/content/v52/pages/hubs.json";
import { hubChildren } from "@/components/v52/V52Screen";
import type { TreeNode } from "@/lib/v52/pages/tree";

/**
 * 7 Dec 2026: the /services hub showed five service cards while its ItemList named every routed service
 * page. The directory section (#service-pages, from the services-index copy) links each of them, so a
 * visitor can reach every page the structured data names, plus the two that redirect (transformation, training).
 * The services-index copy lists 13 jobs and leaves out the three preview-only slugs (no search imprint, 404 on
 * the www production site); they stay routed and in the ItemList, as before.
 */
const PREVIEW_ONLY = new Set(["/services/content-creative", "/services/ecommerce-growth", "/services/whatsapp-automation"]);
function hrefs(nodes: TreeNode[], out: string[] = []): string[] {
  for (const node of nodes) {
    if (typeof node !== "object" || !("el" in node)) continue;
    if (node.el === "a" && node.href) out.push(node.href);
    if (node.c) hrefs(node.c, out);
  }
  return out;
}

describe("services hub directory", () => {
  for (const locale of ["en", "zh-hant"] as const) {
    it(`${locale} links every routed service page`, () => {
      const tree = (hubs as unknown as Record<string, Record<string, TreeNode[]>>).services[locale];
      const section = tree.find((n) => typeof n === "object" && "id" in n && n.id === "service-pages");
      expect(section).toBeDefined();
      const linked = new Set(hrefs([section!]));
      for (const child of hubChildren(locale, "services").filter((c) => !PREVIEW_ONLY.has(c.path))) expect(linked, child.path).toContain(`/${locale}${child.path}`);
      expect(linked).toContain(`/${locale}/ai-transformation`);
      expect(linked).toContain(`/${locale}/seminars`);
      for (const href of linked) expect(href).not.toMatch(/\/services\/ai-(training|transformation)$/);
    });
  }
});
