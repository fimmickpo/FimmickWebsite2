import type { CheckResult } from "../types";

export function checkInternalLinks(html: string, baseUrl: string): CheckResult {
  let hostname = "";
  try {
    hostname = new URL(baseUrl).hostname;
  } catch {}

  const hrefPattern = /<a\s[^>]*href=["']([^"'#?]+)["']/gi;
  let internal = 0;
  let match: RegExpExecArray | null;
  while ((match = hrefPattern.exec(html)) !== null) {
    const href = match[1];
    if (!href) continue;
    if (href.startsWith("/") && !href.startsWith("//")) {
      internal += 1;
    } else {
      try {
        if (new URL(href).hostname === hostname) internal += 1;
      } catch {}
    }
  }

  if (internal >= 10) {
    return { status: "pass", message: "internal_links_good", details: `${internal} links` };
  }
  if (internal >= 3) {
    return { status: "warn", message: "internal_links_few", details: `${internal} links` };
  }
  return { status: "fail", message: "internal_links_poor", details: `${internal} links` };
}
