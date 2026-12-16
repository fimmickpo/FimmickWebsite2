"use client";

import type { Locale } from "@/lib/i18n";
import { fill, GEO_SCAN_COPY } from "@/lib/v52/geo-scan/copy";
import { getCheckExplanation } from "@/lib/v52/geo-scan/explain";
import { isAssessable } from "@/lib/v52/geo-scan/scoring";
import {
  CHECK_KEYS,
  type CheckResult,
  type GeoScanCheckSummary,
} from "@/lib/v52/geo-scan/types";
import {
  CHECK_SLOTS,
  visualStatus,
  type Bucket,
  type CheckAssessment,
} from "@/lib/v52/geo-scan/view-model";

const BUCKETS: readonly Bucket[] = ["core", "extended", "geo"];

function assessmentOf(
  check: GeoScanCheckSummary,
  accessDenied: boolean,
): CheckAssessment {
  if (accessDenied || !isAssessable(check as CheckResult)) return "unknown";
  return check.status;
}

function evidenceText(value: unknown): string {
  return typeof value === "string" ? value : JSON.stringify(value, null, 2);
}

export function GeoScanChecks({
  checks,
  accessDenied,
  locale,
}: {
  checks: Record<(typeof CHECK_KEYS)[number], GeoScanCheckSummary>;
  accessDenied: boolean;
  locale: Locale;
}) {
  const copy = GEO_SCAN_COPY[locale];
  const counts = { pass: 0, warn: 0, fail: 0, unknown: 0 };
  for (const key of CHECK_KEYS) {
    const assessment = assessmentOf(checks[key], accessDenied);
    if (assessment === "pass" || assessment === "warn" || assessment === "fail") {
      counts[assessment] += 1;
    } else {
      counts.unknown += 1;
    }
  }

  return (
    <div className="gs-checks">
      <div className="gs-counts" aria-label={copy.result.allChecksTitle}>
        <span className="gs-count gs-count--pass">
          {fill(copy.result.passed, { count: counts.pass })}
        </span>
        <span className="gs-count gs-count--warn">
          {fill(copy.result.warnings, { count: counts.warn })}
        </span>
        <span className="gs-count gs-count--fail">
          {fill(copy.result.failed, { count: counts.fail })}
        </span>
        <span className="gs-count gs-count--unknown">
          {fill(copy.result.notAssessed, { count: counts.unknown })}
        </span>
      </div>
      {BUCKETS.map((bucket) => {
        const slots = CHECK_SLOTS.filter((slot) => slot.bucket === bucket);
        const headingId = `gs-check-group-${bucket}`;
        return (
          <section className="gs-check-group" aria-labelledby={headingId} key={bucket}>
            <h4 className="gs-check-group-title" id={headingId}>
              {copy.buckets[bucket]}
            </h4>
            <div className="gs-check-list">
              {slots.map((slot) => {
                const check = checks[slot.key];
                const assessment = assessmentOf(check, accessDenied);
                const visual = visualStatus(assessment);
                const statusLabel =
                  visual === "unknown"
                    ? copy.checks.statuses.unassessed
                    : copy.checks.statuses[visual];
                const explanation = getCheckExplanation(slot.key, locale);
                const message = copy.checks.messages[check.message] ?? check.message;
                const showEvidence =
                  Boolean(check.details) ||
                  Boolean(check.diagnostic) ||
                  Boolean(check.collectorAccess) ||
                  Boolean(check.geoDetails);
                return (
                  <details
                    className={`gs-check gs-check--${visual}`}
                    key={slot.key}
                  >
                    <summary className="gs-check-summary">
                      <span className={`gs-pill gs-pill--${visual}`}>{statusLabel}</span>
                      <span className="gs-check-title">
                        {copy.checks.names[slot.key]}
                      </span>
                    </summary>
                    <div className="gs-check-body">
                      <p className="gs-check-message">
                        <strong>{copy.checks.detail.found}:</strong> {message}
                        {check.details ? ` (${check.details})` : ""}
                      </p>
                      <dl className="gs-check-explain">
                        <div>
                          <dt>{copy.checks.detail.question}</dt>
                          <dd>{explanation.question}</dd>
                        </div>
                        <div>
                          <dt>{copy.checks.detail.why}</dt>
                          <dd>{explanation.why}</dd>
                        </div>
                      </dl>
                      {visual === "unknown" ? (
                        <p className="gs-unassessed-note">
                          {copy.checks.detail.unassessedNote}
                        </p>
                      ) : (
                        <p className="gs-check-fix">
                          <strong>{copy.checks.detail.fix}:</strong>{" "}
                          {explanation.fix[visual]}
                        </p>
                      )}
                      {showEvidence ? (
                        <div className="gs-evidence">
                          <p className="gs-evidence-title">
                            {copy.checks.detail.evidence}
                          </p>
                          {check.diagnostic ? (
                            <p>
                              <strong>{copy.checks.detail.diagnostic}:</strong>{" "}
                              <code>
                                {check.diagnostic.collection}
                                {check.diagnostic.reason
                                  ? ` · ${check.diagnostic.reason}`
                                  : ""}
                              </code>
                            </p>
                          ) : null}
                          {check.collectorAccess ? (
                            <div>
                              <strong>{copy.checks.detail.collectorAccess}:</strong>
                              <pre>{evidenceText(check.collectorAccess)}</pre>
                            </div>
                          ) : null}
                          {check.geoDetails ? (
                            <pre>{evidenceText(check.geoDetails)}</pre>
                          ) : null}
                        </div>
                      ) : null}
                    </div>
                  </details>
                );
              })}
            </div>
          </section>
        );
      })}
    </div>
  );
}
