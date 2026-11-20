import { localeMeta, type Locale } from '@/lib/i18n';
import { canonicalOrigin } from '@/lib/env';
import { localeUrl } from '@/lib/seo';

// The product site has two editions. Preserve the corporate page's locale in attribution.
const productSite = 'https://aiso-kappa.vercel.app';
export const geoApplicationName = 'Fimmick AISO';
const edition = (locale: Locale) => locale === 'en' ? 'en' : 'zh-HK';
export const geoReportImage = (locale: Locale) => `/media/products/geo/share-${edition(locale)}.webp`;

export function geoProductLink(locale: Locale, destination: 'scan' | 'sample-report' | 'pricing') {
  const url = new URL(`/${edition(locale)}/${destination}`, productSite);
  url.search = new URLSearchParams({ utm_source: 'fimmick', utm_medium: 'referral', utm_campaign: 'geo-product', utm_content: `${locale}-${destination}` }).toString();
  return url.href;
}

export function geoApplicationSchema(locale: Locale, description: string) {
  const url = `${productSite}/${edition(locale)}`;
  return {
    '@context': 'https://schema.org', '@type': 'SoftwareApplication', '@id': `${productSite}/#application`,
    name: geoApplicationName, url, applicationCategory: 'BusinessApplication', operatingSystem: 'Web',
    description, inLanguage: ['en', 'zh-HK'], screenshot: canonicalOrigin + geoReportImage(locale),
    mainEntityOfPage: { '@type': 'WebPage', '@id': localeUrl(locale, '/products/geo'), inLanguage: localeMeta[locale].htmlLang },
  };
}

/** Historical Content Files retain generic plan text and local scan links. Resolve both on this page. */
export function geoPublicFeatures(html: string, locale: Locale, brandedReports: string) {
  const oldPlans = {
    en: '<li>Pro plans are available on some products.</li><li>The paid plan includes client reports.</li>',
    'zh-hant': '<li>部分產品設有 Pro 方案。</li><li>付費方案包括客戶報告。</li>',
    'zh-hans': '<li>部分产品设有 Pro 方案。</li><li>付费方案包括客户报告。</li>',
  };
  const text = brandedReports.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
  return html.replace(oldPlans[locale], `<li>${text}</li>`)
    .replaceAll(`href="/${locale}/scan"`, `href="${geoProductLink(locale, 'scan').replaceAll('&', '&amp;')}"${locale === 'zh-hans' ? ' hreflang="zh-HK"' : ''}`);
}
