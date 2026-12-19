// Route sheets (8.2.3), first so they keep their place before component sheets.
import "@/app/styles/v52-pages.css";
import "@/app/styles/products.css";
import "@/app/styles/visual-layer.css";
import "@/app/styles/v53-product-graphics.css";
import "@/app/styles/v53-products.css";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { V52Screen, v52Metadata } from "@/components/v52/V52Screen";
import { V52ProductBody } from "@/components/v52/V52ProductBody";
import { v52ProductIds } from "@/lib/v52/routes";
import { localeSlugParams, resolveLocale, type SlugParams } from "@/lib/page";

// v5.2 products only. whatsapp-aigc keeps the pre-v5.2 body in its own route (products/whatsapp-aigc), which wins over [slug];
// the legacy creativemax and property-tools URLs redirect and are not pages.
export const dynamicParams = false;
export function generateStaticParams() {
  return localeSlugParams(Object.keys(v52ProductIds));
}

export async function generateMetadata({ params }: SlugParams): Promise<Metadata> {
  const locale = await resolveLocale(params);
  const v52 = v52ProductIds[(await params).slug];
  return v52 ? v52Metadata(locale, v52) : {};
}

export default async function ProductPage({ params }: SlugParams) {
  const locale = await resolveLocale(params);
  const v52 = v52ProductIds[(await params).slug];
  if (!v52) notFound();
  return <V52Screen locale={locale} id={v52} body={<V52ProductBody id={v52} locale={locale} />} />;
}
