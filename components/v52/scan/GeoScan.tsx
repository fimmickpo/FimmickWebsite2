"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import type { Locale } from "@/lib/i18n";
import { GEO_SCAN_COPY } from "@/lib/v52/geo-scan/copy";
import {
  DEFAULT_INDUSTRY,
  DEFAULT_REGION,
  INDUSTRY_CODES,
} from "@/lib/v52/geo-scan/context";
import { normalizeScanUrl, SCAN_REGIONS } from "@/lib/v52/geo-scan/scan-input";
import type {
  GeoScanResult as GeoScanResultData,
  IndustryCode,
  RegionCode,
} from "@/lib/v52/geo-scan/types";
import { GeoScanResult } from "./GeoScanResult";

function isGeoScanResult(value: unknown): value is GeoScanResultData {
  if (!value || typeof value !== "object") return false;
  const result = value as Partial<GeoScanResultData>;
  return (
    typeof result.requestedUrl === "string" &&
    typeof result.url === "string" &&
    typeof result.domain === "string" &&
    (typeof result.score === "number" || result.score === null) &&
    (typeof result.grade === "string" || result.grade === null) &&
    typeof result.accessDenied === "boolean" &&
    typeof result.assessed === "number" &&
    typeof result.total === "number" &&
    Boolean(result.buckets) &&
    Boolean(result.checks) &&
    Array.isArray(result.fixes)
  );
}

function errorStatusMessage(
  status: number,
  payload: unknown,
  copy: (typeof GEO_SCAN_COPY)[Locale],
): string {
  const code =
    payload &&
    typeof payload === "object" &&
    "error" in payload &&
    typeof (payload as { error?: unknown }).error === "string"
      ? (payload as { error: string }).error
      : "";

  if (status === 400) {
    return code === "INVALID_URL" ? copy.errors.invalidUrl : copy.errors.invalidInput;
  }
  if (status === 422) {
    return code === "SCAN_UNREACHABLE"
      ? copy.errors.unreachable
      : copy.errors.unavailable;
  }
  if (status === 429) return copy.errors.rateLimited;
  if (status === 502) {
    return code === "SCAN_PAGE_UNAVAILABLE"
      ? copy.errors.pageUnavailable
      : copy.errors.unavailable;
  }
  if (status === 503) return copy.errors.unavailable;
  return copy.errors.network;
}

export function GeoScan({ locale }: { locale: Locale }) {
  const copy = GEO_SCAN_COPY[locale];
  const [url, setUrl] = useState("");
  const [industry, setIndustry] = useState<IndustryCode>(DEFAULT_INDUSTRY);
  const [region, setRegion] = useState<RegionCode>(DEFAULT_REGION);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<GeoScanResultData | null>(null);
  const urlRef = useRef<HTMLInputElement>(null);
  const resultHeadingRef = useRef<HTMLHeadingElement>(null);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(
    () => () => {
      abortRef.current?.abort();
      abortRef.current = null;
    },
    [],
  );

  useEffect(() => {
    if (result) resultHeadingRef.current?.focus();
  }, [result]);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (loading) return;

    let normalizedUrl: string;
    try {
      normalizedUrl = normalizeScanUrl(url);
    } catch {
      setResult(null);
      setError(copy.errors.invalidUrl);
      urlRef.current?.focus();
      return;
    }

    setError("");
    setResult(null);
    setLoading(true);
    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const response = await fetch("/api/geo-scan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: normalizedUrl, industry, region }),
        signal: controller.signal,
      });
      let payload: unknown = null;
      try {
        payload = await response.json();
      } catch {}

      if (!response.ok) {
        setError(errorStatusMessage(response.status, payload, copy));
        return;
      }
      if (!isGeoScanResult(payload)) {
        setError(copy.errors.badResponse);
        return;
      }
      setResult(payload);
    } catch (requestError) {
      if (requestError instanceof DOMException && requestError.name === "AbortError") {
        return;
      }
      setError(copy.errors.network);
    } finally {
      if (abortRef.current === controller) {
        abortRef.current = null;
        setLoading(false);
      }
    }
  }

  function scanAnother() {
    if (loading) return;
    setResult(null);
    setError("");
    setUrl("");
    requestAnimationFrame(() => urlRef.current?.focus());
  }

  return (
    <div className="gs-scan">
      <form
        id="geo-scan-form"
        className="gs-form"
        onSubmit={onSubmit}
        noValidate
        aria-busy={loading}
        aria-labelledby="geo-scan-form-title"
      >
        <h3 id="geo-scan-form-title" className="gs-form-title">
          {copy.form.heading}
        </h3>
        <div className="field gs-field">
          <label htmlFor="geo-scan-url">{copy.form.urlLabel}</label>
          <input
            ref={urlRef}
            id="geo-scan-url"
            name="url"
            type="url"
            inputMode="url"
            autoComplete="url"
            placeholder={copy.form.urlPlaceholder}
            maxLength={300}
            required
            value={url}
            onChange={(event) => setUrl(event.target.value)}
            disabled={loading}
            aria-describedby="geo-scan-url-hint geo-scan-status"
          />
          <p id="geo-scan-url-hint" className="gs-hint">
            {copy.form.urlHint}
          </p>
        </div>
        <details className="gs-options">
          <summary>{copy.form.optionsSummary}</summary>
          <div className="gs-options-grid">
            <div className="field">
              <label htmlFor="geo-scan-industry">{copy.form.industryLabel}</label>
              <select
                id="geo-scan-industry"
                name="industry"
                value={industry}
                onChange={(event) => setIndustry(event.target.value as IndustryCode)}
                disabled={loading}
              >
                {INDUSTRY_CODES.map((code) => (
                  <option key={code} value={code}>
                    {copy.industries[code]}
                  </option>
                ))}
              </select>
            </div>
            <div className="field">
              <label htmlFor="geo-scan-region">{copy.form.regionLabel}</label>
              <select
                id="geo-scan-region"
                name="region"
                value={region}
                onChange={(event) => setRegion(event.target.value as RegionCode)}
                disabled={loading}
              >
                {SCAN_REGIONS.map((code) => (
                  <option key={code} value={code}>
                    {copy.regions[code]}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </details>
        <div className="gs-submit-row">
          <button type="submit" className="btn btn-primary btn-lg" disabled={loading}>
            {loading ? copy.form.submitting : copy.form.submit}
          </button>
          <p className="gs-privacy">{copy.form.privacyNote}</p>
        </div>
        <p
          id="geo-scan-status"
          className={`gs-status${error ? " is-error" : ""}`}
          role={error ? "alert" : "status"}
          aria-live="polite"
        >
          {error || (loading ? copy.form.scanningStatus : "")}
        </p>
      </form>
      {result ? (
        <GeoScanResult
          result={result}
          locale={locale}
          headingRef={resultHeadingRef}
          onScanAnother={scanAnother}
        />
      ) : null}
    </div>
  );
}
