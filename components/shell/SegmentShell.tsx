import type { ReactNode } from "react";
import { notFound } from "next/navigation";
import { isLocale } from "@/lib/i18n";
import { localePath } from "@/lib/v52/server-pathname";
import { Shell } from "./Shell";

/**
 * Server chrome for one route. `segments` are the path parts this route knows:
 * a literal folder (`"products"`) or a param key prefixed with `:` (`":slug"`).
 * The locale layout does not guess the child path.
 */
export async function SegmentShell({
  params,
  segments,
  children,
}: {
  params: Promise<{ locale: string }>;
  segments: readonly string[];
  children: ReactNode;
}) {
  const resolved = (await params) as { locale: string; [key: string]: string | string[] | undefined };
  if (!isLocale(resolved.locale)) notFound();
  const parts = segments.map((token) => (token.startsWith(":") ? resolved[token.slice(1)] : token));
  return (
    <Shell locale={resolved.locale} pathname={localePath(resolved.locale, ...parts)}>
      {children}
    </Shell>
  );
}
