import { createElement, type ReactNode } from "react";
import type { Locale } from "@/lib/i18n";
import { isFaq, type ProductNode } from "@/lib/v52/pages/products";

/**
 * A v5.2 product detail page as a component (R9). The pages are near-bespoke, so the content is a tree
 * of nodes from a closed vocabulary (lib/v52/pages/products.ts) and this renders it with the same
 * elements and class names the catalog's locked HTML used, so the existing v5.2 styles apply. FAQ
 * blocks are data; booking links go to the on-site form (audit fix 2) directly.
 */
export function ProductDetail({ content, locale }: { content: ProductNode[]; locale: Locale }) {
  return <>{renderNodes(content, locale)}</>;
}

function renderNodes(nodes: ProductNode[], locale: Locale): ReactNode[] {
  return nodes.map((node, i) => renderNode(node, locale, i));
}

function renderNode(node: ProductNode, locale: Locale, key: number): ReactNode {
  if (typeof node === "string") return node;
  if (isFaq(node)) {
    return (
      <div className="faq" key={key}>
        {node.faq.map((item, i) => (
          <details className="faq-item" key={i}>
            <summary>{item.q}</summary>
            <p>{item.a}</p>
          </details>
        ))}
      </div>
    );
  }
  const props: Record<string, string | number> = { key };
  if (node.cls) props.className = node.cls;
  if (node.id) props.id = node.id;
  if (node.role) props.role = node.role;
  if (node.label) props["aria-label"] = node.label;
  if (node.el === "a") props.href = node.book ? `/${locale}/contact#book` : node.href!;
  return createElement(node.el, props, ...(node.c ? renderNodes(node.c, locale) : []));
}
