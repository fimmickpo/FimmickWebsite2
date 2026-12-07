"use client";

import { useEffect, useRef } from "react";

/**
 * The /cases hub's Product and Sector chips (content/v52/pages/hubs.json). Without JavaScript they stay
 * disabled and every card shows. With it, they filter the case cards, each marked with its chips' words
 * (lib/v52/pages/cases-hub.ts tagCaseCards), and Sector also filters the case records below
 * (components/v52/pages/CaseLibrary.tsx). Product filters only the case cards: the records are not tagged
 * with the hub's product names.
 */
export function CasesFilters({ text }: { text: { status: string; noCases: string; noRecords: string } }) {
  const status = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    const groups = [...document.querySelectorAll<HTMLElement>(".filters .filter[role=group]")];
    const hubGrid = document.querySelector<HTMLElement>(".ccard[data-sector]")?.parentElement ?? null;
    const library = document.querySelector<HTMLElement>(".case-library");
    if (groups.length !== 2 || !hubGrid || !library) return;
    const [productGroup, sectorGroup] = groups;
    const chips = (group: HTMLElement) => [...group.querySelectorAll<HTMLButtonElement>("button.fchip")];
    const selected = (group: HTMLElement) => {
      const all = chips(group);
      const on = all.find((b) => b.getAttribute("aria-pressed") === "true") ?? all[0];
      return on === all[0] ? null : (on.textContent ?? "").trim();
    };
    const hubCards = [...hubGrid.querySelectorAll<HTMLElement>(".ccard[data-sector]")];
    const records = [...library.querySelectorAll<HTMLElement>(".ccard[data-sector]")];
    const count = library.querySelector<HTMLElement>(".case-library-count");
    const empty = (grid: HTMLElement, message: string, show: boolean) => {
      let note = grid.nextElementSibling instanceof HTMLElement && grid.nextElementSibling.classList.contains("cases-filter-empty") ? grid.nextElementSibling : null;
      if (show && !note) {
        note = document.createElement("p");
        note.className = "cases-filter-empty";
        note.textContent = message;
        grid.after(note);
      }
      if (note) note.hidden = !show;
    };
    const apply = (announce: boolean) => {
      const product = selected(productGroup);
      const sector = selected(sectorGroup);
      let shownCards = 0;
      for (const card of hubCards) {
        const show = (!product || card.dataset.product === product) && (!sector || card.dataset.sector === sector);
        card.hidden = !show;
        if (show) shownCards++;
      }
      let shownRecords = 0;
      for (const card of records) {
        const show = !sector || card.dataset.sector === sector;
        card.hidden = !show;
        if (show) shownRecords++;
      }
      if (count) count.textContent = `(${shownRecords})`;
      empty(hubGrid, text.noCases, shownCards === 0);
      const recordGrid = records[0]?.parentElement;
      if (recordGrid) empty(recordGrid, text.noRecords, shownRecords === 0);
      if (announce && status.current) {
        status.current.textContent = text.status
          .replace("{cards}", String(shownCards))
          .replace("{cardsTotal}", String(hubCards.length))
          .replace("{records}", String(shownRecords))
          .replace("{recordsTotal}", String(records.length));
      }
    };
    const cleanups: Array<() => void> = [];
    for (const group of groups) {
      for (const chip of chips(group)) {
        chip.disabled = false;
        const onClick = () => {
          for (const other of chips(group)) other.setAttribute("aria-pressed", String(other === chip));
          apply(true);
        };
        chip.addEventListener("click", onClick);
        cleanups.push(() => chip.removeEventListener("click", onClick));
      }
    }
    apply(false);
    return () => cleanups.forEach((fn) => fn());
  }, [text]);
  return <p ref={status} className="sr-only" role="status" aria-live="polite" />;
}
