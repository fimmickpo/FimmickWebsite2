import Image from 'next/image';
import type { Locale } from '@/lib/i18n';
import type { V52Doc } from '@/lib/v52/catalog';
import { geoApplicationName, geoProductLink, geoReportImage } from '@/lib/v52/geo-product';
import styles from './Detail.module.css';

export function GeoProductDetails({ locale, copy }: { locale: Locale; copy: NonNullable<V52Doc['geoDetails']> }) {
  const language = locale === 'en' ? 'en' : 'zh-HK';
  return (
    <section className={`container ${styles.productAccess}`} aria-labelledby="geo-plans">
      <div>
        <Image unoptimized src="/media/products/geo/wordmark.webp" width={144} height={44} alt={`${geoApplicationName} — ${copy.logoAlt}`} />
        <h2 id="geo-plans">{copy.heading}</h2>
        <p>{copy.intro}</p>
        <ul className="bul">{copy.plans.map(plan => <li key={plan}>{plan}</li>)}</ul>
        <a className="link-arrow" href={geoProductLink(locale, 'pricing')} hrefLang={language}>{copy.pricing}</a>
      </div>
      <figure>
        <Image unoptimized src={geoReportImage(locale)} width={1200} height={630} alt={copy.imageAlt} />
        <figcaption>{copy.caption}</figcaption>
        <a className="link-arrow" href={geoProductLink(locale, 'sample-report')} hrefLang={language}>{copy.report}</a>
      </figure>
    </section>
  );
}
