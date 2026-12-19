import type { Locale } from "@/lib/i18n";
import type { ProductNode } from "@/lib/v52/pages/products";
import { ContentTree } from "@/components/v52/pages/ContentTree";
import { ProductProcess } from "@/components/v52/demos/ProductDemo";
import { ProductFilm } from "@/components/v52/demos/ProductFilm";
import { ProductScreens } from "@/components/v52/screens/ProductScreens";
import { ProductVideo } from "@/components/v52/demos/ProductVideo";
import { ProductContextSection } from "@/components/v52/pages/ProductContextSection";
import { v52MetaDoc } from "@/lib/v52/catalog";
import { pageName } from "@/lib/v52/product-context";
import { withProductHeroVisual } from "@/lib/v52/visual-layer";
import { ProductHeroStage } from "@/components/v53/ProductHeroStage";
import { ApprovalFlow } from "@/components/v53/ApprovalFlow";
import { ProductSimulator } from "@/components/v53/ProductSimulator";
import { CalendarScreens } from "@/components/v53/CalendarScreens";
import { productHowSteps } from "@/lib/v53/how-steps";
import type { TreeElementNode, TreeNode } from "@/lib/v52/pages/tree";

/**
 * A v5.2 product detail page as a component (R9). The pages are near-bespoke, so the content is a
 * content tree (lib/v52/pages/tree.ts), rendered with the same elements and class names the catalog's
 * locked HTML used. FAQ blocks are data; booking links go to the on-site form directly.
 *
 * The "product-demo" slot shows what the product looks like without drawing any UI: its captured screens
 * (lib/v52/demos/screens.ts, approved 30 Nov 2026) or, for products with no captured official screens,
 * its process steps as text (ProductProcess); then its delivered 60-second video, where there is one
 * (content/product-videos.ts). "product-film" (only on aip) is the FIMMICK AI Platform explainer film, and
 * "product-video-studio" the AI Content Studio video in aip's #creativemax section.
 *
 * "Where it fits" (ProductContextSection) goes in just before the closing call to action: links the site
 * already makes to this product, from the solutions hub and the relationship registry. The content tree
 * itself is unchanged.
 *
 * The visual layer (lib/v52/visual-layer.ts): the hero's brand plate gives way to the product's loop or,
 * without one, its approved hero screen ("product-hero-visual"). Either is above the fold, so it takes
 * fetch priority (the LCP candidate). Products with neither keep their infographic. LoopPlayer scans the
 * loops once at mount, so it lives here in the page body, not in a layout that outlives a navigation.
 */
export function ProductDetail({ slug, content, locale }: { slug: string; content: ProductNode[]; locale: Locale }) {
  const final = content.findIndex((node) => typeof node === "object" && "el" in node && node.el === "section" && (node as { cls?: string }).cls === "final");
  const at = final < 0 ? content.length : final;
  const withContext: ProductNode[] = [...content.slice(0, at), { slot: "product-context" }, ...content.slice(at)];
  const withHero = withProductHeroVisual(withContext, slug);
  const first = withHero.findIndex((node) => typeof node === "object" && "el" in node && node.el === "section");
  const withFlow: ProductNode[] = first < 0
    ? withHero
    : [...withHero.slice(0, first + 1), { slot: "v53-flow" }, { slot: "v53-sim" }, ...withHero.slice(first + 1)];
  const rendered = slug === "content-calendar" ? withCalendarScreens(withFlow) : withFlow;
  return (
    <ContentTree
      content={rendered}
      locale={locale}
      slots={{
        "product-demo": (
          <>
            <ProductScreens id={slug} locale={locale} />
            <ProductProcess id={slug} locale={locale} />
            <ProductVideo id={slug} locale={locale} />
          </>
        ),
        "product-film": <ProductFilm locale={locale} />,
        "product-video-studio": <ProductVideo id="content-studio" locale={locale} />,
        "product-context": <ProductContextSection slug={slug} name={pageName(v52MetaDoc(locale, `products/${slug}`).title)} locale={locale} />,
        "product-hero-visual": <div className="vl-hero-visual"><ProductHeroStage slug={slug} locale={locale} /></div>,
        "v53-flow": <ApprovalFlow locale={locale} steps={productHowSteps(slug, locale)} />,
        "v53-sim": <ProductSimulator slug={slug} locale={locale} />,
        "v53-calendar-screens": <CalendarScreens locale={locale} />,
      }}
    />
  );
}

const isEl = (n: TreeNode | undefined): n is TreeElementNode => typeof n === "object" && n !== null && "el" in n;

/** Put the calendar graphic into #p-screens, which otherwise has review steps and no visual. */
function withCalendarScreens(tree: ProductNode[]): ProductNode[] {
  return tree.map((node) => {
    if (!isEl(node) || node.id !== "p-screens") return node;
    const container = node.c?.find((child) => isEl(child) && child.cls === "container");
    if (!container || !isEl(container)) return node;
    return {
      ...node,
      c: [{ ...container, c: [...(container.c ?? []), { slot: "v53-calendar-screens" }] }],
    };
  });
}
