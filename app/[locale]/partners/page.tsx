import "@/app/styles/v52-pages.css";
import type { Metadata } from "next";
import { resolveLocale, type LocaleParams } from "@/lib/page";
import { V52Screen, v52Metadata } from "@/components/v52/V52Screen";

export async function generateMetadata({ params }: LocaleParams): Promise<Metadata> {
  return v52Metadata(await resolveLocale(params), "partners");
}

export default async function PartnersPage({ params }: LocaleParams) {
  return <V52Screen locale={await resolveLocale(params)} id="partners" />;
}
