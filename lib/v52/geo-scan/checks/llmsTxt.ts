import type { CheckResult } from "../types";

export function analyzeLlmsTxt(text: string): CheckResult {
  if (text.trim().length === 0) return { status: "warn", message: "llms_txt_empty" };
  return { status: "pass", message: "llms_txt_found" };
}
