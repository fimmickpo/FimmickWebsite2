import { createHash } from "node:crypto";
import type { Metadata } from "next";
import payload from "@/lib/kh-hans-pins.generated.json";
import { fitDescription, fitTitle } from "@/lib/seo";

type Pin = {
  route: string;
  field: string;
  expectedCount: number;
  before: string;
  oldHash: string;
  literal: string;
  newHash: string;
};

const BRAND_SUFFIX = " | FIMMICK";
const FIELDS = ["title", "meta_desc", "og:title", "og:description", "twitter:title", "twitter:description"];

function hash(text: string) {
  return createHash("sha256").update(text).digest("hex");
}

/** The value the page emits from the source record before a pin replaces it. */
function fittedText(title: string) {
  const fitted = fitTitle(title);
  if (typeof fitted === "string") return { text: fitted, templated: true };
  if (fitted && typeof fitted === "object" && "absolute" in fitted && typeof fitted.absolute === "string") return { text: fitted.absolute, templated: false };
  throw new Error("kh title fit did not produce text");
}

export function sourceEmittedValue(title: string, summary: string, field: string) {
  if (field === "title" || field === "og:title" || field === "twitter:title") {
    const fitted = fittedText(title);
    if (field === "title" && fitted.templated) return `${fitted.text}${BRAND_SUFFIX}`;
    return fitted.text;
  }
  return fitDescription(summary.slice(0, 300));
}

type AuthorizedPayload = {
  applyAuthorized?: boolean;
  entries: Pin[];
};

/** A payload applies only when it was emitted for an authorized pin document. */
export function authorizedPayloadEntries(document: AuthorizedPayload) {
  if (document.applyAuthorized !== true) throw new Error("kh pin payload is not authorized");
  return document.entries;
}

const byKey = new Map<string, Pin>();
for (const entry of authorizedPayloadEntries(payload)) byKey.set(`${entry.route}\t${entry.field}`, entry);

/**
 * Replace the 225 zh-hans fallback title and description fields from the
 * generated payload. The payload is a static import. This module does not
 * read the manifest or the pin file. A pin is emitted only when the source
 * text still matches the payload. Reels titles have no entry. Canonical,
 * notice, and body stay on the base metadata.
 */
export function applyKhHansPins(route: string, source: { title: string; summary: string }, base: Metadata): Metadata {
  const literals: Record<string, string> = {};
  for (const field of FIELDS) {
    const pin = byKey.get(`${route}\t${field}`);
    if (!pin) continue;
    const current = sourceEmittedValue(source.title, source.summary, field);
    if (current !== pin.before || hash(current) !== pin.oldHash || hash(pin.literal) !== pin.newHash || pin.expectedCount !== 1) {
      throw new Error(`kh pin drift ${route} ${field}`);
    }
    literals[field] = pin.literal;
  }
  if (!Object.keys(literals).length) return base;
  const next: Metadata = {
    ...base,
    openGraph: base.openGraph ? { ...base.openGraph } : undefined,
    twitter: base.twitter && typeof base.twitter === "object" ? { ...base.twitter } : base.twitter,
  };
  if (literals.title) next.title = { absolute: literals.title };
  if (literals.meta_desc) next.description = literals.meta_desc;
  if (next.openGraph) {
    if (literals["og:title"]) next.openGraph.title = literals["og:title"];
    if (literals["og:description"]) next.openGraph.description = literals["og:description"];
  }
  if (next.twitter && typeof next.twitter === "object") {
    if (literals["twitter:title"]) next.twitter.title = literals["twitter:title"];
    if (literals["twitter:description"]) next.twitter.description = literals["twitter:description"];
  }
  return next;
}
