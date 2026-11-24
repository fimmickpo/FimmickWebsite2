import { describe, expect, it } from "vitest";
import { inlineScripts, pageHashes, policyFor, sha256, withCspMeta } from "@/scripts/v52/csp-meta.mjs";
import { scriptSrc } from "@/lib/csp.mjs";
import { gtmSnippets } from "@/lib/analytics/gtm-snippets.mjs";
import { NOT_FOUND_SCRIPTS, notFoundDocument } from "@/lib/v52/not-found-document";

/** R10: per-page hash script policy (scripts/v52/csp-meta.mjs, lib/csp.mjs) and the 404 document's own. */
const page = (body: string) => `<!DOCTYPE html><html><head><meta charSet="utf-8"/><script>a()</script></head><body>${body}</body></html>`;

describe("R10 script policy", () => {
  it("hashes executable inline scripts only (not data blocks or external scripts)", () => {
    const html = page('<script type="application/ld+json">{"a":1}</script><script src="/x.js"></script><script>self.__next_f.push([1])</script>');
    expect(inlineScripts(html)).toEqual(["a()", "self.__next_f.push([1])"]);
    expect(pageHashes(html)).toEqual([sha256("a()"), sha256("self.__next_f.push([1])")]);
  });

  it("allows the GTM snippets next/script creates when the page loads Tag Manager", () => {
    const html = page(`<script>self.__next_f.push([1,"(function(w,d,s,l,i){})(window,document,'script','dataLayer','GTM-ABC123');"])</script>`);
    const { consent, loader } = gtmSnippets("GTM-ABC123");
    expect(pageHashes(html)).toEqual(expect.arrayContaining([sha256(consent), sha256(loader)]));
  });

  it("writes the policy first in <head>, idempotently, with no 'unsafe-inline'", () => {
    const once = withCspMeta(page("<script>b()</script>"));
    expect(once).toMatch(/^<!DOCTYPE html><html><head><meta http-equiv="Content-Security-Policy" content="script-src 'self' /);
    expect(withCspMeta(once)).toBe(once);
    expect(once).not.toContain("unsafe-inline");
    expect(policyFor(once)).toBe(scriptSrc([sha256("a()"), sha256("b()")]));
    expect(policyFor(once)).toContain("blob:");
  });

  it.each(["/en/nope", "/zh-hant/nope", "/nope"])("the 404 document %s allows exactly its own inline scripts and has no inline handlers", (path) => {
    const html = notFoundDocument(path);
    const policy = html.match(/<meta http-equiv="Content-Security-Policy" content="([^"]*)"\/>/)?.[1] ?? "";
    expect(html.indexOf('<meta http-equiv="Content-Security-Policy"')).toBe(html.indexOf("<head>") + 6);
    expect(policy).not.toContain("unsafe-inline");
    expect(inlineScripts(html).sort()).toEqual([...NOT_FOUND_SCRIPTS].sort());
    for (const text of inlineScripts(html)) expect(policy).toContain(`'sha256-${sha256(text)}'`);
    expect(html).not.toMatch(/\son[a-z]+="/);
    expect(html).toContain('class="hamburger"');
  });
});
