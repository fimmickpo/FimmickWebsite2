/**
 * Rate limit for the lead forms (R13). With an Upstash Redis store configured
 * (UPSTASH_REDIS_REST_URL + UPSTASH_REDIS_REST_TOKEN, or the KV_REST_API_URL + KV_REST_API_TOKEN pair that
 * Vercel's Upstash integration creates) the count is shared by every server instance: one fixed window
 * per client in Redis, through its REST API (plain fetch, no SDK). Without one, or when Redis does not
 * answer in time, the per-instance limit applies, so a store outage never blocks a request and never
 * removes the limit. The Redis key holds a SHA-256 of the client address, never the address itself.
 */

export type LimitOptions = { windowMs: number; max: number; scope: string };

/** Per-instance fallback: a sliding window in memory. It slows one client down on one instance. */
const recent = new Map<string, number[]>();
export function limitedInMemory(key: string, { windowMs, max, scope }: LimitOptions, now = Date.now()) {
  const id = `${scope}:${key}`;
  const hits = (recent.get(id) ?? []).filter((t) => now - t < windowMs);
  hits.push(now);
  recent.set(id, hits);
  if (recent.size > 5000) {
    for (const [k, v] of recent) if (v.every((t) => now - t >= windowMs)) recent.delete(k);
  }
  return hits.length > max;
}

export function redisConfig(env: Record<string, string | undefined> = process.env) {
  const url = env.UPSTASH_REDIS_REST_URL || env.KV_REST_API_URL;
  const token = env.UPSTASH_REDIS_REST_TOKEN || env.KV_REST_API_TOKEN;
  return url && token ? { url: url.replace(/\/+$/, ""), token } : null;
}

async function sha256(text: string) {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, "0")).join("");
}

/** The shared count for this window, or null when Redis is not configured or does not answer. */
export async function sharedCount(key: string, { windowMs, scope }: LimitOptions, now = Date.now(), env: Record<string, string | undefined> = process.env, timeoutMs = 800): Promise<number | null> {
  const redis = redisConfig(env);
  if (!redis) return null;
  const windowIndex = Math.floor(now / windowMs);
  const redisKey = `rl:${scope}:${(await sha256(key)).slice(0, 32)}:${windowIndex}`;
  try {
    const response = await fetch(`${redis.url}/pipeline`, {
      method: "POST",
      headers: { authorization: `Bearer ${redis.token}`, "content-type": "application/json" },
      body: JSON.stringify([["INCR", redisKey], ["EXPIRE", redisKey, String(Math.ceil(windowMs / 1000) + 60)]]),
      signal: AbortSignal.timeout(timeoutMs),
      cache: "no-store",
    });
    if (!response.ok) return null;
    const results = (await response.json()) as { result?: unknown; error?: string }[];
    const count = results?.[0]?.result;
    return typeof count === "number" ? count : null;
  } catch {
    return null;
  }
}

/** True when this client has gone over the limit: the shared count when available, else this instance's. */
export async function isLimited(key: string, options: LimitOptions, now = Date.now(), env: Record<string, string | undefined> = process.env): Promise<boolean> {
  const local = limitedInMemory(key, options, now);
  const shared = await sharedCount(key, options, now, env);
  if (shared === null) return local;
  return shared > options.max;
}
