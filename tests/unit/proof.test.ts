import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { NEW_PROOF_COPY_FOR_APPROVAL, PROOF, hasProof, type Proof } from "@/content/proof";
import { ProofSection } from "@/components/v52/proof/ProofSection";
import { scanText } from "../../scripts/brand/archive-guideline-scan.mjs";

const DATE = /^\d{4}-\d{2}-\d{2}$/;
const fix = (text: string, lang: "en" | "zh") => scanText(text, lang).filter((f) => f.severity === "fix" || f.rule === "ni");

/** Applies to whatever the team adds to content/proof.ts: the rules in its header comment. */
function problems(proof: Proof): string[] {
  const out: string[] = [];
  const approved = (what: string, a: { by: string; date: string; permission?: string }, needsPermission: boolean) => {
    if (!a.by.trim()) out.push(`${what}: approval.by is empty`);
    if (!DATE.test(a.date)) out.push(`${what}: approval.date must be YYYY-MM-DD`);
    if (needsPermission && !a.permission?.trim()) out.push(`${what}: the client's permission is not recorded`);
  };
  const copy = (what: string, text: { en: string; "zh-hant": string }) => {
    for (const f of fix(text.en, "en")) out.push(`${what} (en): ${f.label}`);
    for (const f of fix(text["zh-hant"], "zh")) out.push(`${what} (zh-hant): ${f.label}`);
  };
  for (const l of proof.logos) {
    approved(`logo ${l.name}`, l.approval, true);
    if (!l.src.startsWith("/") || !(l.width > 0 && l.height > 0)) out.push(`logo ${l.name}: a local src and its size are required`);
  }
  for (const q of proof.testimonials) {
    approved(`testimonial ${q.person}`, q.approval, true);
    copy(`testimonial ${q.person}`, q.quote);
  }
  for (const o of proof.outcomes) {
    approved(`outcome ${o.figure}`, o.approval, Boolean(o.named));
    if (!DATE.test(o.measured)) out.push(`outcome ${o.figure}: measured must be YYYY-MM-DD`);
    if (!o.source.en.trim() || !o.source["zh-hant"].trim()) out.push(`outcome ${o.figure}: the source is required`);
    copy(`outcome ${o.figure}`, o.label);
    copy(`outcome ${o.figure}`, o.context);
  }
  return out;
}

const SAMPLE: Proof = {
  logos: [{ name: "Example Co", src: "/media/clients/example.svg", width: 120, height: 32, approval: { by: "Test", date: "2026-11-25", permission: "email 2026-11-20" } }],
  testimonials: [{ quote: { en: "The team saw which enquiries were still open.", "zh-hant": "團隊清楚看到哪些查詢仍未處理。" }, person: "A. Person", role: { en: "Operations lead", "zh-hant": "營運主管" }, approval: { by: "Test", date: "2026-11-25", permission: "signed form" } }],
  outcomes: [{ figure: "58 → 74", label: { en: "GEO readiness score", "zh-hant": "GEO 就緒程度分數" }, context: { en: "A property developer's site, after the fix-first list.", "zh-hant": "一間物業發展商的網站，完成優先修正後。" }, measured: "2026-10-01", source: { en: "FIMMICK GEO scan", "zh-hant": "FIMMICK GEO 體檢" }, approval: { by: "Test", date: "2026-11-25" } }],
};

describe("client proof (R4)", () => {
  it("every entry in content/proof.ts is approved, dated, sourced and on-brand", () => {
    expect(problems(PROOF)).toEqual([]);
  });

  it("renders nothing while there is no approved entry", () => {
    expect(hasProof({ logos: [], testimonials: [], outcomes: [] })).toBe(false);
    expect(renderToStaticMarkup(createElement(ProofSection, { locale: "en", proof: { logos: [], testimonials: [], outcomes: [] } }))).toBe("");
  });

  it("the checks catch a missing permission, date or source and off-brand copy", () => {
    const bad: Proof = {
      logos: [{ ...SAMPLE.logos[0], approval: { by: "Test", date: "25/11/2026" } }],
      testimonials: [{ ...SAMPLE.testimonials[0], quote: { en: "Guaranteed results!", "zh-hant": "你一定會喜歡！" } }],
      outcomes: [{ ...SAMPLE.outcomes[0], measured: "", source: { en: "", "zh-hant": "" } }],
    };
    const found = problems(bad).join("\n");
    expect(found).toMatch(/approval.date/);
    expect(found).toMatch(/permission is not recorded/);
    expect(found).toMatch(/measured must be/);
    expect(found).toMatch(/source is required/);
    expect(found).toMatch(/Exclamation/);
    expect(problems(SAMPLE)).toEqual([]);
  });

  it("renders outcomes with their date and source, quotes and logos, in each language", () => {
    const en = renderToStaticMarkup(createElement(ProofSection, { locale: "en", proof: SAMPLE }));
    expect(en).toContain("58 → 74");
    expect(en).toContain('<time dateTime="2026-10-01">2026-10-01</time>');
    expect(en).toContain("Source: FIMMICK GEO scan");
    expect(en).toContain("<blockquote");
    expect(en).toContain('alt="Example Co"');
    expect(en).not.toContain("application/ld+json");
    const hans = renderToStaticMarkup(createElement(ProofSection, { locale: "zh-hans", proof: SAMPLE }));
    expect(hans).toContain("营运主管");
    expect(hans).not.toContain("營運");
    for (const v of Object.values(NEW_PROOF_COPY_FOR_APPROVAL)) expect(fix(v["zh-hant"], "zh")).toEqual([]);
  });
});
