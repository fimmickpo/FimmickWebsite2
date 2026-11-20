import { test, expect } from '@playwright/test';

for (const locale of ['en', 'zh-hant', 'zh-hans']) {
  test(`${locale} GEO publishes localized product links, report art and application schema`, async ({ page }) => {
    await page.goto(`/${locale}/products/geo`);
    const edition = locale === 'en' ? 'en' : 'zh-HK';
    const source = `https://aiso-kappa.vercel.app/${edition}`;
    const canonical = `https://www.fimmick.com/${locale}/products/geo`;
    for (const destination of ['scan', 'pricing', 'sample-report']) {
      const link = page.locator(`main a[href^="${source}/${destination}?"]`).first();
      await expect(link).toBeVisible();
      const url = new URL((await link.getAttribute('href'))!);
      expect(Object.fromEntries(url.searchParams)).toEqual({ utm_source: 'fimmick', utm_medium: 'referral', utm_campaign: 'geo-product', utm_content: `${locale}-${destination}` });
    }
    const scope = page.locator('#product-features-geo');
    await expect(scope).toContainText(locale === 'en' ? 'Pro and Enterprise' : locale === 'zh-hant' ? '專業版及企業版' : '专业版和企业版');
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', canonical);
    await expect(page.locator('meta[property="og:url"]')).toHaveAttribute('content', canonical);
    const image = `/media/products/geo/share-${edition}.webp`;
    await expect(page.locator('meta[property="og:image"]').first()).toHaveAttribute('content', `https://www.fimmick.com${image}`);
    await expect(page.locator('figure img').filter({ visible: true }).last()).toHaveAttribute('src', image);
    const nodes = (await page.locator('script[type="application/ld+json"]').allTextContents()).map(text => JSON.parse(text));
    const apps = nodes.filter(node => node['@type'] === 'SoftwareApplication');
    expect(apps).toHaveLength(1);
    expect(apps[0]).toMatchObject({ name: 'Fimmick AISO', url: source, mainEntityOfPage: { '@id': canonical } });
    expect(apps[0]).not.toHaveProperty('offers');
  });
}
