"use client";

import type { ReactNode } from "react";
import { usePathname } from "next/navigation";
import { v52Mode } from "@/lib/v52/routes";

export function V52Main({ children }: { children: ReactNode }) {
  const mode = v52Mode(usePathname() || "/en");
  return (
    <main id="main" tabIndex={-1} className={mode === "v52" ? "v52-page" : "legacy-main"}>
      {children}
    </main>
  );
}
