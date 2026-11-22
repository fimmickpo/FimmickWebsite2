import "@/app/styles/v52-pages.css";
import type { Metadata } from "next";
import { resolveLocale, type LocaleParams } from "@/lib/page";
import { V52Screen, v52Metadata } from "@/components/v52/V52Screen";

export async function generateMetadata({ params }: LocaleParams): Promise<Metadata> {
  return v52Metadata(await resolveLocale(params), "seminars");
}

export default async function SeminarsPage({ params }: LocaleParams) {
  return <V52Screen locale={await resolveLocale(params)} id="seminars" />;
}
