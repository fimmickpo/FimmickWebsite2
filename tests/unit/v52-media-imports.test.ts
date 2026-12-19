import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

/**
 * Phase 12: Next collects a route's client code from its imports, not from what it renders. V52Screen and
 * V52PageBody are imported by every v5.2 route, so they must not import the product media (players, loops,
 * screens, demos, ProductDetail): only the routes that play media import V52MediaBody and pass it as `body`.
 */
const FILES = ["components/v52/V52PageBody.tsx", "components/v52/V52Screen.tsx"];
const MEDIA = [/components\/v52\/media\//, /components\/v52\/screens\//, /components\/v52\/demos\//, /components\/v52\/pages\/ProductDetail/];

/** Every module specifier of a file's static imports and re-exports, as a repository path where it is one. */
function importPaths(source: string): string[] {
  return [...source.matchAll(/^\s*(?:import|export)\b[^;]*?["']([^"']+)["']/gm)].map(([, s]) =>
    s.replace(/^@\//, "").replace(/^\.\//, "components/v52/").replace(/^\.\.\//, "components/"),
  );
}

describe("v5.2 media imports", () => {
  for (const file of FILES) {
    it(`${file} imports nothing from the media components`, () => {
      const paths = importPaths(readFileSync(file, "utf8"));
      expect(paths.length).toBeGreaterThan(0);
      expect(paths.filter((path) => MEDIA.some((re) => re.test(path)))).toEqual([]);
    });
  }
  it("keeps full product detail renderers out of the home and catalogue media entry", () => {
    const paths = importPaths(readFileSync("components/v52/V52MediaBody.tsx", "utf8"));
    expect(paths).not.toContain("components/v52/pages/ProductDetail");
    expect(paths).not.toContain("components/v52/V52ProductBody");
    expect(paths).not.toContain("components/v52/demos/ProductFilm");
    expect(paths).not.toContain("components/v52/demos/ProductVideo");
    expect(paths).not.toContain("components/v53/ProductsHubBody");
    expect(paths).not.toContain("components/v53/ProductsHub");
  });
});
