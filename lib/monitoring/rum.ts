/**
 * Field monitoring (R11) without a third-party SDK: the browser measures Core Web Vitals with the
 * standard Performance APIs and reports them, and same-origin script errors, to POST /api/rum, which
 * writes one JSON line per report to the server log (Vercel runtime logs). Nothing identifies the
 * visitor: no cookie, no ID, no query string, no user agent; the path, the metrics, a viewport bucket
 * and the connection type only. See docs/monitoring.md.
 */

export type Vitals = { lcp?: number; inp?: number; cls?: number; fcp?: number; ttfb?: number };

export type RumVitals = { k: "v"; p: string; m: Vitals; w: "s" | "m" | "l"; c?: string; n?: string };
export type RumError = { k: "e"; p: string; msg: string; src?: string; line?: number };
export type RumPayload = RumVitals | RumError;

/** CLS: the largest session window of layout shifts (gap under 1 s, window under 5 s), per web.dev. */
export function clsFrom(shifts: { value: number; startTime: number }[]): number {
  let max = 0;
  let sum = 0;
  let first = 0;
  let last = 0;
  for (const s of shifts) {
    if (sum && (s.startTime - last >= 1000 || s.startTime - first >= 5000)) {
      sum = 0;
    }
    if (!sum) first = s.startTime;
    sum += s.value;
    last = s.startTime;
    max = Math.max(max, sum);
  }
  return Math.round(max * 1000) / 1000;
}

/** INP estimate: per interaction its longest event, then the worst one, ignoring one in every 50. */
export function inpFrom(byInteraction: Map<number, number>): number | undefined {
  const durations = [...byInteraction.values()].sort((a, b) => b - a);
  if (!durations.length) return undefined;
  return Math.round(durations[Math.min(durations.length - 1, Math.floor(durations.length / 50))]);
}

export const viewportBucket = (width: number): RumVitals["w"] => (width < 600 ? "s" : width < 1024 ? "m" : "l");

const PATH = /^\/(?:en|zh-hant|zh-hans)(?:\/[a-z0-9._~%-]+)*\/?$/i;
const LIMITS: Record<keyof Vitals, number> = { lcp: 60_000, inp: 60_000, cls: 100, fcp: 60_000, ttfb: 60_000 };
const CONNECTIONS = new Set(["slow-2g", "2g", "3g", "4g"]);
const NAVIGATIONS = new Set(["navigate", "reload", "back_forward", "prerender"]);

const text = (value: unknown, max: number) => (typeof value === "string" ? value.replace(/[\u0000-\u001f]/g, " ").slice(0, max) : "");

/** What the server accepts: a strict shape, short strings, finite metrics in range; anything else is dropped. */
export function parseRum(body: unknown): RumPayload | null {
  if (!body || typeof body !== "object") return null;
  const b = body as Record<string, unknown>;
  const path = text(b.p, 160);
  if (!PATH.test(path)) return null;
  if (b.k === "v") {
    const m = (b.m ?? {}) as Record<string, unknown>;
    const metrics: Vitals = {};
    for (const key of Object.keys(LIMITS) as (keyof Vitals)[]) {
      const value = m[key];
      if (typeof value === "number" && Number.isFinite(value) && value >= 0 && value <= LIMITS[key]) metrics[key] = key === "cls" ? Math.round(value * 1000) / 1000 : Math.round(value);
    }
    if (!Object.keys(metrics).length || !["s", "m", "l"].includes(b.w as string)) return null;
    const out: RumVitals = { k: "v", p: path, m: metrics, w: b.w as RumVitals["w"] };
    if (CONNECTIONS.has(b.c as string)) out.c = b.c as string;
    if (NAVIGATIONS.has(b.n as string)) out.n = b.n as string;
    return out;
  }
  if (b.k === "e") {
    const msg = text(b.msg, 200).trim();
    if (!msg) return null;
    const out: RumError = { k: "e", p: path, msg };
    const src = text(b.src, 160);
    if (/^\/[\w./~%-]*$/.test(src)) out.src = src; // a same-origin path only
    if (typeof b.line === "number" && Number.isInteger(b.line) && b.line >= 0 && b.line < 1e7) out.line = b.line;
    return out;
  }
  return null;
}
