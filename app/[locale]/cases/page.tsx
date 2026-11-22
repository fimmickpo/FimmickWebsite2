import "@/app/styles/v52-pages.css";
import type { Metadata } from "next";
import { Shell } from "@/components/shell/Shell";
import { resolveLocale, type LocaleParams } from "@/lib/page";
import { localePath } from "@/lib/v52/server-pathname";
import { V52Screen, v52Metadata } from "@/components/v52/V52Screen";

export async function generateMetadata({ params }: LocaleParams): Promise<Metadata> {
  return v52Metadata(await resolveLocale(params), "cases");
}

export default async function CasesPage({ params }: LocaleParams) {
  const locale = await resolveLocale(params);
  return (
    <Shell locale={locale} pathname={localePath(locale, "cases")}>
      <V52Screen locale={locale} id="cases" />
    </Shell>
  );
}
