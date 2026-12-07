import type { ReactNode } from "react";
import { stripLocale } from "@/lib/i18n";
import { v52IdFor, v52Mode } from "@/lib/v52/routes";
import { isServiceLanding } from "@/lib/v52/pages/services";

/** Legacy-layout pages carry `u-v52`: app/styles/unified.css puts their components on the v5.2 visual system. */
export function V52Main({ pathname, children }: { pathname: string; children: ReactNode }) {
  const path = pathname || "/en";
  const { locale, rest } = stripLocale(path);
  // Service pages with their own copy are drawn from the legacy components (ServiceLanding).
  const mode = locale && isServiceLanding(v52IdFor(locale, rest), locale) ? "legacy" : v52Mode(path);
  const scan = mode === "v52" && /\/scan$/.test(path);
  return (
    <main id="main" tabIndex={-1} className={mode === "v52" ? `v52-page${scan ? " scan-page" : ""}` : "legacy-main u-v52"}>
      {children}
    </main>
  );
}
