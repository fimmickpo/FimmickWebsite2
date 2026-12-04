import "@/app/styles/v52-pages.css";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { V52Screen, v52Metadata } from "@/components/v52/V52Screen";
import { locales } from "@/lib/i18n";
import { resolveLocale } from "@/lib/page";
import { policies } from "@/content/legal";

type Props = { params: Promise<{ locale: string; legal: string }> };

/** Only the three preserved policy routes exist; anything else is a 404. */
export const dynamicParams = false;

/**
 * Every locale renders the current v5.2 policy body (content/v52/pages/legal.json). zh-Hans has no policy
 * text of its own and shows the English policy, as /zh-hans/data-deletion does. Until 4 Dec 2026 the zh-Hans
 * routes rendered the older English text in content/legal.ts (untouched; it still lists the policy ids).
 */
const isPolicy = (id: string) => policies.some((x) => x.id === id);

export function generateStaticParams() {
  return locales.flatMap((locale) => policies.map((p) => ({ locale, legal: p.id })));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const locale = await resolveLocale(params);
  const { legal } = await params;
  return isPolicy(legal) ? v52Metadata(locale, legal) : {};
}

export default async function PolicyPage({ params }: Props) {
  const locale = await resolveLocale(params);
  const { legal } = await params;
  if (!isPolicy(legal)) notFound();
  return <V52Screen locale={locale} id={legal} />;
}
