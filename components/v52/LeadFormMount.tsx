"use client";

import { useEffect } from "react";

/** Loads the lead-form enhancement only on pages that actually render a lead form. */
export function LeadFormMount({ formId }: { formId: string }) {
  useEffect(() => {
    let dispose: (() => void) | undefined;
    let cancelled = false;
    import("@/components/v52/LeadFormBehavior").then(({ mountLeadForm }) => {
      if (cancelled) return;
      dispose = mountLeadForm(formId);
    }).catch(() => {});
    return () => {
      cancelled = true;
      dispose?.();
    };
  }, [formId]);
  return null;
}
