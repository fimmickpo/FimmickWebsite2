import type { PublicUrlFetch } from "../public-url";
import type { CheckResult } from "../types";
import { GEO_SCAN_USER_AGENT } from "../user-agent";

export async function checkLlmsTxt(
  baseUrl: string,
  fetcher: PublicUrlFetch,
): Promise<CheckResult> {
  const url = new URL("/llms.txt", baseUrl).toString();
  try {
    const response = await fetcher(url, {
      signal: AbortSignal.timeout(8000),
      headers: { "User-Agent": GEO_SCAN_USER_AGENT },
    });
    if (!response.ok) {
      if (response.status === 404 || response.status === 410) {
        return { status: "fail", message: "llms_txt_missing" };
      }
      return {
        status: "fail",
        message: "llms_txt_fetch_error",
        diagnostic: { collection: "failed", reason: "fetch-failed" },
      };
    }
    return analyzeLlmsTxt(await response.text());
  } catch {
    return {
      status: "fail",
      message: "llms_txt_fetch_error",
      diagnostic: { collection: "failed", reason: "fetch-failed" },
    };
  }
}

export function analyzeLlmsTxt(text: string): CheckResult {
  if (text.trim().length === 0) return { status: "warn", message: "llms_txt_empty" };
  return { status: "pass", message: "llms_txt_found" };
}
