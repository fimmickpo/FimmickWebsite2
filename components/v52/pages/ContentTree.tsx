import { createElement, type CSSProperties, type ReactNode } from "react";
import type { Locale } from "@/lib/i18n";
import { isFaq, type TreeNode } from "@/lib/v52/pages/tree";

/**
 * Renders an R9 content tree (lib/v52/pages/tree.ts) with the same elements, class names and
 * attributes the catalog's locked HTML used, so the existing v5.2 styles apply. FAQ blocks are data;
 * booking links go to the on-site form (audit fix 2) directly.
 */
export function ContentTree({ content, locale }: { content: TreeNode[]; locale: Locale }) {
  return <>{renderNodes(content, locale)}</>;
}

function renderNodes(nodes: TreeNode[], locale: Locale): ReactNode[] {
  return nodes.map((node, i) => renderNode(node, locale, i));
}

/** "margin-left:12px" → { marginLeft: "12px" } (React writes it back as the same declaration). */
function styleObject(style: string): CSSProperties {
  const out: Record<string, string> = {};
  for (const decl of style.split(";")) {
    const at = decl.indexOf(":");
    if (at < 0) continue;
    out[decl.slice(0, at).trim().replace(/-([a-z])/g, (_, c: string) => c.toUpperCase())] = decl.slice(at + 1).trim();
  }
  return out as CSSProperties;
}

function renderNode(node: TreeNode, locale: Locale, key: number): ReactNode {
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
  const props: Record<string, unknown> = { key };
  if (node.cls) props.className = node.cls;
  if (node.id) props.id = node.id;
  if (node.role) props.role = node.role;
  if (node.label) props["aria-label"] = node.label;
  if (node.labelledby) props["aria-labelledby"] = node.labelledby;
  if (node.lang) props.lang = node.lang;
  if (node.sourceFile) props["data-source-file"] = node.sourceFile;
  if (node.style) props.style = styleObject(node.style);
  if (node.el === "a") props.href = node.book ? `/${locale}/contact#book` : node.href!;
  return createElement(node.el, props, ...(node.c ? renderNodes(node.c, locale) : []));
}
