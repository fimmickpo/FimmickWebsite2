import type { RegionCode } from "./types";

const IPV4 = /^(?:\d{1,3}\.){3}\d{1,3}$/;
const TLD = /^(?:[a-z]{2,63}|xn--[a-z0-9-]{1,59})$/i;

export const SCAN_REGIONS = [
  "HK",
  "TW",
  "SG",
  "JP",
  "KR",
  "US",
  "UK",
  "EU",
  "AU",
  "CA",
  "global",
] as const satisfies readonly RegionCode[];

export function readScanRegion(value: unknown): RegionCode | null {
  return SCAN_REGIONS.find((region) => region === value) ?? null;
}

export function normalizeScanUrl(value: string): string {
  const input = value.trim();
  if (!input) throw new Error("empty_url");
  const hasScheme = /^[a-z][a-z\d+.-]*:/i.test(input);
  const url = new URL(hasScheme ? input : `https://${input}`);
  if (!["http:", "https:"].includes(url.protocol)) throw new Error("invalid_protocol");
  if (url.username || url.password) throw new Error("invalid_credentials");
  const host = url.hostname.replace(/\.$/, "");
  if (
    (!host.includes(".") && !host.startsWith("[")) ||
    /(^|\.)(localhost|local|internal)$/i.test(host)
  ) {
    throw new Error("invalid_hostname");
  }
  return url.href;
}

export function isScannableHost(hostname: string): boolean {
  if (IPV4.test(hostname) || hostname.startsWith("[")) return true;
  const labels = (hostname.endsWith(".") ? hostname.slice(0, -1) : hostname).split(".");
  return labels.length >= 2 && labels.every(Boolean) && TLD.test(labels[labels.length - 1] ?? "");
}
