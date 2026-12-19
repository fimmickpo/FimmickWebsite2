import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

export default defineConfig([
  ...nextVitals,
  ...nextTs,
  // public/hero-c2.js is the locked C2 hero script (byte-exact; scripts/hero-roboto-subset.py reads it), not source to lint.
  // Every link goes through components/AppLink.tsx, which turns prefetch off by default (a prefetched route's hero preloads land on the current page).
  {
    files: ["**/*.{ts,tsx,js,jsx,mjs}"],
    ignores: ["components/AppLink.tsx"],
    rules: {
      "no-restricted-imports": ["error", { paths: [{ name: "next/link", message: "Import Link from \"@/components/AppLink\" (prefetch is off by default there)." }] }],
    },
  },
  globalIgnores([".next/**", "out/**", "next-env.d.ts", "video/frames/**", "playwright-report/**", "test-results/**", "public/hero-c2.js", "public/v53/**"]),
]);
