import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { checkCanonical } from "@/lib/v52/geo-scan/checks/canonical";
import { checkContentFreshness } from "@/lib/v52/geo-scan/checks/contentFreshness";
import { checkEntitySignals } from "@/lib/v52/geo-scan/checks/entitySignals";
import { checkFaqDetection } from "@/lib/v52/geo-scan/checks/faqDetection";
import { checkHeadingStructure } from "@/lib/v52/geo-scan/checks/headingStructure";
import { checkInternalLinks } from "@/lib/v52/geo-scan/checks/internalLinks";
import { checkMetaDescription } from "@/lib/v52/geo-scan/checks/metaDescription";
import { checkServerText } from "@/lib/v52/geo-scan/checks/serverText";

const BASE = "https://example.com";
const jsonLd = (data: unknown) =>
  `<script type="application/ld+json">${JSON.stringify(data)}</script>`;
const words = (count: number, word = "signal") => Array(count).fill(word).join(" ");

describe("meta description", () => {
  const description = "A detailed guide to AI search visibility covering public content signals and fixes.";

  it("passes descriptions in the 50-160 character target range", () => {
    const result = checkMetaDescription(
      `<meta name="description" content="${description}">`,
      BASE,
    );
    expect(result).toEqual({ status: "pass", message: "meta_desc_good", details: `${description.length} chars` });
  });

  it("warns on a short description and fails when missing", () => {
    expect(
      checkMetaDescription('<meta name="description" content="Hi">', BASE),
    ).toEqual({ status: "warn", message: "meta_desc_length", details: "2 chars (target 50–160)" });
    expect(checkMetaDescription("<html><body></body></html>", BASE)).toEqual({
      status: "fail",
      message: "meta_desc_missing",
    });
  });

  it("reads content before name as well", () => {
    expect(
      checkMetaDescription(`<meta content="${description}" name="description">`, BASE).status,
    ).toBe("pass");
  });
});

describe("heading structure", () => {
  it("passes one H1 with at least two H2 sections", () => {
    const html = "<h1>Guide</h1><h2>One</h2><h2>Two</h2>";
    expect(checkHeadingStructure(html, BASE)).toEqual({
      status: "pass",
      message: "headings_good",
      details: "H1:1 H2:2",
    });
  });

  it("fails without an H1 and warns on shallow structure", () => {
    expect(checkHeadingStructure("<h2>Section</h2>", BASE)).toEqual({
      status: "fail",
      message: "headings_missing",
    });
    expect(checkHeadingStructure("<h1>Guide</h1><h2>One</h2>", BASE)).toEqual({
      status: "warn",
      message: "headings_shallow",
      details: "H1:1 H2:1",
    });
  });
});

describe("FAQ detection", () => {
  const faq = (count: number) =>
    jsonLd({
      "@type": "FAQPage",
      mainEntity: Array.from({ length: count }, (_, index) => ({
        "@type": "Question",
        name: `Question ${index}`,
      })),
    });

  it("passes three or more FAQ schema entries", () => {
    expect(checkFaqDetection(faq(3), BASE)).toEqual({
      status: "pass",
      message: "faq_schema_found",
      details: "3 Q&As",
    });
  });

  it("warns on sparse schema and content-only FAQ patterns", () => {
    expect(checkFaqDetection(faq(2), BASE)).toEqual({
      status: "warn",
      message: "faq_schema_found",
      details: "2 Q&As (target ≥3)",
    });
    expect(checkFaqDetection("<dl><dt>Question</dt><dd>Answer</dd></dl>", BASE)).toEqual({
      status: "warn",
      message: "faq_content_only",
    });
  });

  it("fails without FAQ content or schema", () => {
    expect(checkFaqDetection("<html><body><p>Plain page</p></body></html>", BASE)).toEqual({
      status: "fail",
      message: "faq_missing",
    });
  });
});

describe("canonical", () => {
  it("passes a self-origin canonical and warns on an external or relative canonical", () => {
    expect(
      checkCanonical('<link rel="canonical" href="https://example.com/guide">', BASE),
    ).toEqual({
      status: "pass",
      message: "canonical_good",
      details: "https://example.com/guide",
    });
    expect(
      checkCanonical('<link rel="canonical" href="https://other.example/guide">', BASE),
    ).toEqual({
      status: "warn",
      message: "canonical_external",
      details: "https://other.example/guide",
    });
    expect(checkCanonical('<link rel="canonical" href="/guide">', BASE)).toEqual({
      status: "warn",
      message: "canonical_external",
      details: "/guide",
    });
  });

  it("fails when canonical is missing", () => {
    expect(checkCanonical("<html><head></head></html>", BASE)).toEqual({
      status: "fail",
      message: "canonical_missing",
    });
  });
});

describe("server-rendered text", () => {
  it("passes 500+ words, warns at 100-499 and fails below 100", () => {
    expect(checkServerText(`<p>${words(500)}</p>`, BASE)).toEqual({
      status: "pass",
      message: "server_text_good",
      details: "500 words",
    });
    expect(checkServerText(`<p>${words(120)}</p>`, BASE)).toEqual({
      status: "warn",
      message: "server_text_low",
      details: "120 words",
    });
    expect(checkServerText("<p>Hello world.</p>", BASE)).toEqual({
      status: "fail",
      message: "server_text_poor",
      details: "2 words",
    });
  });

  it("does not count script or style text", () => {
    const html = `<script>${words(600)}</script><style>${words(600)}</style><p>hello world</p>`;
    expect(checkServerText(html, BASE).status).toBe("fail");
  });
});

describe("internal links", () => {
  it("passes 10 or more, warns at 3-9 and fails below 3", () => {
    const links = (count: number) => Array.from({ length: count }, (_, index) => `<a href="/p/${index}">Link</a>`).join("");
    expect(checkInternalLinks(links(10), BASE)).toEqual({
      status: "pass",
      message: "internal_links_good",
      details: "10 links",
    });
    expect(checkInternalLinks(links(3), BASE)).toEqual({
      status: "warn",
      message: "internal_links_few",
      details: "3 links",
    });
    expect(checkInternalLinks(links(2), BASE)).toEqual({
      status: "fail",
      message: "internal_links_poor",
      details: "2 links",
    });
  });

  it("counts same-origin absolute links and ignores external or protocol-relative links", () => {
    const html = [
      '<a href="https://example.com/a">A</a>',
      '<a href="https://other.example/b">B</a>',
      '<a href="//example.com/c">C</a>',
      '<a href="/d">D</a>',
    ].join("");
    expect(checkInternalLinks(html, BASE).details).toBe("2 links");
  });
});

describe("entity signals", () => {
  it("passes recognized organization schema", () => {
    expect(checkEntitySignals(jsonLd({ "@type": "Organization", name: "Example" }), BASE)).toEqual({
      status: "pass",
      message: "entity_schema_found",
      details: "Organization",
    });
  });

  it("warns on meta-only entity hints", () => {
    expect(checkEntitySignals('<meta property="og:site_name" content="Example">', BASE)).toEqual({
      status: "warn",
      message: "entity_signals_only",
    });
    expect(checkEntitySignals('<meta name="author" content="Example">', BASE).status).toBe("warn");
  });

  it("fails without entity schema or hints", () => {
    expect(checkEntitySignals("<p>Plain page</p>", BASE)).toEqual({
      status: "fail",
      message: "entity_missing",
    });
  });
});

describe("content freshness", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-12-16T12:00:00.000Z"));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("reads recent JSON-LD dates", () => {
    expect(checkContentFreshness(jsonLd({ dateModified: "2026-12-01" }), BASE)).toEqual({
      status: "pass",
      message: "freshness_recent",
      details: "2026-12-01",
    });
  });

  it("warns on stale JSON-LD dates", () => {
    expect(checkContentFreshness(jsonLd({ datePublished: "2020-01-01" }), BASE)).toEqual({
      status: "warn",
      message: "freshness_stale",
      details: "2020-01-01",
    });
  });

  it("falls back to Open Graph, then a time element, then missing", () => {
    expect(
      checkContentFreshness(
        '<meta property="article:modified_time" content="2026-12-10T00:00:00Z">',
        BASE,
      ).status,
    ).toBe("pass");
    expect(checkContentFreshness('<time datetime="2026-12-10">Dec 10</time>', BASE)).toEqual({
      status: "warn",
      message: "freshness_stale",
      details: "<time> 2026-12-10",
    });
    expect(checkContentFreshness("<p>No dates</p>", BASE)).toEqual({
      status: "fail",
      message: "freshness_missing",
    });
  });
});
