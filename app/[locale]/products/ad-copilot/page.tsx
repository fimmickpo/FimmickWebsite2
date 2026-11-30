import type { Metadata } from "next";
import { resolveLocale, type LocaleParams } from "@/lib/page";
import { ProductDraftPage, productDraftMetadata } from "@/components/v52/pages/ProductDraftPage";

/** Draft (content/product-drafts.ts): noindex, outside the sitemap, linked from nowhere until approved. */
export async function generateMetadata({ params }: LocaleParams): Promise<Metadata> {
  return productDraftMetadata(await resolveLocale(params), "ad-copilot");
}

export default async function Page({ params }: LocaleParams) {
  return <ProductDraftPage locale={await resolveLocale(params)} slug="ad-copilot" />;
}
