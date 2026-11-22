/**
 * HTML → a comparable token stream (R9): tags with sorted attributes and decoded, whitespace-collapsed
 * text, compared as a browser parses them (attribute names lowercased, bare attributes as "", <x/> as
 * open + close). Whitespace between tags and the meaningless data-static attribute are ignored.
 */
export const decode = (s: string) => s.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#x27;|&#39;/g, "'").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&");
export const VOID = new Set(["br", "input", "img", "hr"]);
export function tokens(html: string): string[] {
  const out: string[] = [];
  for (const part of html.split(/(<[^>]+>)/)) {
    if (!part) continue;
    if (part.startsWith("<")) {
      const m = part.match(/^<(\/?)([a-zA-Z0-9]+)([^>]*?)(\/?)>$/);
      if (!m) throw new Error(`bad tag ${part}`);
      // Quoted, unquoted and bare attributes, as a browser parses them (bare = "").
      const attrs = [...m[3].matchAll(/([a-zA-Z-:]+)(?:="([^"]*)"|=([^\s"'>]+))?/g)]
        .filter(([, k]) => k !== "data-static")
        .map(([, k, q, u]) => `${k.toLowerCase()}=${decode(q ?? u ?? "")}`)
        .sort();
      const name = m[2].toLowerCase();
      out.push(`<${m[1]}${name}${attrs.length ? " " + attrs.join(" ") : ""}>`);
      // <path .../> is open + close, like <path ...></path>; void elements have no close either way.
      if (m[4] && !VOID.has(name)) out.push(`</${name}>`);
    } else {
      const text = decode(part).replace(/\s+/g, " ").trim();
      if (text) out.push(text);
    }
  }
  return out;
}

