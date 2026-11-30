"use client";

import { useEffect } from "react";

/**
 * Marks each screen card as entered the first time it scrolls into view. The hidden start state only
 * applies under html.js and without reduced motion (CSS), so a card is never hidden without this script.
 */
export function ScreenReveal() {
  useEffect(() => {
    const cards = Array.from(document.querySelectorAll<HTMLElement>("[data-screen-card]:not([data-in])"));
    if (!("IntersectionObserver" in window)) {
      cards.forEach((c) => c.setAttribute("data-in", ""));
      return;
    }
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) {
        if (!e.isIntersecting) continue;
        e.target.setAttribute("data-in", "");
        io.unobserve(e.target);
      }
    }, { threshold: 0.12 });
    cards.forEach((c) => io.observe(c));
    return () => io.disconnect();
  }, []);
  return null;
}
