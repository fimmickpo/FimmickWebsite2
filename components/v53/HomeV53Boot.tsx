"use client";

import { useEffect } from "react";

/** Loads the approved v5.3 homepage interactions after the markup is in the document. */
export function HomeV53Boot({ locale }: { locale: "en" | "zh-hant" }) {
  useEffect(() => {
    const existing = document.querySelector<HTMLScriptElement>(`script[data-v53-home="${locale}"]`);
    if (existing) return;
    const script = document.createElement("script");
    script.src = `/v53/home-${locale}.js`;
    script.async = false;
    script.dataset.v53Home = locale;
    document.body.appendChild(script);
    return () => {
      script.remove();
      delete (window as Window & { __FIMMICK_V53_HOME__?: boolean }).__FIMMICK_V53_HOME__;
    };
  }, [locale]);
  return null;
}
