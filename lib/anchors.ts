/** Heading text without the inline marks of the typed copy (**bold**, [label](/path)). */
export const plainHeading = (text: string) => text.replace(/\*\*/g, "").replace(/\[(.+?)\]\([^)]*\)/g, "$1").trim();

/**
 * Anchor ids for a page's section headings, for an "On this page" list: a Latin slug when the heading
 * has one, else section-N; never one of `reserved`, never repeated.
 */
export function sectionAnchors(headings: string[], reserved: Iterable<string> = []): string[] {
  const used = new Set<string>(reserved);
  return headings.map((heading, i) => {
    const slug = plainHeading(heading)
      .toLowerCase()
      .normalize("NFKD")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 48)
      .replace(/-+$/, "");
    const base = /[㐀-鿿]/.test(heading) || slug.length < 3 || /^\d/.test(slug) ? `section-${i + 1}` : slug;
    let id = base;
    for (let n = 2; used.has(id); n++) id = `${base}-${n}`;
    used.add(id);
    return id;
  });
}
