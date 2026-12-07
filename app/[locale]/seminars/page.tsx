import "@/app/styles/v52-pages.css";
import type { Metadata } from "next";
import { resolveLocale, type LocaleParams } from "@/lib/page";
import { V52Screen, v52Metadata } from "@/components/v52/V52Screen";
import { SeminarPastEvents } from "@/components/v52/pages/SeminarPastEvents";

export async function generateMetadata({ params }: LocaleParams): Promise<Metadata> {
  return v52Metadata(await resolveLocale(params), "seminars");
}

export default async function SeminarsPage({ params }: LocaleParams) {
  const locale = await resolveLocale(params);
  return (
    <>
      <V52Screen locale={locale} id="seminars" />
      <SeminarPastEvents locale={locale} />
    </>
  );
}
