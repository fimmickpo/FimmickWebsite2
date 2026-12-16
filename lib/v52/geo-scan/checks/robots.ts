import { AI_CRAWLER_ROLES, evaluateRobotsPolicy } from "../robots-policy";
import type { CheckResult, CollectorAccess } from "../types";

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
