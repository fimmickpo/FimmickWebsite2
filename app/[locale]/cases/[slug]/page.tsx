import "@/app/styles/v52-pages.css";
import "@/app/styles/visual-layer.css";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { resolveLocale, localeSlugParams, type SlugParams } from "@/lib/page";
import { V52Screen, v52Metadata } from "@/components/v52/V52Screen";

const slugs = ["property", "b2b-exporter", "education", "food-and-beverage", "hospitality", "cross-border-ecommerce"];

export const dynamicParams = false;
export function generateStaticParams() {
  return localeSlugParams(slugs);
}

export async function generateMetadata({ params }: SlugParams): Promise<Metadata> {
  const { slug } = await params;
  if (!slugs.includes(slug)) return {};
  return v52Metadata(await resolveLocale(params), `cases/${slug}`);
}

export default async function CasePage({ params }: SlugParams) {
  const { slug } = await params;
  if (!slugs.includes(slug)) notFound();
  return <V52Screen locale={await resolveLocale(params)} id={`cases/${slug}`} />;
}
