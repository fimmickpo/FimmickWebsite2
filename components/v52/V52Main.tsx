"use client";

import type { ReactNode } from "react";
import { usePathname } from "next/navigation";
import { v52Mode } from "@/lib/v52/routes";

export function V52Main({ children }: { children: ReactNode }) {
  const path = usePathname() || "/en";
  const mode = v52Mode(path);
  const scan = mode === "v52" && /\/scan$/.test(path);
  return (
    <main id="main" tabIndex={-1} className={mode === "v52" ? `v52-page${scan ? " scan-page" : ""}` : "legacy-main"}>
      {children}
    </main>
  );
}
