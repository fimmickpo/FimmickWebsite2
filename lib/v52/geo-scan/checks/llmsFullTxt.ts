import type { CheckResult } from "../types";

export function analyzeLlmsFullTxt(text: string, baseUrl: string): CheckResult {
  if (!text.trim()) return { status: "fail", message: "llms_full_txt_missing" };

  const hasTitle = /^#\s+\S/m.test(text);
  const links = [
    ...Array.from(
      text.matchAll(/\[[^\]\n]*\]\(\s*<?([^\s)>]+)>?(?:\s+["'][^\n]*?["'])?\s*\)/g),
      (match) => match[1],
    ),
    ...Array.from(text.matchAll(/^\s*(https?:\/\/\S+)\s*$/gm), (match) => match[1]),
  ];
  const urls = new Set<string>();
  for (const link of links) {
    if (!link) continue;
    try {
      const url = new URL(link, baseUrl);
      if (
        !["http:", "https:"].includes(url.protocol) ||
        url.username ||
        url.password
      ) {
        continue;
      }
      url.hash = "";
      urls.add(url.href);
    } catch {}
  }

  const urlCount = urls.size;
  const lineCount = text.split("\n").filter((line) => line.trim()).length;
  if (hasTitle && lineCount >= 5 && urlCount >= 3) {
    return {
      status: "pass",
      message: "llms_full_txt_rich",
      details: `${urlCount} URLs, ${lineCount} lines`,
    };
  }
  return {
    status: "warn",
    message: "llms_full_txt_sparse",
    details: `${urlCount} URLs, ${lineCount} lines`,
  };
}
