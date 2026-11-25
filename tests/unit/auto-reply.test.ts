import { afterEach, describe, expect, it, vi } from "vitest";
import { NEW_AUTO_REPLY_COPY_FOR_APPROVAL, autoReplyConfig, autoReplyMessage, sendAutoReply } from "@/lib/auto-reply";
import { scanText } from "../../scripts/brand/archive-guideline-scan.mjs";

const env = { RESEND_API_KEY: "re_test", LEAD_REPLY_FROM: "FIMMICK <hello@mail.example.com>" };

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe("lead acknowledgement email", () => {
  it("needs both the API key and a sender", () => {
    expect(autoReplyConfig({})).toBeNull();
    expect(autoReplyConfig({ RESEND_API_KEY: "x" })).toBeNull();
    expect(autoReplyConfig(env)).toEqual({ key: "re_test", from: env.LEAD_REPLY_FROM, replyTo: "business@fimmick.com" });
    expect(autoReplyConfig({ ...env, LEAD_REPLY_TO: "sales@example.com" })?.replyTo).toBe("sales@example.com");
  });

  it("writes a fixed message in the page language, plain text, on-brand", () => {
    const en = autoReplyMessage("a@b.co", "en", "F <f@x.co>", "r@x.co");
    expect(en).toMatchObject({ to: ["a@b.co"], reply_to: "r@x.co", subject: "FIMMICK: we have received your request" });
    expect(autoReplyMessage("a@b.co", "zh-hans", "F", "r").text).toContain("我们已收到您的要求");
    for (const t of Object.values(NEW_AUTO_REPLY_COPY_FOR_APPROVAL)) {
      expect(scanText(t.en, "en").filter((f) => f.severity === "fix")).toEqual([]);
      expect(scanText(t["zh-hant"], "zh").filter((f) => f.severity === "fix" || f.rule === "ni")).toEqual([]);
    }
  });

  it("sends through Resend and never throws", async () => {
    const fetchMock = vi.fn(async () => new Response("{}", { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);
    expect(await sendAutoReply("p@example.com", "zh-hant", env)).toBe("sent");
    const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("https://api.resend.com/emails");
    expect((init.headers as Record<string, string>).authorization).toBe("Bearer re_test");
    expect(JSON.parse(String(init.body)).to).toEqual(["p@example.com"]);
    vi.stubGlobal("fetch", vi.fn(async () => { throw new Error("down"); }));
    expect(await sendAutoReply("p@example.com", "en", env)).toBe("failed");
    expect(await sendAutoReply("p@example.com", "en", {})).toBe("skipped");
  });

  it("replies only to a delivered request, with nothing from the form in it", async () => {
    vi.stubEnv("LEAD_WEBHOOK_URL", "https://crm.example.com/hook");
    vi.stubEnv("RESEND_API_KEY", "re_test");
    vi.stubEnv("LEAD_REPLY_FROM", "FIMMICK <hello@mail.example.com>");
    const calls: { url: string; body: string }[] = [];
    let webhookOk = true;
    vi.stubGlobal("fetch", vi.fn(async (url: string, init: RequestInit) => {
      calls.push({ url, body: String(init.body) });
      return new Response("{}", { status: url.includes("crm") && !webhookOk ? 500 : 200 });
    }));
    const { POST } = await import("@/app/api/contact/route");
    const send = (ip: string, name: string) =>
      POST(new Request("https://www.fimmick.com/api/contact", {
        method: "POST",
        headers: { "content-type": "application/json", accept: "application/json", "x-real-ip": ip },
        body: JSON.stringify({ locale: "en", name, email: "visitor@example.com", company: "Example Co", consent_contact: "on" }),
      }));
    const ok = await send("192.0.2.200", "Click http://spam.example now");
    expect(ok.status).toBe(200);
    const mail = calls.find((c) => c.url.includes("resend"));
    expect(mail).toBeDefined();
    expect(mail!.body).not.toContain("spam.example");
    expect(mail!.body).not.toContain("Example Co");
    calls.length = 0;
    webhookOk = false;
    const failed = await send("192.0.2.201", "Person");
    expect(failed.status).toBe(502);
    expect(calls.some((c) => c.url.includes("resend"))).toBe(false);
  });
});
