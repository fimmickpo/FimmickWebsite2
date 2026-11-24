"use client";

import { useEffect } from "react";
import { clsFrom, inpFrom, viewportBucket, type RumPayload, type Vitals } from "@/lib/monitoring/rum";
import { track } from "@/lib/analytics";

const ENDPOINT = "/api/rum";
const MAX_ERRORS = 3;

function send(payload: RumPayload) {
  const body = JSON.stringify(payload);
  // text/plain keeps the beacon a simple request; the route parses the JSON itself.
  if (!navigator.sendBeacon?.(ENDPOINT, body)) {
    fetch(ENDPOINT, { method: "POST", body, keepalive: true }).catch(() => {});
  }
}

function observe(type: string, callback: (entries: PerformanceEntry[]) => void, options: Record<string, unknown> = {}) {
  try {
    if (!PerformanceObserver.supportedEntryTypes?.includes(type)) return;
    new PerformanceObserver((list) => callback(list.getEntries())).observe({ type, buffered: true, ...options } as PerformanceObserverInit);
  } catch {
    // An older browser without this entry type: that metric is simply not reported.
  }
}

/**
 * Field monitoring (R11, docs/monitoring.md): measures LCP, INP, CLS, FCP and TTFB for this page view
 * and sends them once, when the page is hidden; reports up to three same-origin script errors. No
 * cookie, ID or query string is sent. The metrics also go to the data layer as `web_vitals`, where Tag
 * Manager handles them under the visitor's consent like any other event.
 */
export function FieldMonitor() {
  useEffect(() => {
    const path = location.pathname;
    const vitals: Vitals = {};
    const shifts: { value: number; startTime: number }[] = [];
    const interactions = new Map<number, number>();

    const nav = performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined;
    if (nav && nav.responseStart > 0) vitals.ttfb = nav.responseStart;
    observe("paint", (entries) => {
      for (const e of entries) if (e.name === "first-contentful-paint") vitals.fcp = e.startTime;
    });
    observe("largest-contentful-paint", (entries) => {
      const last = entries[entries.length - 1];
      if (last) vitals.lcp = last.startTime;
    });
    observe("layout-shift", (entries) => {
      for (const e of entries as unknown as { value: number; startTime: number; hadRecentInput: boolean }[]) if (!e.hadRecentInput) shifts.push({ value: e.value, startTime: e.startTime });
    });
    observe("event", (entries) => {
      for (const e of entries as unknown as { interactionId?: number; duration: number }[]) {
        if (e.interactionId) interactions.set(e.interactionId, Math.max(interactions.get(e.interactionId) ?? 0, e.duration));
      }
    }, { durationThreshold: 40 });

    let sent = false;
    // visibilitychange to hidden is the last reliable moment on mobile; pagehide covers the rest.
    const flush = (event: Event) => {
      if (sent || (event.type === "visibilitychange" && document.visibilityState !== "hidden")) return;
      sent = true;
      if (shifts.length) vitals.cls = clsFrom(shifts);
      else if (vitals.lcp !== undefined) vitals.cls = 0;
      const inp = inpFrom(interactions);
      if (inp !== undefined) vitals.inp = inp;
      if (!Object.keys(vitals).length) return;
      const connection = (navigator as unknown as { connection?: { effectiveType?: string } }).connection?.effectiveType;
      send({ k: "v", p: path, m: vitals, w: viewportBucket(innerWidth), c: connection, n: nav?.type });
      track("web_vitals", { lcp: vitals.lcp && Math.round(vitals.lcp), inp: vitals.inp, cls: vitals.cls, path });
    };

    let errors = 0;
    const onError = (event: ErrorEvent) => {
      if (errors >= MAX_ERRORS) return;
      // Browser extensions and third-party scripts are not ours to fix: report same-origin scripts only.
      if (!event.filename || !event.filename.startsWith(location.origin)) return;
      errors += 1;
      send({ k: "e", p: path, msg: String(event.message || "Error"), src: new URL(event.filename).pathname, line: event.lineno });
    };
    const onRejection = (event: PromiseRejectionEvent) => {
      if (errors >= MAX_ERRORS) return;
      const reason = event.reason as { message?: string; stack?: string } | undefined;
      // Only rejections thrown from the site's own bundles (their stack names this origin).
      if (!reason?.stack?.includes(location.origin)) return;
      errors += 1;
      send({ k: "e", p: path, msg: `Unhandled rejection: ${String(reason.message ?? reason)}` });
    };

    document.addEventListener("visibilitychange", flush);
    addEventListener("pagehide", flush);
    addEventListener("error", onError);
    addEventListener("unhandledrejection", onRejection);
    return () => {
      document.removeEventListener("visibilitychange", flush);
      removeEventListener("pagehide", flush);
      removeEventListener("error", onError);
      removeEventListener("unhandledrejection", onRejection);
    };
  }, []);
  return null;
}
