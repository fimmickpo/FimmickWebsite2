import { describe, expect, it } from "vitest";
import { checkChunkability } from "@/lib/v52/geo-scan/checks/chunkability";

const CONTEXT = { industry: "technology", region: "global" } as const;

const HTML_CHUNKY = `<html><body>
<h2>What is AEO?</h2>
<p>AEO (Answer Engine Optimization) is the practice of optimizing content to be cited by AI systems. It involves structured data, clear headings, and factual content with data points. Unlike traditional SEO, AEO focuses on being the cited source rather than just being ranked by search engines.</p>
<h2>How does AEO differ from SEO?</h2>
<p>SEO targets search engine crawlers to rank pages. AEO targets AI language models to cite content. AEO requires: structured data markup, clear heading hierarchy, factual density, and citation-ready format with statistics and references.</p>
<h2>What tools support AEO?</h2>
<ul><li>JSON-LD schema markup</li><li>llms.txt protocol</li><li>Sitemap optimization</li></ul>
</body></html>`;

describe("checkChunkability", () => {
  it("returns pass for well-chunked content", async () => {
    const result = await checkChunkability(HTML_CHUNKY, CONTEXT);
    expect(result.status).toBe("pass");
    expect(result.geoDetails?.totalChunks).toBeGreaterThan(0);
  });

  it("returns fail for empty content", async () => {
    const result = await checkChunkability("<html><body></body></html>", CONTEXT);
    expect(result).toMatchObject({
      status: "fail",
      message: "chunkability_no_headings",
      geoDetails: { totalChunks: 0 },
    });
  });

  it("reads a section from visible content, not an inline script", async () => {
    const html =
      '<html><body><h2>What is AEO?</h2><script>This.is = "tracking";</script><p>Answer engine optimisation is the practice of making pages easy for AI systems to quote.</p></body></html>';
    const result = await checkChunkability(html, CONTEXT);
    expect(result.geoDetails?.chunkAnalysis[0]?.isSelfContained).toBe(true);
    expect(result.geoDetails?.chunkAnalysis[0]?.isAnswerFirst).toBe(true);
  });
});
