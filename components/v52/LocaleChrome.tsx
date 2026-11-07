"use client";

import { usePathname } from "next/navigation";
import { localeSwitchNav } from "@/lib/v52/locale-switch";

/** Rewrites both language navs during static render so the links work without JavaScript. */
export function LocaleChrome({ html }: { html: string }) {
  const pathname = usePathname() || "/en";
  const rewritten = html
    .replace(/<nav class="lang"[\s\S]*?<\/nav>/, localeSwitchNav("lang", pathname))
    .replace(/<nav class="mm-lang"[\s\S]*?<\/nav>/, localeSwitchNav("mm-lang", pathname));
  return <div className="v52-chrome" dangerouslySetInnerHTML={{ __html: rewritten }} />;
}
