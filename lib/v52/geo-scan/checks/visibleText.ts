const NON_VISIBLE_BLOCK = /<(script|style|noscript|template)\b[^>]*>[\s\S]*?<\/\1\s*>/gi;
const COMMENT = /<!--[\s\S]*?-->/g;

export function stripNonVisible(html: string): string {
  return html.replace(COMMENT, " ").replace(NON_VISIBLE_BLOCK, " ");
}

export function visibleText(html: string): string {
  return stripNonVisible(html).replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
}
