"use client";

import { useEffect } from "react";
import { track } from "@/lib/analytics";
import { rememberCta, rememberLanding, rememberLeadOrigin, safeEventId, type CtaName } from "@/lib/analytics/attribution";
import { canonicalIntent } from "@/lib/intent-parse";

const LOCALE_PATH = /^\/(en|zh-hant|zh-hans)(\/|$)/;
const CONTACT_PATH = /^\/(en|zh-hant|zh-hans)\/contact\/?$/;
const SCAN_PATH = /^\/(en|zh-hant|zh-hans)\/scan\/?$/;

/**
 * Where on the page a link sits, as a short ID (docs/analytics.md): the header (including the
 * mobile menu), the hero, the sticky bar, the closing band, the footer, or the section's heading id.
 */
function placement(link: Element): string {
  if (link.closest(".site-header, .drawer, .mobile-menu")) return "header";
  if (link.closest(".sticky-bar")) return "sticky_bar";
  if (link.closest(".site-footer")) return "footer";
  if (link.id === "hero-cta" || link.closest(".c2-hero, .hero, .hero-ctas, .page-hero")) return "hero";
  if (link.closest(".cta-band, .final")) return "closing_band";
  const section = link.closest("section[aria-labelledby]");
  const id = section?.getAttribute("aria-labelledby") ?? "";
  return safeEventId(id) ?? "page";
}

/**
 * One delegated listener for the site's link events (docs/analytics.md), so no component has to wire
 * them: calls to action that open the enquiry form (with their intent and placement), language
 * changes and links that leave the site. It also records the tab's consent-gated landing attribution;
 * `track` sends nothing until GTM has created the dataLayer (production builds only).
 */
export function ClickTracker() {
  useEffect(() => {
    rememberLanding(window.location.pathname, window.location.search);
    const onClick = (event: MouseEvent) => {
      const link = (event.target as Element | null)?.closest?.("a[href]");
      if (!link) return;
      let url: URL;
      try {
        url = new URL((link as HTMLAnchorElement).href, window.location.href);
      } catch {
        return;
      }
      if (url.protocol === "mailto:" || url.protocol === "tel:") {
        track("outbound_clicked", { kind: url.protocol === "mailto:" ? "email" : "phone", placement: placement(link), host: "" });
        return;
      }
      if (url.origin !== window.location.origin) {
        track("outbound_clicked", { kind: "link", host: url.hostname, placement: placement(link) });
        return;
      }
      if (link.closest(".lang-switch, .lang, .mm-lang")) {
        const to = LOCALE_PATH.exec(url.pathname)?.[1];
        const from = LOCALE_PATH.exec(window.location.pathname)?.[1];
        if (to && to !== from) track("locale_switched", { from, to });
        return;
      }
      if (CONTACT_PATH.test(url.pathname) || SCAN_PATH.test(url.pathname)) {
        const rawIntent = url.searchParams.get("intent");
        const intent = rawIntent ? (canonicalIntent(rawIntent) ?? "other") : "general";
        const cta: CtaName = SCAN_PATH.test(url.pathname) ? "scan" : url.hash === "#book" ? "book" : "contact";
        const context = { cta, intent, placement: placement(link), path: window.location.pathname };
        track("cta_clicked", context);
        rememberCta(context);
        rememberLeadOrigin(context);
      }
    };
    document.addEventListener("click", onClick, { capture: true });
    return () => document.removeEventListener("click", onClick, { capture: true });
  }, []);
  return null;
}
