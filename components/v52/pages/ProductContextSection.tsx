import Link from "next/link";
import { href, zh, type Locale } from "@/lib/i18n";
import { productContext, type ContextLink } from "@/lib/v52/product-context";

/**
 * "Where it fits" on a product page: the solutions, scenarios, services, case studies and industries the
 * site already connects to this product (lib/v52/product-context.ts), each as a link. Groups with no
 * link are left out; with none at all the section is not rendered.
 */
export function ProductContextSection({ slug, name, locale }: { slug: string; name: string; locale: Locale }) {
  const context = productContext(slug, locale);
  const en = locale === "en";
  const groups: { key: keyof typeof context; title: string }[] = [
    { key: "solutions", title: en ? "Solutions" : zh("方案", locale) },
    { key: "scenarios", title: en ? "Scenarios" : zh("適用情境", locale) },
    { key: "services", title: en ? "Services" : zh("服務", locale) },
    { key: "cases", title: en ? "Case studies" : zh("案例", locale) },
    { key: "industries", title: en ? "Industries" : zh("行業", locale) },
  ];
  const shown = groups.filter((group) => context[group.key].length);
  if (!shown.length) return null;
  const list = (links: ContextLink[]) => (
    <ul>
      {links.map((link) => (
        <li key={link.href}>
          {/* English-only names (the services, like the menu) are marked as English on Chinese pages. */}
          <Link href={href(locale, link.href)} prefetch={false}>{!en && !/[㐀-鿿]/.test(link.label) ? <span lang="en">{link.label}</span> : link.label}</Link>
        </li>
      ))}
    </ul>
  );
  return (
    <section className="prod-sec" id="p-context">
      <div className="container">
        <h2>{en ? `Where ${name} fits` : zh(`${name} 的適用範圍`, locale)}</h2>
        <div className="ctx-grid">
          {shown.map((group) => (
            <div key={group.key}>
              <h3>{group.title}</h3>
              {list(context[group.key])}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
