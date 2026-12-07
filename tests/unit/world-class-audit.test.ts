import { describe, expect, it } from "vitest";
import { describeWith, fitDescription } from "@/lib/seo";
import { legalDetail, SUPERSEDED_LEGAL } from "@/lib/v52/pages/legal";
import { cases } from "@/content/cases";
import { t } from "@/lib/i18n";

const strings = (n: unknown, out: string[] = []): string[] => {
  if (typeof n === "string") out.push(n);
  else if (Array.isArray(n)) n.forEach((x) => strings(x, out));
  else if (n && typeof n === "object") ((n as { c?: unknown[] }).c ?? []).forEach((x) => strings(x, out));
  return out;
};

describe("describeWith", () => {
  it("leaves a description that already says enough", () => {
    const long = "Quotes arrive by email, PDF, spreadsheet and chat, and comparing them by hand is slow and misses detail.";
    expect(describeWith(long, "Anything else.")).toBe(long);
  });

  it("adds the page's supporting sentence to a thin one, without a space in Chinese", () => {
    expect(describeWith("住客意見分散。", "每則回覆都由經理批准。")).toBe("住客意見分散。每則回覆都由經理批准。");
    expect(describeWith("Feedback is scattered.", "Every reply is approved by a manager.")).toBe("Feedback is scattered. Every reply is approved by a manager.");
  });

  it("never repeats copy and skips empty support", () => {
    expect(describeWith("Short.", "", "Short.")).toBe("Short.");
  });

  it("gives every zh-Hans case study a description of at least 45 characters", () => {
    for (const c of cases.filter((x) => !x.seoDescription)) {
      const text = fitDescription(describeWith(t(c.problem, "zh-hans"), t(c.outcome, "zh-hans")));
      expect(text.length, c.slug).toBeGreaterThanOrEqual(45);
      expect(text.length, c.slug).toBeLessThanOrEqual(155);
    }
  });
});

describe("legal pages publish no draft markers", () => {
  it("renders the current English policy where the locale's own text is an older draft", () => {
    for (const [locale, ids] of Object.entries(SUPERSEDED_LEGAL)) {
      for (const id of ids ?? []) {
        expect(legalDetail(id, locale as "zh-hant")).toEqual(legalDetail(id, "en"));
      }
    }
  });

  it("no locale's policy body says 待確認", () => {
    for (const locale of ["en", "zh-hant", "zh-hans"] as const) {
      for (const id of ["privacy", "terms", "cookies", "data-deletion"]) {
        const text = strings(legalDetail(id, locale)).join(" ");
        expect(text, `${locale} ${id}`).not.toMatch(/待確認|待确认|pending confirmation/i);
      }
    }
  });
});

describe("language links on Knowledge Hub list pages", () => {
  it("send a page number the other locale does not have to that locale's hub", async () => {
    const { localeSwitchTarget } = await import("@/lib/locale-switch-targets");
    const { knowledgePageCount } = await import("@/lib/resources");
    const en = knowledgePageCount("en");
    const hant = knowledgePageCount("zh-hant");
    expect(hant).toBeGreaterThan(en);
    expect(localeSwitchTarget(`/zh-hant/knowledge-hub/page/${en}`, "en")).toBe(`/en/knowledge-hub/page/${en}`);
    expect(localeSwitchTarget(`/zh-hant/knowledge-hub/page/${en + 1}`, "en")).toBe("/en/knowledge-hub");
    expect(localeSwitchTarget(`/zh-hant/knowledge-hub/page/${hant}`, "zh-hans")).toBe(hant > knowledgePageCount("zh-hans") ? "/zh-hans/knowledge-hub" : `/zh-hans/knowledge-hub/page/${hant}`);
  });
});

describe("post-build language links agree with the rendered ones", () => {
  it("switchHref (scripts/v52/locale-html-artifacts.mjs) matches localeSwitchTarget on every list page", async () => {
    const { switchHref } = await import("../../scripts/v52/locale-html-artifacts.mjs");
    const { localeSwitchTarget } = await import("@/lib/locale-switch-targets");
    const { knowledgePageCount } = await import("@/lib/resources");
    for (const from of ["en", "zh-hant", "zh-hans"] as const) {
      for (let n = 2; n <= knowledgePageCount(from); n += 1) {
        for (const code of ["en", "zh-hant", "zh-hans"] as const) {
          expect(switchHref(code, `/knowledge-hub/page/${n}`), `${from} ${n} → ${code}`).toBe(localeSwitchTarget(`/${from}/knowledge-hub/page/${n}`, code));
        }
      }
    }
  });
});

describe("zh-Hant privacy and data-deletion follow the current English policy", () => {
  type N = string | { el?: string; href?: string; c?: N[] } | N[];
  const shape = (n: N): unknown =>
    typeof n === "string" ? "text" : Array.isArray(n) ? n.map(shape) : { el: n.el, href: n.href?.replace(/^\/(en|zh-hant)\//, "/~/"), c: (n.c ?? []).map(shape) };
  for (const id of ["privacy", "data-deletion"]) {
    it(`${id}: same elements and links as the English body, in Traditional Chinese`, () => {
      const hant = legalDetail(id, "zh-hant") as unknown as N;
      expect(shape(hant)).toEqual(shape(legalDetail(id, "en") as unknown as N));
      const text = strings(hant).join("");
      expect(text).toMatch(/30 日/);
      expect(text).toMatch(/新加坡/);
      expect(text).not.toMatch(/待確認|尚未確認/);
    });
  }
});

describe("/llms.txt lists the case-study pages", () => {
  it("names every case study with the title and description its page publishes", async () => {
    const { GET } = await import("@/app/llms.txt/route");
    const { pageMetadata } = await import("@/lib/seo");
    const body = await (await GET(new Request("https://www.fimmick.com/llms.txt", { headers: { host: "www.fimmick.com", "x-forwarded-proto": "https" } }))).text();
    const section = body.slice(body.indexOf("### Case studies"), body.indexOf("## Proof and learning"));
    expect([...section.matchAll(/^- \[/gm)].length).toBe(cases.length);
    for (const c of cases) {
      const meta = pageMetadata({ locale: "en", path: `/case-studies/${c.slug}`, title: t(c.seoTitle ?? c.title, "en"), description: c.seoDescription ? t(c.seoDescription, "en") : describeWith(t(c.problem, "en"), t(c.outcome, "en")) });
      expect(section).toContain(`- [${t(c.seoTitle ?? c.title, "en")}](https://www.fimmick.com/en/case-studies/${c.slug}): ${meta.description}`);
    }
  });
});
