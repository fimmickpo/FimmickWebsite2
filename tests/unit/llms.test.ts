import { describe, expect, it } from "vitest";
import { GET } from "@/app/llms.txt/route";

const TITLE_CASE = "AI Solutions for the AI Age";
const SENTENCE_CASE = "AI solutions for the AI age";

async function llmsBody() {
  const response = await GET(
    new Request("https://www.fimmick.com/llms.txt", {
      headers: { host: "www.fimmick.com", "x-forwarded-proto": "https" },
    }),
  );
  expect(response.headers.get("content-type")).toContain("text/plain");
  return response.text();
}

describe("/llms.txt tagline", () => {
  it("keeps every English tagline in Title Case", async () => {
    const body = await llmsBody();
    const hits = [...body.matchAll(/AI solutions for the AI age/gi)].map((match) => match[0]);

    expect(hits.length).toBeGreaterThan(0);
    expect(hits.every((hit) => hit === TITLE_CASE)).toBe(true);
    expect(body).not.toContain(SENTENCE_CASE);
    expect(body).toContain(
      "now builds AI Solutions for the AI Age.",
    );
  });
});
