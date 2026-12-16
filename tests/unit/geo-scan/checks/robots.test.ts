import { describe, expect, it } from "vitest";
import { analyzeRobotsTxt } from "@/lib/v52/geo-scan/checks/robots";

describe("analyzeRobotsTxt", () => {
  it("passes when an automatic AI crawler is explicitly allowed", () => {
    const result = analyzeRobotsTxt("User-agent: GPTBot\nAllow: /\n");
    expect(result).toMatchObject({ status: "pass", message: "robots_ai_allowed" });
    expect(result.collectorAccess).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ crawler: "GPTBot", policy: "allowed", probe: "not_measured" }),
        expect.objectContaining({
          crawler: "ChatGPT-User",
          role: "user_triggered",
          policy: "allowed",
          probe: "not_measured",
        }),
      ]),
    );
  });

  it("fails when an automatic AI crawler is disallowed at the root", () => {
    expect(analyzeRobotsTxt("User-agent: GPTBot\nDisallow: /\n")).toMatchObject({
      status: "fail",
      message: "robots_ai_blocked",
    });
    expect(analyzeRobotsTxt("User-agent: *\nDisallow: /\n")).toMatchObject({
      status: "fail",
      message: "robots_ai_blocked",
    });
  });

  it("distinguishes private subpaths, generic wildcard rules and user-triggered bots", () => {
    expect(analyzeRobotsTxt("User-agent: GPTBot\nDisallow: /private\n")).toMatchObject({
      status: "pass",
      message: "robots_ai_allowed",
    });
    expect(analyzeRobotsTxt("User-agent: *\nAllow: /\n")).toMatchObject({
      status: "warn",
      message: "robots_no_ai_rules",
    });
    expect(analyzeRobotsTxt("User-agent: ChatGPT-User\nDisallow: /\n")).toMatchObject({
      status: "warn",
      message: "robots_no_ai_rules",
    });
  });
});
