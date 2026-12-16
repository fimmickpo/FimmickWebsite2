import type { CheckResult } from "../types";

export function analyzeExtractability(html: string): CheckResult {
  const stripped = html
    .replace(/<script[\s\S]*?<\/script>/gi, "")
    .replace(/<style[\s\S]*?<\/style>/gi, "")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  const wordCount = stripped.split(" ").filter((word) => word.length > 2).length;
  if (wordCount >= 200) {
    return { status: "pass", message: "extractability_good", details: `~${wordCount} words` };
  }
  if (wordCount >= 50) {
    return { status: "warn", message: "extractability_low", details: `~${wordCount} words` };
  }
  return { status: "fail", message: "extractability_poor", details: `~${wordCount} words` };
}
