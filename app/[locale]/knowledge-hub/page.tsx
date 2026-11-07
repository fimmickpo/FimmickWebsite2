import type { Metadata } from "next";
import { Shell } from "@/components/shell/Shell";
import { resolveLocale, type LocaleParams } from "@/lib/page";
import { localePath } from "@/lib/v52/server-pathname";
import { KnowledgeHubView, knowledgeHubMetadata } from "./hub";

export async function generateMetadata({ params }: LocaleParams): Promise<Metadata> {
  return knowledgeHubMetadata(await resolveLocale(params), 1);
}

/** Static: later pages are `/knowledge-hub/page/<n>`; old `?page=` links redirect there (next.config.ts). */
export default async function KnowledgeHubPage({ params }: LocaleParams) {
  const locale = await resolveLocale(params);
  return (
    <Shell locale={locale} pathname={localePath(locale, "knowledge-hub")}>
      <KnowledgeHubView locale={locale} page={1} />
    </Shell>
  );
}
