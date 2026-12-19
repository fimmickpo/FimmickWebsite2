import "@/app/styles/v52-pages.css";
import "@/app/styles/products.css";
import "@/app/styles/v53-product-graphics.css";
import "@/app/styles/v53-products.css";
import type { Metadata } from "next";
import { Shell } from "@/components/shell/Shell";
import { resolveLocale, type LocaleParams } from "@/lib/page";
import { localePath } from "@/lib/v52/server-pathname";
import { V52Screen, v52Metadata } from "@/components/v52/V52Screen";
import { V52MediaBody } from "@/components/v52/V52MediaBody";

export async function generateMetadata({ params }: LocaleParams): Promise<Metadata> {
  return v52Metadata(await resolveLocale(params), "products");
}

export default async function ProductsPage({ params }: LocaleParams) {
  const locale = await resolveLocale(params);
  return (
    <Shell locale={locale} pathname={localePath(locale, "products")}>
      <V52Screen locale={locale} id="products" body={<V52MediaBody id="products" locale={locale} />} />
    </Shell>
  );
}
