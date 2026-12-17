"use client";

import { useEffect, useState } from "react";
import { CONSENT_SETTINGS_HASH, bannerNeeded, choiceCookie, type ConsentChoice } from "@/lib/analytics/consent.mjs";
import type { ConsentCopy } from "@/lib/analytics/consent-copy";
import { forgetCta, forgetLeadAttribution, rememberLanding } from "@/lib/analytics/attribution";
import styles from "./ConsentBanner.module.css";

declare global {
  interface Window {
    gtag?: (...args: unknown[]) => void;
  }
}

/**
 * Asks visitors whose region requires it (the proxy's fm_cr cookie) to allow or decline analytics.
 * It renders nothing on the server, so pages stay static; it appears after hydration, fixed at the
 * bottom, without moving the page. The choice is stored for a year and applied at once with a Consent
 * Mode update; on later visits the consent snippet reads it before Tag Manager loads.
 */
export function ConsentBanner({ copy, policyHref }: { copy: ConsentCopy; policyHref: string }) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const sync = () => setOpen(bannerNeeded(document.cookie) || window.location.hash === CONSENT_SETTINGS_HASH);
    sync();
    window.addEventListener("hashchange", sync);
    return () => window.removeEventListener("hashchange", sync);
  }, []);

  function choose(choice: ConsentChoice) {
    document.cookie = choiceCookie(choice, { secure: window.location.protocol === "https:" });
    window.gtag?.("consent", "update", { analytics_storage: choice });
    if (choice === "denied") {
      forgetCta();
      forgetLeadAttribution();
    } else {
      rememberLanding(window.location.pathname, window.location.search);
    }
    if (window.location.hash === CONSENT_SETTINGS_HASH) {
      window.history.replaceState(null, "", window.location.pathname + window.location.search);
    }
    setOpen(false);
  }

  if (!open) return null;
  return (
    <section className={styles.banner} aria-label={copy.label}>
      <p className={styles.text}>
        {copy.text} <a href={policyHref}>{copy.policy}</a>
      </p>
      <div className={styles.actions}>
        <button type="button" className={styles.allow} onClick={() => choose("granted")}>
          {copy.allow}
        </button>
        <button type="button" className={styles.decline} onClick={() => choose("denied")}>
          {copy.decline}
        </button>
      </div>
    </section>
  );
}
