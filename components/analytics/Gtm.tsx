import Script from "next/script";
import { gtmId, isProduction } from "@/lib/env";
import { GTM_ID_PATTERN, gtmSnippets } from "@/lib/analytics/gtm-snippets.mjs";

/**
 * Google Tag Manager, loaded once and only in production. The snippet texts (and the consent defaults)
 * are in lib/analytics/gtm-snippets.mjs, which the CSP build step also hashes: change them there.
 */
export function Gtm() {
  if (!isProduction() || !GTM_ID_PATTERN.test(gtmId)) return null;
  const { consent, loader } = gtmSnippets(gtmId);
  return (
    <>
      <Script id="consent-defaults" strategy="afterInteractive">{consent}</Script>
      <Script id="gtm-loader" strategy="afterInteractive">{loader}</Script>
    </>
  );
}
