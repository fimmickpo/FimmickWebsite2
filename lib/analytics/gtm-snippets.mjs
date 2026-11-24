/**
 * The two Google Tag Manager inline snippets, shared by components/analytics/Gtm.tsx (which renders them
 * with next/script) and scripts/v52/csp-meta.mjs (which allows exactly these texts by hash in each page's
 * script policy: next/script creates them as inline scripts in the browser).
 *
 * Consent defaults: advertising signals denied everywhere (as on fimmick.com, observed 28 Sep 2026).
 * analytics_storage follows lib/analytics/consent.mjs (decided 23 Nov 2026): the visitor's stored choice
 * (fm_consent), else denied where the proxy marked consent as required (fm_cr=1: EU/EEA, UK, mainland
 * China), else granted. The snippet is fixed text (the script policy allows it by hash), so it reads the
 * cookies itself; tests/unit/consent.test.ts holds it equal to defaultAnalyticsStorage().
 */
export const GTM_ID_PATTERN = /^GTM-[A-Z0-9]+$/;

export function gtmSnippets(gtmId) {
  return {
    consent: `window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}(function(c){var m=c.match(/(?:^|;\\s*)fm_consent=(granted|denied)(?:;|$)/),a=m?m[1]:/(?:^|;\\s*)fm_cr=1(?:;|$)/.test(c)?'denied':'granted';gtag('consent','default',{ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied',analytics_storage:a,functionality_storage:'granted',security_storage:'granted',wait_for_update:500});})(document.cookie);`,
    loader: `(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src='https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);})(window,document,'script','dataLayer','${gtmId}');`,
  };
}
