/**
 * Draft pages: built and served for review, but noindex, outside the sitemap and publicPages, and linked
 * from nowhere. Shared by lib/pages.ts (the proxy serves them) and scripts/award-2/assert-production-build.mjs
 * (which requires them to stay noindex while every other page must be indexable). Remove a path here when
 * its page is published through publicPages.
 */
export const DRAFT_PATHS = ["/geo/methodology", "/products/content-calendar", "/products/ad-copilot"];
