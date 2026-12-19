import type { ReactNode } from "react";
import { stripLocale } from "@/lib/i18n";
import { v52IdFor, v52Mode } from "@/lib/v52/routes";
import { isServiceLanding } from "@/lib/v52/pages/services";
import { isSolutionLanding } from "@/lib/v52/pages/solutions";

/** Legacy-layout pages carry `u-v52`: app/styles/unified.css puts their components on the v5.2 visual system. */
export function V52Main({ pathname, children, className }: { pathname: string; children: ReactNode; className?: string }) {
  const path = pathname || "/en";
  const { locale, rest } = stripLocale(path);
  // Service and solution pages with their own copy are drawn from the legacy components
  // (ServiceLanding, SolutionLanding).
  const id = locale ? v52IdFor(locale, rest) : null;
  const landing = locale && (isServiceLanding(id, locale) || isSolutionLanding(id, locale));
  const mode = landing ? "legacy" : v52Mode(path);
  const scan = mode === "v52" && /\/scan$/.test(path);
  // v5.3 preview homes pass their own main class so v5.2 page-body rules do not restyle the approved homepage.
  const resolved = className ?? (mode === "v52" ? `v52-page${scan ? " scan-page" : ""}` : "legacy-main u-v52");
  return (
    <main id="main" tabIndex={-1} className={resolved}>
      {children}
    </main>
  );
}
