import { afterEach, describe, expect, it, vi } from "vitest";
import { isLimited, limitedInMemory, redisConfig, sharedCount } from "@/lib/rate-limit";

const opts = { windowMs: 600_000, max: 5, scope: "test" };
const env = { UPSTASH_REDIS_REST_URL: "https://redis.example/", UPSTASH_REDIS_REST_TOKEN: "t0ken" };

afterEach(() => vi.unstubAllGlobals());

describe("lead rate limit (R13)", () => {
  it("reads the Upstash or Vercel KV variables, and needs both", () => {
    expect(redisConfig({})).toBeNull();
    expect(redisConfig({ UPSTASH_REDIS_REST_URL: "https://a" })).toBeNull();
    expect(redisConfig(env)).toEqual({ url: "https://redis.example", token: "t0ken" });
    expect(redisConfig({ KV_REST_API_URL: "https://kv", KV_REST_API_TOKEN: "k" })).toEqual({ url: "https://kv", token: "k" });
  });

  it("limits per instance after max hits in the window, then forgets", () => {
    const t = 1_000_000;
    const results = Array.from({ length: 6 }, (_, i) => limitedInMemory("1.2.3.4", { ...opts, scope: "mem" }, t + i));
    expect(results).toEqual([false, false, false, false, false, true]);
    expect(limitedInMemory("1.2.3.4", { ...opts, scope: "mem" }, t + opts.windowMs + 10)).toBe(false);
  });

  it("counts in Redis with INCR and EXPIRE, keyed by a hash of the address", async () => {
    const fetchMock = vi.fn(async () => new Response(JSON.stringify([{ result: 3 }, { result: 1 }]), { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);
    expect(await sharedCount("203.0.113.9", opts, 1_200_000, env)).toBe(3);
    const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("https://redis.example/pipeline");
    expect((init.headers as Record<string, string>).authorization).toBe("Bearer t0ken");
    const commands = JSON.parse(String(init.body));
    expect(commands[0][0]).toBe("INCR");
    expect(commands[1]).toEqual(["EXPIRE", commands[0][1], "660"]);
    expect(commands[0][1]).toMatch(/^rl:test:[0-9a-f]{32}:2$/);
    expect(String(init.body)).not.toContain("203.0.113.9");
  });

  it("uses the shared count when Redis answers", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify([{ result: 6 }, { result: 1 }]))));
    expect(await isLimited("198.51.100.1", { ...opts, scope: "shared" }, 5_000_000, env)).toBe(true);
    vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify([{ result: 2 }, { result: 1 }]))));
    expect(await isLimited("198.51.100.2", { ...opts, scope: "shared" }, 5_000_000, env)).toBe(false);
  });

  it("falls back to the per-instance limit when Redis fails or is not configured", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => { throw new Error("network"); }));
    expect(await sharedCount("x", opts, 0, env)).toBeNull();
    vi.stubGlobal("fetch", vi.fn(async () => new Response("err", { status: 500 })));
    expect(await sharedCount("x", opts, 0, env)).toBeNull();
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    const results = [];
    for (let i = 0; i < 6; i++) results.push(await isLimited("192.0.2.7", { ...opts, scope: "fallback" }, 9_000_000 + i, {}));
    expect(results.at(-1)).toBe(true);
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
