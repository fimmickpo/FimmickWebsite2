import "@/app/styles/v52-pages.css";
import type { Metadata } from "next";
import { resolveLocale, type LocaleParams } from "@/lib/page";
import { V52Screen, v52Metadata } from "@/components/v52/V52Screen";
import { ScanPageBody } from "@/components/v52/scan/ScanPageBody";

export async function generateMetadata({ params }: LocaleParams): Promise<Metadata> {
  return v52Metadata(await resolveLocale(params), "scan");
}

export default async function ScanPage({ params }: LocaleParams) {
  const locale = await resolveLocale(params);
  return <V52Screen locale={locale} id="scan" body={<ScanPageBody locale={locale} />} />;
}
