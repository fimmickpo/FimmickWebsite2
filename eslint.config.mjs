import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

export default defineConfig([
  ...nextVitals,
  ...nextTs,
  // public/hero-c2.js is the locked C2 hero script (byte-exact; scripts/hero-roboto-subset.py reads it), not source to lint.
  globalIgnores([".next/**", "out/**", "next-env.d.ts", "video/frames/**", "playwright-report/**", "test-results/**", "public/hero-c2.js"]),
]);
