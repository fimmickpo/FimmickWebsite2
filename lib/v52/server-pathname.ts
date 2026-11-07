type ParamValue = string | string[];

/**
 * Encode one URL path segment a single time.
 * A value that is already percent-encoded (for example `Learning%20%26%20Culture`)
 * is decoded and encoded again, so it does not become `%2520` or `%2526`.
 * A raw value (`Learning & Culture`, `Career Tips`) is encoded once.
 */
export function encodePathSegment(segment: string): string {
  try {
    const decoded = decodeURIComponent(segment);
    if (encodeURIComponent(decoded) === segment) return segment;
  } catch {
    // The segment is not valid percent-encoding, so encode the raw text.
  }
  return encodeURIComponent(segment);
}

function encodedPieces(value: string): string[] {
  return value
    .split("/")
    .filter((piece) => piece.length > 0)
    .map(encodePathSegment);
}

/** Build `/locale/...` from the locale and the path parts the page already knows. */
export function localePath(locale: string, ...parts: Array<string | string[] | null | undefined>): string {
  const encoded = encodedPieces(locale);
  for (const part of parts) {
    if (part == null) continue;
    const list = Array.isArray(part) ? part : [part];
    for (const item of list) encoded.push(...encodedPieces(item));
  }
  return `/${encoded.join("/")}`;
}

/** Fill a Next route template (`/[locale]/products/[slug]`) from its params, encoding each segment once. */
export function pathnameFromRoute(route: string, params: Record<string, ParamValue | undefined>): string {
  const substitute = (value: ParamValue | undefined, missing: string) => {
    if (value == null || value === "") return missing;
    const list = Array.isArray(value) ? value : [value];
    return list.flatMap(encodedPieces).join("/");
  };
  let path = route.replace(/\[\[\.\.\.([^\]]+)\]\]/g, (_, key: string) => {
    const joined = substitute(params[key], "");
    return joined ? `/${joined}` : "";
  });
  path = path.replace(/\[\.\.\.([^\]]+)\]/g, (_, key: string) => substitute(params[key], `[...${key}]`));
  path = path.replace(/\[([^\]]+)\]/g, (_, key: string) => substitute(params[key], `[${key}]`));
  path = path.replace(/\/{2,}/g, "/");
  if (!path.startsWith("/")) path = `/${path}`;
  if (path.length > 1 && path.endsWith("/")) path = path.slice(0, -1);
  return path;
}
