import { expect, test } from "@playwright/test";

// The product video player is a client component: only the file, poster and size may reach the client
// payload. Its copy (title, note, transcript) is rendered on the server in the page language, so a
// Simplified page ships no Traditional note or transcript text in its scripts.
test("product video pages ship no bilingual video copy in their scripts", async ({ request }) => {
  for (const path of ["/zh-hans/products/geo", "/zh-hans/products/crm-ops", "/en/products/content-calendar", "/zh-hans/products/aip"]) {
    const html = await (await request.get(path)).text();
    const scripts = [...html.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/g)].map((m) => m[1]).join("\n");
    const leaks = [...scripts.matchAll(/\\"scenes\\"|\\"note\\":\{|以示範資料/g)].map((m) => scripts.slice(m.index, m.index + 40));
    expect(leaks, path).toEqual([]);
  }
});
