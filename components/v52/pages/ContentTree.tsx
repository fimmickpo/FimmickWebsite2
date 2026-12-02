import { createElement, Fragment, type CSSProperties, type ReactNode } from "react";
import type { Locale } from "@/lib/i18n";
import { isFaq, isSlot, type TreeNode } from "@/lib/v52/pages/tree";

/**
 * Renders an R9 content tree (lib/v52/pages/tree.ts) with the same elements, class names and
 * attributes the catalog's locked HTML used, so the existing v5.2 styles apply. FAQ blocks are data;
 * booking links go to the on-site form (audit fix 2) directly. Slot nodes render the component the
 * caller passes for that name (the scan and booking forms).
 */
export function ContentTree({ content, locale, slots = {} }: { content: TreeNode[]; locale: Locale; slots?: Record<string, ReactNode> }) {
  return <>{renderNodes(content, locale, slots)}</>;
}

type Slots = Record<string, ReactNode>;

function renderNodes(nodes: TreeNode[], locale: Locale, slots: Slots): ReactNode[] {
  return nodes.map((node, i) => renderNode(node, locale, slots, i));
}

/** HTML attribute names React spells differently. */
const REACT_NAME: Record<string, string> = { tabindex: "tabIndex", for: "htmlFor", playsinline: "playsInline", "stroke-width": "strokeWidth", fetchpriority: "fetchPriority" };
/** Boolean attributes: present in the approved HTML means on (React writes them back as name=""). */
const BOOLEAN = new Set(["disabled", "hidden", "checked", "required", "muted", "playsinline"]);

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

function renderNode(node: TreeNode, locale: Locale, slots: Slots, key: number): ReactNode {
  if (typeof node === "string") return node;
  if (isSlot(node)) {
    if (!(node.slot in slots)) throw new Error(`ContentTree: no component for slot "${node.slot}"`);
    return <Fragment key={key}>{slots[node.slot]}</Fragment>;
  }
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
  for (const [k, v] of Object.entries(node.attrs ?? {})) props[REACT_NAME[k] ?? k] = BOOLEAN.has(k) ? true : v;
  if (node.el === "a") props.href = node.book ? `/${locale}/contact#book` : node.href!;
  if (node.el === "img" && node.cls?.split(" ").includes("infographic")) return infographic(props, locale, key);
  return createElement(node.el, props, ...(node.c ? renderNodes(node.c, locale, slots) : []));
}

const OPEN_DIAGRAM: Record<Locale, string> = { en: "Open the full-size diagram", "zh-hant": "查看完整圖表", "zh-hans": "查看完整图表" };

/**
 * An infographic is a 1200-unit SVG whose body text is 20 units, so in a narrow column or on a phone it
 * renders at 6–8 px. It links to its own file (readable and zoomable at any size) and, while the frame
 * is too narrow to read, says so under the picture (a container query in v52-pages.css hides the line
 * once the frame is wide enough). The image keeps its alt text; the link's name is the alt plus the cue.
 */
function infographic(props: Record<string, unknown>, locale: Locale, key: number): ReactNode {
  const { key: _key, ...img } = props;
  void _key;
  return (
    <a className="infographic-frame" href={String(img.src)} key={key}>
      {createElement("img", { ...img, loading: "lazy", decoding: "async" })}
      <span className="infographic-open">{OPEN_DIAGRAM[locale]}</span>
    </a>
  );
}
