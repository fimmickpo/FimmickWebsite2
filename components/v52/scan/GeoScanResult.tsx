"use client";

import { useEffect, type RefObject } from "react";
import type { Locale } from "@/lib/i18n";
import { fill, GEO_SCAN_COPY } from "@/lib/v52/geo-scan/copy";
import { getCheckExplanation } from "@/lib/v52/geo-scan/explain";
import { formatScanScore } from "@/lib/v52/geo-scan/score-display";
import type { GeoScanResult as GeoScanResultData } from "@/lib/v52/geo-scan/types";
import type { Bucket } from "@/lib/v52/geo-scan/view-model";
import { GeoScanChecks } from "./GeoScanChecks";

const BUCKETS: readonly Bucket[] = ["core", "extended", "geo"];

function displayPoints(value: number): string {
  return Number.isInteger(value) ? String(value) : String(Math.round(value * 10) / 10);
}

export function GeoScanResult({
  result,
  locale,
  headingRef,
  onScanAnother,
}: {
  result: GeoScanResultData;
  locale: Locale;
  headingRef: RefObject<HTMLHeadingElement | null>;
  onScanAnother: () => void;
}) {
  const copy = GEO_SCAN_COPY[locale];
  const fixes = result.fixes.slice(0, 3);
  const showBuckets = !result.accessDenied;
  const band =
    result.score === null
      ? ""
      : result.score >= 80
        ? copy.result.excellent
        : result.score >= 60
          ? copy.result.needsImprovement
          : copy.result.critical;

  useEffect(() => {
    const opened: HTMLDetailsElement[] = [];
    const beforePrint = () => {
      for (const detail of document.querySelectorAll<HTMLDetailsElement>(
        "#geo-scan-result details",
      )) {
        if (!detail.open) {
          detail.open = true;
          detail.dataset.printOpened = "true";
          opened.push(detail);
        }
      }
    };
    const afterPrint = () => {
      for (const detail of opened.splice(0)) {
        if (detail.dataset.printOpened === "true") {
          detail.open = false;
          delete detail.dataset.printOpened;
        }
      }
    };
    window.addEventListener("beforeprint", beforePrint);
    window.addEventListener("afterprint", afterPrint);
    return () => {
      window.removeEventListener("beforeprint", beforePrint);
      window.removeEventListener("afterprint", afterPrint);
    };
  }, []);

  return (
    <div id="geo-scan-result" className="gs-result" aria-labelledby="geo-scan-result-title">
      <h3
        id="geo-scan-result-title"
        className="gs-result-title"
        ref={headingRef}
        tabIndex={-1}
      >
        {copy.result.heading}
      </h3>

      {result.score === null ? (
        <div className="gs-ungraded" role="status">
          <h4>
            {result.accessDenied
              ? copy.result.ungradedTitle
              : copy.result.incompleteTitle}
          </h4>
          <p>
            {result.accessDenied
              ? copy.result.ungradedBody
              : copy.result.incompleteBody}
          </p>
        </div>
      ) : (
        <div className="gs-score-card">
          <div className="gs-score-labels">
            <span>{copy.result.scoreLabel}</span>
            <span>{copy.result.gradeLabel}</span>
          </div>
          <div className="gs-score-row">
            <p className="gs-score">
              {formatScanScore(result.score)}
              <span>/100</span>
            </p>
            <p className="gs-grade">{result.grade ?? "—"}</p>
          </div>
          <p className="gs-band">{band}</p>
          <p className="gs-assessed">
            {fill(copy.result.assessed, {
              assessed: result.assessed,
              total: result.total,
            })}
          </p>
        </div>
      )}

      {showBuckets ? (
        <div className="gs-buckets">
          {BUCKETS.map((bucket) => {
            const points = result.buckets[bucket];
            const percent =
              points.max > 0
                ? Math.max(0, Math.min(100, Math.round((points.earned / points.max) * 100)))
                : 0;
            const label = copy.buckets[bucket];
            return (
              <div className="gs-bucket" key={bucket}>
                <div className="gs-bucket-head">
                  <span>{label}</span>
                  <span>
                    {displayPoints(points.earned)}/{displayPoints(points.max)}
                  </span>
                </div>
                <div
                  className="gs-bar"
                  role="progressbar"
                  aria-label={label}
                  aria-valuemin={0}
                  aria-valuemax={points.max}
                  aria-valuenow={points.earned}
                  aria-valuetext={`${displayPoints(points.earned)}/${displayPoints(points.max)}`}
                >
                  <span className={`gs-bar-fill gs-bar-fill--${bucket}`} style={{ width: `${percent}%` }} />
                </div>
              </div>
            );
          })}
        </div>
      ) : null}

      <div className="gs-actions">
        <button type="button" className="btn btn-primary" onClick={() => window.print()}>
          {copy.result.print}
        </button>
        <button type="button" className="btn btn-secondary" onClick={onScanAnother}>
          {copy.result.scanAnother}
        </button>
        <a className="btn btn-secondary" href="#results-call">
          {copy.result.consultation}
        </a>
      </div>

      {result.score !== null || fixes.length ? (
        <section className="gs-fixes-section" aria-labelledby="gs-fixes-title">
          <div className="gs-section-head">
            <h4 id="gs-fixes-title">{copy.result.topFixesTitle}</h4>
            <p>{copy.result.topFixesSubtitle}</p>
          </div>
          {fixes.length ? (
            <ol className="gs-fixes">
              {fixes.map((fix, index) => {
                const explanation = getCheckExplanation(fix.key, locale);
                return (
                  <li className="gs-fix" key={fix.key}>
                    <span className="gs-fix-rank">
                      {fill(copy.result.priority, { n: index + 1 })}
                    </span>
                    <div className="gs-fix-body">
                      <h5>{copy.checks.names[fix.key]}</h5>
                      <p>{explanation.fix[fix.assessment]}</p>
                      <p className="gs-fix-meta">
                        <strong>{fill(copy.result.points, { points: fix.points })}</strong>
                        <span>
                          {fill(copy.result.effort, {
                            effort: copy.effort[fix.effort],
                          })}
                        </span>
                      </p>
                    </div>
                  </li>
                );
              })}
            </ol>
          ) : (
            <p className="gs-no-fixes">{copy.result.noFixes}</p>
          )}
        </section>
      ) : null}

      <section className="gs-all-checks" aria-labelledby="gs-all-checks-title">
        <div className="gs-section-head">
          <h4 id="gs-all-checks-title">{copy.result.allChecksTitle}</h4>
          <p>{copy.result.allChecksSubtitle}</p>
        </div>
        <GeoScanChecks
          checks={result.checks}
          accessDenied={result.accessDenied}
          locale={locale}
        />
      </section>
    </div>
  );
}
