import type { PublicUrlFetch } from "../public-url";
import type { CheckResult } from "../types";
import { GEO_SCAN_USER_AGENT } from "../user-agent";

const AI_ENDPOINTS = [
  "/.well-known/mcp.json",
  "/.well-known/ai.json",
  "/.well-known/openai.json",
  "/ai-plugin.json",
];
const AI_META_RE =
  /<(?:link[^>]+rel=["'](?:mcp|ai-plugin)["']|meta[^>]+name=["']ai[:\w])/i;

export async function checkMcpCard(
  baseUrl: string,
  html: string,
  fetcher: PublicUrlFetch,
): Promise<CheckResult> {
  const signal = AbortSignal.timeout(6000);
  let fetchFailures = 0;
  for (const path of AI_ENDPOINTS) {
    try {
      const response = await fetcher(new URL(path, baseUrl).toString(), {
        headers: { "User-Agent": GEO_SCAN_USER_AGENT },
        signal,
      });
      if (response.ok) {
        return { status: "pass", message: "mcp_card_found", details: path };
      }
    } catch {
      fetchFailures += 1;
    }
  }

  if (AI_META_RE.test(html)) {
    return {
      status: "warn",
      message: "mcp_card_meta_only",
      ...(fetchFailures
        ? { diagnostic: { collection: "partial" as const, reason: "fetch-failed" as const } }
        : {}),
    };
  }
  if (fetchFailures === AI_ENDPOINTS.length) {
    return {
      status: "fail",
      message: "mcp_card_missing",
      diagnostic: { collection: "failed", reason: "fetch-failed" },
    };
  }
  if (fetchFailures > 0) {
    return {
      status: "fail",
      message: "mcp_card_missing",
      diagnostic: { collection: "partial", reason: "fetch-failed" },
    };
  }
  return { status: "fail", message: "mcp_card_missing" };
}
