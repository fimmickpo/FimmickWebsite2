export const AI_CRAWLER_ROLES = [
  { token: "OAI-SearchBot", role: "search", automatic: true },
  { token: "GPTBot", role: "training", automatic: true },
  { token: "ChatGPT-User", role: "user", automatic: false },
  { token: "Claude-SearchBot", role: "search", automatic: true },
  { token: "ClaudeBot", role: "training", automatic: true },
  { token: "Claude-User", role: "user", automatic: false },
  { token: "PerplexityBot", role: "search", automatic: true },
  { token: "Perplexity-User", role: "user", automatic: false },
  { token: "Google-Extended", role: "control", automatic: true },
  { token: "anthropic-ai", role: "legacy", automatic: true },
] as const;

export const SITE_AI_ALLOWED_AGENTS = AI_CRAWLER_ROLES.filter(
  (bot) => bot.role === "search" || bot.role === "user",
).map((bot) => bot.token);

type Rule = { allow: boolean; pattern: string };
type Group = { agents: string[]; rules: Rule[]; startedRules: boolean };

function normalizeOctets(value: string): string {
  return Array.from(value)
    .map((char) => (char.codePointAt(0)! > 127 ? encodeURIComponent(char) : char))
    .join("")
    .replace(/%[\da-f]{2}/gi, (escape) => {
      const char = String.fromCharCode(parseInt(escape.slice(1), 16));
      return /[a-z\d._~-]/i.test(char) ? char : escape.toUpperCase();
    });
}

function parseGroups(text: string): Group[] {
  const groups: Group[] = [];
  let current: Group | undefined;
  for (const raw of text.replace(/^\uFEFF/, "").split(/\r?\n|\r/)) {
    const line = raw.split("#", 1)[0]?.trim() ?? "";
    const colon = line.indexOf(":");
    if (colon < 0) continue;
    const field = line.slice(0, colon).trim().toLowerCase();
    const value = line.slice(colon + 1).trim();
    if (field === "user-agent") {
      if (!current || current.startedRules) {
        current = { agents: [], rules: [], startedRules: false };
        groups.push(current);
      }
      if (value === "*" || /^[a-z_-]+$/i.test(value)) {
        current.agents.push(value.toLowerCase());
      }
    } else if (current && (field === "allow" || field === "disallow")) {
      current.startedRules = true;
      if (value.startsWith("/") || value.startsWith("*")) {
        current.rules.push({ allow: field === "allow", pattern: normalizeOctets(value) });
      }
    }
  }
  return groups;
}

function matches(pattern: string, path: string): boolean {
  const anchored = pattern.endsWith("$");
  const glob = anchored ? pattern.slice(0, -1) : `${pattern}*`;
  let patternIndex = 0;
  let pathIndex = 0;
  let star = -1;
  let checkpoint = 0;
  while (pathIndex < path.length) {
    if (glob[patternIndex] === "*") {
      star = patternIndex++;
      checkpoint = pathIndex;
    } else if (glob[patternIndex] === path[pathIndex]) {
      patternIndex++;
      pathIndex++;
    } else if (star >= 0) {
      patternIndex = star + 1;
      pathIndex = ++checkpoint;
    } else {
      return false;
    }
  }
  while (glob[patternIndex] === "*") patternIndex++;
  return patternIndex === glob.length;
}

export function evaluateRobotsPolicy(text: string, agent: string, path = "/") {
  const groups = parseGroups(text);
  const specific = groups.filter((group) => group.agents.includes(agent.toLowerCase()));
  const selected = specific.length
    ? specific
    : groups.filter((group) => group.agents.includes("*"));
  const target = normalizeOctets(path).replace(/\*/g, "%2A").replace(/\$/g, "%24");
  if (target === "/robots.txt") {
    return { allowed: true, explicit: specific.length > 0, source: "implicit" as const };
  }
  let specificity = -1;
  let allowed = true;
  for (const rule of selected.flatMap((group) => group.rules)) {
    if (!matches(rule.pattern, target)) continue;
    const octets = rule.pattern.replace(/%[\dA-F]{2}/g, "_").length;
    if (octets > specificity || (octets === specificity && rule.allow)) {
      specificity = octets;
      allowed = rule.allow;
    }
  }
  return {
    allowed,
    explicit: specific.length > 0,
    source: specific.length ? ("agent" as const) : selected.length ? ("wildcard" as const) : ("none" as const),
  };
}
