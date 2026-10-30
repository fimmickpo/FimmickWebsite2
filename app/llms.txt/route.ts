/** llmstxt.org: H1, blockquote summary, then sections of markdown links. */
export const dynamic = "force-dynamic";

/** Host that served this request, so links resolve on that deployment. */
function requestOrigin(request: Request): string {
  const url = new URL(request.url);
  const host = (request.headers.get("x-forwarded-host") ?? request.headers.get("host"))?.split(",")[0]?.trim();
  if (!host) return url.origin;
  const proto = request.headers.get("x-forwarded-proto")?.split(",")[0]?.trim() || url.protocol.replace(/:$/, "");
  return `${proto}://${host}`;
}

export function GET(request: Request) {
  const origin = requestOrigin(request);
  const body = `# FIMMICK

> AI solutions for the AI age. FIMMICK builds AI products for marketing and sales work in Hong Kong: helping businesses get found by AI search, draft on-brand content, and follow up enquiries. Your team approves the work.

## Products

- [AISO (AI search readiness)](${origin}/en/products/aiso): a free AI-readiness scan with 20 checks, a score out of 100 and a letter grade, plus your top 3 fixes. No sign-up needed for the scan. With a free account you can save your result and get a Fix Pack (llms.txt, a robots.txt patch and FAQ JSON-LD) for your web team to review. AISO measures how ready a site is for AI search; it does not track actual AI mentions and does not guarantee citations.
- [AI Social Listening](${origin}/en/products/social-listening): insight reports from public conversations on platforms such as Threads, Instagram and Facebook; other sources scoped per project.
- [AIP (AI content platform)](${origin}/en/platform): set your brand voice, research topics and draft on-brand posts in one place; your team approves every post before it goes out.
- [Websites](${origin}/en/products/website-cms): a website built around your business, with AI modules where they fit; we scope it, show you a mockup and launch after your sign-off.
- [WhatsApp enquiry reporting](${origin}/en/products/customer-ops): WhatsApp inbox reporting and enquiry workflows, set up per client with our WhatsApp Business partner.

## Company

- [About](${origin}/en/about)
- [Case studies](${origin}/en/case-studies): anonymised
- [Contact](${origin}/en/contact): enquiry page

## Optional

- [Chinese (Traditional) home page](${origin}/zh-hant)
`;

  return new Response(body, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      Vary: "Host, X-Forwarded-Host, X-Forwarded-Proto",
    },
  });
}
