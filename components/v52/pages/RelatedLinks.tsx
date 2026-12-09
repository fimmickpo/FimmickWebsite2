import Link from "next/link";
import { href, zh, type Locale } from "@/lib/i18n";
import type { RelatedGroup } from "@/lib/v52/related-links";

const TITLES: Record<RelatedGroup["key"], { en: string; zh: string }> = {
  products: { en: "Products", zh: "產品" },
  cases: { en: "Case studies", zh: "案例" },
  industries: { en: "Industries", zh: "行業" },
};

/** Grouped related links (lib/v52/related-links.ts) under one heading. Renders nothing without links. */
export function RelatedLinks({ groups, heading, locale, id }: { groups: RelatedGroup[]; heading: { en: string; zh: string }; locale: Locale; id?: string }) {
  if (!groups.length) return null;
  const en = locale === "en";
  return (
    <>
      <h2 id={id}>{en ? heading.en : zh(heading.zh, locale)}</h2>
      <div className="related-grid">
        {groups.map((group) => (
          <div key={group.key}>
            <h3>{en ? TITLES[group.key].en : zh(TITLES[group.key].zh, locale)}</h3>
            <ul>
              {group.links.map((link) => (
                <li key={link.href}>
                  <Link href={href(locale, link.href)} prefetch={false}>{link.label}</Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </>
  );
}
