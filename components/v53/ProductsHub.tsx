"use client";

import { useMemo, useState } from "react";
import type { Locale } from "@/lib/i18n";
import { HUB_COPY, PRODUCTS, productMarkup, type ProductCat } from "@/lib/v53/product-catalog";

type Filter = "all" | ProductCat;

export type HubCardCopy = { slug: string; name: string; promise: string; desc: string };

export function ProductsHub({ locale, cards }: { locale: Locale; cards: HubCardCopy[] }) {
  const copy = HUB_COPY[locale];
  const graphics = productMarkup(locale).cards;
  const bySlug = Object.fromEntries(cards.map((card) => [card.slug, card]));
  const [filter, setFilter] = useState<Filter>("all");
  const visible = useMemo(
    () => PRODUCTS.filter((p) => filter === "all" || p.cat === filter),
    [filter],
  );
  const filters: { id: Filter; label: string }[] = [
    { id: "all", label: copy.all },
    { id: "growth", label: copy.growth },
    { id: "brand", label: copy.brand },
    { id: "ops", label: copy.ops },
  ];

  return (
    <section className="sec v53-hub" id="pg-all">
      <div className="container">
        <h2>{copy.explore}</h2>
        <div className="v53-filters" role="toolbar" aria-label={copy.filterLabel}>
          {filters.map((item) => (
            <button
              key={item.id}
              type="button"
              className="v53-filter"
              aria-pressed={filter === item.id}
              onClick={() => setFilter(item.id)}
            >
              {item.label}
            </button>
          ))}
        </div>
        <div className="v53-hub-grid">
          {visible.map((product) => {
            const graphic = graphics[product.graphic];
            const card = bySlug[product.slug];
            const n = String(PRODUCTS.indexOf(product) + 1).padStart(2, "0");
            return (
              <article key={product.slug} className="pcard" data-product={product.graphic} data-cat={product.cat}>
                <a className="v53-pcard-link" href={`/${locale}/products/${product.slug}`}>
                  <div className="pg" aria-hidden="true">
                    <div className="vp">
                      <div className="vp-top"><span className="idx">{n} / 12</span></div>
                      <div className="gfx" dangerouslySetInnerHTML={{ __html: graphic.gfx }} />
                    </div>
                  </div>
                  <div className="v53-pcard-body">
                    <p className="svc-name">{card?.promise ?? graphic.cat}</p>
                    <h3>{card?.name ?? graphic.title}</h3>
                    <p className="svc-desc">{card?.desc ?? graphic.desc}</p>
                  </div>
                </a>
              </article>
            );
          })}
        </div>
        <span id="pg-growth" className="v53-anchor" />
        <span id="pg-brand" className="v53-anchor" />
        <span id="pg-ops" className="v53-anchor" />
      </div>
    </section>
  );
}
