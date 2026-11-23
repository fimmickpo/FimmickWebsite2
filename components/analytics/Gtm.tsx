import Script from "next/script";
import { gtmId, isProduction } from "@/lib/env";
import { GTM_ID_PATTERN, gtmSnippets } from "@/lib/analytics/gtm-snippets.mjs";
import { consentCopy } from "@/lib/analytics/consent-copy";
import type { Locale } from "@/lib/i18n";
import { ConsentBanner } from "./ConsentBanner";

/** Whether Tag Manager (and so any analytics) runs on this build. */
const analyticsOn = () => isProduction() && GTM_ID_PATTERN.test(gtmId);

/**
 * Google Tag Manager, loaded once and only in production. The snippet texts (and the consent defaults)
 * are in lib/analytics/gtm-snippets.mjs, which the CSP build step also hashes: change them there.
 */
export function Gtm() {
  if (!analyticsOn()) return null;
  const { consent, loader } = gtmSnippets(gtmId);
  return (
    <>
      <Script id="consent-defaults" strategy="afterInteractive">{consent}</Script>
      <Script id="gtm-loader" strategy="afterInteractive">{loader}</Script>
    </>
  );
}

/**
 * The consent banner for visitors whose region requires an opt-in (lib/analytics/consent.mjs). Only where
 * analytics runs: with no Tag Manager there is nothing to consent to.
 */
export function Consent({ locale }: { locale: Locale }) {
  if (!analyticsOn()) return null;
  return <ConsentBanner copy={consentCopy(locale)} policyHref={`/${locale}/cookies`} />;
}
