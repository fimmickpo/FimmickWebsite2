import { AI_CRAWLER_ROLES, evaluateRobotsPolicy } from "../robots-policy";
import type { PublicUrlFetch } from "../public-url";
import type { CheckResult, CollectorAccess } from "../types";
import { GEO_SCAN_USER_AGENT } from "../user-agent";

export async function checkRobots(baseUrl: string, fetcher: PublicUrlFetch): Promise<CheckResult> {
  const robotsUrl = new URL("/robots.txt", baseUrl).toString();
  try {
    const response = await fetcher(robotsUrl, {
      signal: AbortSignal.timeout(8000),
      headers: { "User-Agent": GEO_SCAN_USER_AGENT },
    });
    if (!response.ok) {
      const observedAbsence = response.status === 404 || response.status === 410;
      return {
        status: "fail",
        message: "robots_not_found",
        diagnostic: observedAbsence
          ? { collection: "complete" }
          : { collection: "failed", reason: "fetch-failed" },
      };
    }
    return analyzeRobotsTxt(await response.text());
  } catch {
    return {
      status: "fail",
      message: "robots_fetch_error",
      diagnostic: { collection: "failed", reason: "fetch-failed" },
    };
  }
}

export function analyzeRobotsTxt(text: string): CheckResult {
  const collectorAccess: CollectorAccess[] = AI_CRAWLER_ROLES.filter(
    (bot) => bot.role === "search" || bot.role === "training" || bot.role === "user",
  ).map((bot) => ({
    crawler: bot.token,
    role: bot.role === "user" ? "user_triggered" : (bot.role as "search" | "training"),
    policy: evaluateRobotsPolicy(text, bot.token, "/").allowed ? "allowed" : "blocked",
    probe: "not_measured",
  }));

  const policies = AI_CRAWLER_ROLES.filter((bot) => bot.automatic).map((bot) =>
    evaluateRobotsPolicy(text, bot.token, "/"),
  );
  if (policies.some((policy) => !policy.allowed)) {
    return { status: "fail", message: "robots_ai_blocked", collectorAccess };
  }
  if (policies.some((policy) => policy.explicit)) {
    return { status: "pass", message: "robots_ai_allowed", collectorAccess };
  }
  return { status: "warn", message: "robots_no_ai_rules", collectorAccess };
}
