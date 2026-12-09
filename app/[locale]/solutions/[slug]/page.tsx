// Route sheets (8.2.3), first so they keep their place before component sheets.
import "@/app/styles/v52-pages.css";
import "@/app/styles/visual-layer.css";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { V52Screen, v52Metadata } from "@/components/v52/V52Screen";
import { v52SolutionIds } from "@/lib/v52/routes";
import { localeSlugParams, resolveLocale, type SlugParams } from "@/lib/page";

// Every generated slug is a v5.2 screen. The pre-v5.2 body (diagrams, examples) was unreachable and is gone.
export const dynamicParams = false;
export function generateStaticParams() {
  return localeSlugParams(Object.keys(v52SolutionIds));
}

export async function generateMetadata({ params }: SlugParams): Promise<Metadata> {
  const locale = await resolveLocale(params);
  const slug = (await params).slug;
  return v52SolutionIds[slug] ? v52Metadata(locale, v52SolutionIds[slug]) : {};
}

export default async function SolutionPage({ params }: SlugParams) {
  const locale = await resolveLocale(params);
  const slug = (await params).slug;
  if (!v52SolutionIds[slug]) notFound();
  return <V52Screen locale={locale} id={v52SolutionIds[slug]} />;
}
