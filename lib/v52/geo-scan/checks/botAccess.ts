import type { PublicUrlFetch } from "../public-url";
import type { CheckResult, CollectorAccess } from "../types";

const BOTS = [
  {
    name: "GPTBot",
    ua: "Mozilla/5.0 (compatible; GPTBot/1.3; +https://openai.com/gptbot)",
  },
  {
    name: "ClaudeBot",
    ua: "Mozilla/5.0 (compatible; ClaudeBot/1.0; +https://anthropic.com/)",
  },
  {
    name: "PerplexityBot",
    ua: "Mozilla/5.0 (compatible; PerplexityBot/1.0; +https://perplexity.ai/)",
  },
];

export async function checkBotAccess(
  url: string,
  fetcher: PublicUrlFetch,
): Promise<CheckResult> {
  const results = await Promise.allSettled(
    BOTS.map((bot) =>
      fetcher(url, {
        headers: { "User-Agent": bot.ua },
        redirect: "follow",
        signal: AbortSignal.timeout(8000),
      }),
    ),
  );

  const outcomes = results.map((result, index) => ({
    bot: BOTS[index].name,
    accessible: result.status === "fulfilled" && result.value.ok,
  }));
  const blocked = outcomes.filter((outcome) => !outcome.accessible);
  const collectorAccess: CollectorAccess[] = outcomes.map((outcome, index) => ({
    crawler: outcome.bot,
    role: outcome.bot === "PerplexityBot" ? "search" : "training",
    policy: "unknown",
    probe:
      results[index].status === "rejected"
        ? "not_measured"
        : outcome.accessible
          ? "reachable"
          : "unreachable",
  }));
  const rejected = results.filter((result) => result.status === "rejected").length;
  const diagnostic: CheckResult["diagnostic"] = rejected
    ? {
        collection: rejected === BOTS.length ? "failed" : "partial",
        reason: "fetch-failed",
      }
    : undefined;

  if (blocked.length === 0) {
    return { status: "pass", message: "bots_all_accessible", collectorAccess };
  }
  if (blocked.length === BOTS.length) {
    return {
      status: "fail",
      message: "bots_all_blocked",
      details: blocked.map((bot) => bot.bot).join(", "),
      collectorAccess,
      ...(diagnostic ? { diagnostic } : {}),
    };
  }
  return {
    status: "warn",
    message: "bots_partially_blocked",
    details: blocked.map((bot) => bot.bot).join(", "),
    collectorAccess,
    ...(diagnostic ? { diagnostic } : {}),
  };
}
