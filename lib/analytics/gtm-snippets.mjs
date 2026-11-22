/**
 * The two Google Tag Manager inline snippets, shared by components/analytics/Gtm.tsx (which renders them
 * with next/script) and scripts/v52/csp-meta.mjs (which allows exactly these texts by hash in each page's
 * script policy: next/script creates them as inline scripts in the browser).
 *
 * Consent defaults replicate the current fimmick.com configuration observed on 28 Sep 2026 (analytics
 * storage granted; advertising signals denied). Changing this policy is a release-owner decision.
 */
export const GTM_ID_PATTERN = /^GTM-[A-Z0-9]+$/;

export function gtmSnippets(gtmId) {
  return {
    consent: `window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('consent','default',{ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied',analytics_storage:'granted',functionality_storage:'granted',security_storage:'granted'});`,
    loader: `(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src='https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);})(window,document,'script','dataLayer','${gtmId}');`,
  };
}
