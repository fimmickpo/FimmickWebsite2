import { describe, expect, it } from "vitest";
import {
  AI_CRAWLER_ROLES,
  evaluateRobotsPolicy,
} from "@/lib/v52/geo-scan/robots-policy";

describe("robots path and group semantics", () => {
  it.each([
    ["User-agent: *\nDisallow: /", "/", false],
    ["User-agent: GPTBot\nDisallow: /private", "/", true],
    ["User-agent: GPTBot\nDisallow: /\nAllow: /$", "/", true],
    ["User-agent: GPTBot\nDisallow: /\nAllow: /$", "/private", false],
    ["User-agent: GPTBot\nDisallow: /*.pdf$", "/guide.pdf", false],
    ["User-agent: GPTBot\nDisallow: /*.pdf$", "/guide.pdfx", true],
    ["User-agent: GPTBot\nDisallow: /Private", "/private", true],
    ["User-agent: GPTBot\nDisallow: /x\nAllow: /x", "/x", true],
    ["User-agent: GPTBot\nDisallow: /x\nAllow: /x/public", "/x/public/y", true],
    ["User-agent: *\nDisallow: /\nUser-agent: GPTBot\nDisallow:", "/", true],
    ["Disallow: /\nUser-agent: GPTBot\nAllow: /", "/", true],
    ["USER-AGENT : gPtBoT # comment\nDISALLOW:/", "/", false],
    ["User-agent: GPTBot\nUser-agent: ClaudeBot\nDisallow: /", "/", false],
    ["User-agent: GPTBot\nAllow: /\nUser-agent: GPTBot\nDisallow: /private", "/private", false],
    ["User-agent: GPTBot-News\nDisallow: /", "/", true],
    ["User-agent: GPTBot\nDisallow: /%7Eprivate", "/~private", false],
    ["User-agent: GPTBot\nDisallow: /a%2Fb", "/a/b", true],
    ["User-agent: GPTBot\nDisallow: /魚", "/%E9%AD%9A", false],
    ["User-agent: GPTBot\nDisallow: /file%2A", "/file*", false],
    ["User-agent: GPTBot\nDisallow: /file%24", "/file$", false],
    ["User-agent: *\nDisallow: /", "/robots.txt", true],
    ["User-agent: GPTBot\nAllow: /page\nDisallow: /*.htm", "/page.htm", false],
    ["User-agent: GPTBot\nAllow: /\nDisallow: /$", "/", false],
    ["User-agent: GPTBot\nDisallow: *", "/", false],
    ["User-agent: GPTBot\nDisallow: *.gif$", "/photo.gif", false],
  ] as const)("evaluates %s at %s", (text, path, allowed) => {
    expect(evaluateRobotsPolicy(text, "GPTBot", path).allowed).toBe(allowed);
  });

  it("distinguishes documented crawler roles without assuming enforcement", () => {
    expect(AI_CRAWLER_ROLES.find((bot) => bot.token === "OAI-SearchBot")?.role).toBe("search");
    expect(AI_CRAWLER_ROLES.find((bot) => bot.token === "GPTBot")?.role).toBe("training");
    expect(AI_CRAWLER_ROLES.find((bot) => bot.token === "ChatGPT-User")?.automatic).toBe(false);
    expect(AI_CRAWLER_ROLES.find((bot) => bot.token === "Google-Extended")?.role).toBe("control");
  });
});
