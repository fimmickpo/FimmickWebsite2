import { describe, expect, it } from "vitest";
import { toHans } from "@/lib/hans";
import { t, type Locale } from "@/lib/i18n";
import {
  fill,
  GEO_SCAN_COPY,
} from "@/lib/v52/geo-scan/copy";
import {
  CHECK_EXPLANATIONS,
  getCheckExplanation,
} from "@/lib/v52/geo-scan/explain";
import { CHECK_KEYS } from "@/lib/v52/geo-scan/types";

const LOCALES: Locale[] = ["en", "zh-hant", "zh-hans"];

describe("GEO scan explanations", () => {
  it("covers every check once with non-empty copy in every locale and status", () => {
    expect(Object.keys(CHECK_EXPLANATIONS).sort()).toEqual([...CHECK_KEYS].sort());
    for (const key of CHECK_KEYS) {
      for (const locale of LOCALES) {
        const explanation = getCheckExplanation(key, locale);
        expect(explanation.question.trim(), `${key} ${locale} question`).not.toBe("");
        expect(explanation.why.trim(), `${key} ${locale} why`).not.toBe("");
        for (const status of ["pass", "warn", "fail"] as const) {
          expect(
            explanation.fix[status].trim(),
            `${key} ${locale} ${status}`,
          ).not.toBe("");
        }
      }
    }
  });

  it("derives Simplified Chinese through toHans", () => {
    for (const key of CHECK_KEYS) {
      const base = CHECK_EXPLANATIONS[key];
      const explanation = getCheckExplanation(key, "zh-hans");
      expect(explanation.question).toBe(toHans(t(base.question, "zh-hant")));
      expect(explanation.why).toBe(toHans(t(base.why, "zh-hant")));
      expect(explanation.fix.warn).toBe(toHans(t(base.fix.warn, "zh-hant")));
    }
  });

  it("contains no retired AISO or unavailable Fix Pack claims", () => {
    for (const key of CHECK_KEYS) {
      for (const locale of LOCALES) {
        const explanation = getCheckExplanation(key, locale);
        const text = JSON.stringify(explanation);
        expect(text, `${key} ${locale}`).not.toMatch(/Fix Pack|\bAISO\b/i);
      }
    }
  });
});

describe("GEO scan UI copy", () => {
  it("covers every check name and message key for every locale", () => {
    for (const locale of LOCALES) {
      const copy = GEO_SCAN_COPY[locale];
      expect(Object.keys(copy.checks.names).sort()).toEqual([...CHECK_KEYS].sort());
      for (const name of Object.values(copy.checks.names)) expect(name.trim()).not.toBe("");
      for (const status of ["pass", "warn", "fail", "unassessed"] as const) {
        expect(copy.checks.statuses[status].trim()).not.toBe("");
      }
      for (const message of [
        "robots_not_found",
        "llms_txt_found",
        "structured_data_found",
        "mcp_card_meta_only",
        "meta_desc_missing",
        "canonical_external",
        "citation_density_warn",
        "factual_density_unavailable",
        "topical_authority_unstructured",
        "chunkability_no_headings",
      ]) {
        expect(copy.checks.messages[message], `${locale} ${message}`).toBeTruthy();
      }
    }
  });

  it("derives the Simplified Chinese UI catalogue through toHans", () => {
    expect(GEO_SCAN_COPY["zh-hans"].form.heading).toBe(
      toHans(GEO_SCAN_COPY["zh-hant"].form.heading),
    );
    expect(GEO_SCAN_COPY["zh-hans"].result.ungradedBody).toBe(
      toHans(GEO_SCAN_COPY["zh-hant"].result.ungradedBody),
    );
    expect(GEO_SCAN_COPY["zh-hans"].checks.statuses.unassessed).toBe(
      toHans(GEO_SCAN_COPY["zh-hant"].checks.statuses.unassessed),
    );
  });

  it("interpolates templates without leaving known placeholders behind", () => {
    expect(fill("{assessed} of {total} checks", { assessed: 18, total: 20 })).toBe(
      "18 of 20 checks",
    );
    expect(fill("Hello {unknown}", {})).toBe("Hello {unknown}");
  });
});
