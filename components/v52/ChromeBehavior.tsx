"use client";

import { useEffect, useLayoutEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { stripLocale } from "@/lib/i18n";
import { safeQueryForLocaleSwitch } from "@/lib/safe-query";
import { encodePathSegment } from "@/lib/v52/server-pathname";

const useClientLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;

/** Dropdowns, mobile menu, sticky bar, language links, static forms, and the locked hero script. */
export function ChromeBehavior() {
  const pathname = usePathname() || "/en";
  const router = useRouter();
  useClientLayoutEffect(() => {
    const { locale, rest } = stripLocale(pathname);
    const current = locale ?? "en";
    const suffix = () => `${safeQueryForLocaleSwitch(window.location.search)}${window.location.hash}`;
    const pathFor = (code: string) => {
      if (rest === "/") return `/${code}`;
      const encoded = rest
        .split("/")
        .map((piece) => (piece ? encodePathSegment(piece) : piece))
        .join("/");
      return `/${code}${encoded}`;
    };
    const cleanups: Array<() => void> = [];
    document.querySelectorAll<HTMLElement>(".lang, .mm-lang").forEach((nav) => {
      nav.querySelectorAll<HTMLAnchorElement>("a").forEach((link) => {
        const code = link.lang === "zh-Hant" ? "zh-hant" : link.lang === "zh-Hans" ? "zh-hans" : "en";
        const live = () => `${pathFor(code)}${suffix()}`;
        const refresh = () => {
          const href = live();
          if (link.getAttribute("href") !== href) link.setAttribute("href", href);
          if (code === current) {
            if (link.getAttribute("aria-current") !== "true") link.setAttribute("aria-current", "true");
          } else if (link.hasAttribute("aria-current")) link.removeAttribute("aria-current");
        };
        refresh();
        const onClick = (event: MouseEvent) => {
          if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.defaultPrevented) return;
          const href = live();
          // A fragment has to survive the locale change. The App Router history
          // write drops it on an unprefetched navigation, so the browser follows
          // the anchor, which already carries the query and the hash.
          if (href.includes("#")) return;
          event.preventDefault();
          router.push(href);
        };
        link.addEventListener("pointerdown", refresh);
        link.addEventListener("focus", refresh);
        link.addEventListener("click", onClick);
        cleanups.push(() => {
          link.removeEventListener("pointerdown", refresh);
          link.removeEventListener("focus", refresh);
          link.removeEventListener("click", onClick);
        });
      });
    });
    return () => cleanups.forEach((fn) => fn());
  }, [pathname, router]);
  useEffect(() => {
    const header = document.querySelector<HTMLElement>(".site-header");
    const onScroll = () => header?.classList.toggle("is-scrolled", window.scrollY > 4);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });

    const cleanups: Array<() => void> = [];
    document.querySelectorAll<HTMLButtonElement>(".nav-item>button").forEach((button) => {
      const onClick = () => {
        const item = button.parentElement;
        if (!item) return;
        const open = !item.classList.contains("is-open");
        document.querySelectorAll(".nav-item").forEach((node) => {
          node.classList.remove("is-open");
          node.querySelector("button")?.setAttribute("aria-expanded", "false");
        });
        if (open) {
          item.classList.add("is-open");
          button.setAttribute("aria-expanded", "true");
        }
      };
      button.addEventListener("click", onClick);
      cleanups.push(() => button.removeEventListener("click", onClick));
    });

    const menu = document.getElementById("mm");
    const ham = document.querySelector<HTMLButtonElement>(".hamburger");
    const setMenu = (open: boolean, focusOpener = false) => {
      menu?.classList.toggle("is-open", open);
      ham?.setAttribute("aria-expanded", String(open));
      document.body.dataset.menuOpen = open ? "true" : "false";
      document.body.style.overflow = open ? "hidden" : "";
      if (!open && focusOpener) ham?.focus();
    };
    setMenu(false);
    const closer = menu?.querySelector<HTMLButtonElement>(".mm-close");
    const openMenu = () => {
      setMenu(true);
      closer?.focus({ preventScroll: true });
    };
    const closeMenu = () => setMenu(false, true);
    ham?.addEventListener("click", openMenu);
    closer?.addEventListener("click", closeMenu);
    if (ham) cleanups.push(() => ham.removeEventListener("click", openMenu));
    if (closer) cleanups.push(() => closer.removeEventListener("click", closeMenu));
    const onResize = () => {
      if (window.innerWidth >= 1024) setMenu(false);
    };
    window.addEventListener("resize", onResize);
    cleanups.push(() => window.removeEventListener("resize", onResize));
    menu?.querySelectorAll<HTMLButtonElement>("button.mm-row").forEach((row) => {
      // The catalog markup carries an inline toggle for the same click. Two toggles cancel out and
      // the section never opens, so this listener is the only one once the page is hydrated.
      row.removeAttribute("onclick");
      row.onclick = null;
      const onClick = () => {
        const group = row.parentElement;
        if (!group) return;
        group.classList.toggle("is-collapsed");
        row.setAttribute("aria-expanded", String(!group.classList.contains("is-collapsed")));
      };
      row.addEventListener("click", onClick);
      cleanups.push(() => row.removeEventListener("click", onClick));
    });

    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Tab" && menu?.classList.contains("is-open")) {
        const stops = Array.from(menu.querySelectorAll<HTMLElement>('a[href], button:not(:disabled)'))
          .filter((element) => element.tabIndex >= 0 && element.getClientRects().length > 0);
        const first = stops.at(0);
        const last = stops.at(-1);
        const boundary = event.shiftKey ? first : last;
        if (document.activeElement === boundary || !menu.contains(document.activeElement)) {
          event.preventDefault();
          (event.shiftKey ? last : first)?.focus();
        }
        return;
      }
      if (event.key !== "Escape") return;
      if (menu?.classList.contains("is-open")) {
        setMenu(false, true);
        return;
      }
      const openItem = document.querySelector(".nav-item.is-open");
      if (!openItem) return;
      openItem.classList.remove("is-open");
      const button = openItem.querySelector("button");
      button?.setAttribute("aria-expanded", "false");
      button?.focus();
    };
    const onFocus = (event: FocusEvent) => {
      document.querySelectorAll(".nav-item.is-open").forEach((item) => {
        if (!item.contains(event.target as Node)) {
          item.classList.remove("is-open");
          item.querySelector("button")?.setAttribute("aria-expanded", "false");
        }
      });
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("focusin", onFocus);
    cleanups.push(() => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("focusin", onFocus);
      document.body.style.overflow = "";
      delete document.body.dataset.menuOpen;
    });

    const bar = document.getElementById("stickybar");
    const cta = document.getElementById("hero-cta");
    let observer: IntersectionObserver | undefined;
    if (bar && cta) {
      observer = new IntersectionObserver(([entry]) => {
        bar.classList.toggle("is-visible", !entry.isIntersecting && entry.boundingClientRect.top < 0);
      });
      observer.observe(cta);
    }

    document.querySelectorAll<HTMLFormElement>('form[data-static="true"]').forEach((form) => {
      const onSubmit = (event: Event) => {
        event.preventDefault();
        event.stopPropagation();
      };
      form.addEventListener("submit", onSubmit, true);
      cleanups.push(() => form.removeEventListener("submit", onSubmit, true));
    });
    document.querySelectorAll<HTMLElement>("[data-unwired]").forEach((link) => {
      const onClick = (event: Event) => {
        event.preventDefault();
        event.stopPropagation();
      };
      link.addEventListener("click", onClick);
      cleanups.push(() => link.removeEventListener("click", onClick));
    });

    // The hero has its own font slice. Load the other glyphs when the visitor
    // reaches a catalog section, opens navigation, or tabs into the page.
    if (pathname === "/zh-hant") {
      const bodyFont = document.createElement("link");
      bodyFont.rel = "stylesheet";
      bodyFont.href = "/assets/hero/home-hant-body.css";
      const loadBodyFont = () => {
        if (!bodyFont.isConnected) document.head.appendChild(bodyFont);
        sections.disconnect();
      };
      const sections = new IntersectionObserver((entries) => {
        if (entries.some((entry) => entry.intersectionRatio >= 0.01)) loadBodyFont();
      }, { threshold: 0.01 });
      document.querySelectorAll(".c2-hero ~ section, footer").forEach((section) => sections.observe(section));
      document.addEventListener("focusin", loadBodyFont, { once: true });
      document.addEventListener("pointerdown", loadBodyFont, { once: true });
      cleanups.push(() => {
        sections.disconnect();
        document.removeEventListener("focusin", loadBodyFont);
        document.removeEventListener("pointerdown", loadBodyFont);
        bodyFont.remove();
      });
    }

    let heroScript: HTMLScriptElement | undefined;
    let blobUrl = "";
    if (document.querySelector(".c2-hero")) {
      heroScript = document.createElement("script");
      fetch("/hero-c2.js")
        .then((res) => res.text())
        .then((code) => {
          blobUrl = URL.createObjectURL(new Blob([code], { type: "text/javascript" }));
          if (!heroScript) return;
          heroScript.src = blobUrl;
          document.body.appendChild(heroScript);
        })
        .catch(() => undefined);
    }

    return () => {
      window.removeEventListener("scroll", onScroll);
      observer?.disconnect();
      cleanups.forEach((fn) => fn());
      heroScript?.remove();
      if (blobUrl) URL.revokeObjectURL(blobUrl);
    };
  }, [pathname]);
  return null;
}
