import NextLink from "next/link";
import type { ComponentProps } from "react";

/**
 * The site's only `next/link` (ESLint forbids importing it anywhere else). Next prefetches every
 * in-viewport link in production, and a prefetched route's hero hints (poster, font, banner
 * preloads) are dispatched on the page being read, so each link downloads assets that page never
 * uses and the browser warns "preloaded but not used". Next 16 has no project-wide default for
 * this, so the default lives here: no prefetch unless a caller asks for it with `prefetch`.
 */
export default function AppLink({ prefetch = false, ...props }: ComponentProps<typeof NextLink>) {
  return <NextLink prefetch={prefetch} {...props} />;
}
