/**
 * Whether computed outline and box-shadow values draw something a sighted keyboard user can see: an outline
 * with a style, a width and a colour that is not fully transparent, or a box-shadow layer whose colour is not
 * fully transparent and that has a size (spread, blur or offset). A transparent outline (the forced-colours
 * fallback the cards use next to their box-shadow ring) does not count on its own.
 *
 * Plain function with no imports or closures: scripts/a11y/keyboard-sweep.mjs also injects its source into
 * the page, so it must stay self-contained.
 */
export function visibleRing(s) {
  const alpha = (color) => {
    const c = String(color || "").trim();
    if (!c || c === "transparent") return 0;
    const m = c.match(/^rgba?\(([^)]*)\)$/);
    if (!m) return 1;
    const parts = m[1].split(/[\s,/]+/).filter(Boolean);
    if (parts.length < 4) return 1;
    const a = parts[3];
    return a.endsWith("%") ? parseFloat(a) / 100 : parseFloat(a);
  };
  const outline = s.outlineStyle !== "none" && s.outlineStyle !== "hidden" && parseFloat(s.outlineWidth) > 0 && alpha(s.outlineColor) > 0;
  if (outline) return true;
  if (!s.boxShadow || s.boxShadow === "none") return false;
  const layers = [];
  let depth = 0;
  let start = 0;
  for (let i = 0; i < s.boxShadow.length; i++) {
    const ch = s.boxShadow[i];
    if (ch === "(") depth++;
    else if (ch === ")") depth--;
    else if (ch === "," && depth === 0) {
      layers.push(s.boxShadow.slice(start, i));
      start = i + 1;
    }
  }
  layers.push(s.boxShadow.slice(start));
  return layers.some((layer) => {
    const color = layer.match(/(?:rgba?|hsla?|color|lab|lch|oklab|oklch)\([^)]*\)|#[0-9a-f]{3,8}\b|\btransparent\b/i)?.[0] ?? "currentcolor";
    const lengths = (layer.replace(color, "").match(/-?[\d.]+px/g) ?? []).map(parseFloat);
    return alpha(color) > 0 && lengths.some((n) => n !== 0);
  });
}
