"use client";

import { useEffect, useLayoutEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { track } from "@/lib/analytics";
import { ctaMatchesForm, forgetCta, forgetLeadOrigin, leadAttribution, readCta, safeChoice } from "@/lib/analytics/attribution";
import { stripLocale } from "@/lib/i18n";
import { COMPANY_SIZES, INDUSTRIES, PREFERRED_TIMES, SOURCES, TIMELINES } from "@/lib/lead";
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
      // A Knowledge Hub article with no English version, or a list page number English does not reach,
      // lists no English alternate; its /en URL only redirects, so the English link goes to the English
      // Knowledge Hub (as localeSwitchTarget does).
      if (code === "en" && /^\/knowledge-hub\/(?:page\/\d+|[^/]+)$/.test(rest)) {
        const alternates = [...document.querySelectorAll<HTMLLinkElement>('head link[rel="alternate"][hreflang]')].map((l) => l.hreflang);
        if (alternates.length && !alternates.includes("en")) return "/en/knowledge-hub";
      }
      // The same for a list page number the other Chinese script does not reach.
      if (code !== "en" && /^\/knowledge-hub\/page\/\d+$/.test(rest)) {
        const alternates = [...document.querySelectorAll<HTMLLinkElement>('head link[rel="alternate"][hreflang]')].map((l) => l.hreflang.toLowerCase());
        if (alternates.length && !alternates.includes(code)) return `/${code}/knowledge-hub`;
      }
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
    // The menu is a modal dialog (role="dialog" aria-modal="true"). While it is open, everything
    // outside it is inert, so Tab stays inside and assistive technology does not read the page
    // behind (WCAG 2.4.3 and 2.1.2; audit fix 13). Focus moves into the dialog when it opens.
    let inerted: HTMLElement[] = [];
    const setOutsideInert = (on: boolean) => {
      inerted.forEach((el) => (el.inert = false));
      inerted = [];
      if (!on || !menu) return;
      for (let node: HTMLElement | null = menu; node && node !== document.body; node = node.parentElement) {
        const parent: HTMLElement | null = node.parentElement;
        if (!parent) break;
        for (const sibling of Array.from(parent.children)) {
          if (sibling !== node && sibling instanceof HTMLElement && !sibling.inert && sibling.tagName !== "SCRIPT") {
            sibling.inert = true;
            inerted.push(sibling);
          }
        }
      }
    };
    const setMenu = (open: boolean, focusOpener = false) => {
      // The previous state is read from aria-expanded (the chrome has no inline handlers since R9).
      const wasOpen = ham?.getAttribute("aria-expanded") === "true";
      menu?.classList.toggle("is-open", open);
      ham?.setAttribute("aria-expanded", String(open));
      document.body.dataset.menuOpen = open ? "true" : "false";
      document.body.style.overflow = open ? "hidden" : "";
      setOutsideInert(open);
      if (open && !wasOpen) requestAnimationFrame(() => (menu?.querySelector<HTMLElement>(".mm-close") ?? menu?.querySelector<HTMLElement>("a[href], button"))?.focus());
      if (!open && focusOpener) ham?.focus();
    };
    setMenu(false);
    const closer = menu?.querySelector<HTMLButtonElement>(".mm-close");
    const openMenu = () => setMenu(true);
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
      // The only toggle for this click: the catalog's inline onclick toggles were dropped in R9
      // (components/v52/LocaleChrome.tsx), so two toggles can no longer cancel out.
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
      setOutsideInert(false);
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
    // Lead forms post to their action without JavaScript (303 back to #<status>-sent / #<status>-error;
    // the scan form uses "lead", the contact booking form "book" via data-status).
    // With JavaScript the same request goes through fetch and the same message is shown in place.
    document.querySelectorAll<HTMLFormElement>("form[data-lead-form]").forEach((form) => {
      const leadForm = form.dataset.leadForm || "lead";
      const status = form.dataset.status || "lead";
      const sent = document.getElementById(`${status}-sent`);
      const failed = document.getElementById(`${status}-error`);
      const button = form.querySelector<HTMLButtonElement>('button[type="submit"]');
      const eventContext = (
        extra: { preferred_time?: string; source?: string; industry?: string; company_size?: string; timeline?: string } = {},
      ) => {
        const stored = readCta();
        const origin = stored && ctaMatchesForm(stored, leadForm) ? stored : null;
        return {
          form: leadForm,
          locale: document.documentElement.lang,
          path: location.pathname,
          preferred_time: extra.preferred_time ?? "",
          source: extra.source ?? "",
          industry: extra.industry ?? "",
          company_size: extra.company_size ?? "",
          timeline: extra.timeline ?? "",
          origin_cta: origin?.cta ?? "",
          origin_placement: origin?.placement ?? "",
          origin_path: origin?.path ?? "",
          origin_intent: origin?.intent ?? "",
        };
      };
      let started = false;
      const onStart = () => {
        if (started) return;
        started = true;
        track("form_started", eventContext());
      };
      form.addEventListener("focusin", onStart);
      cleanups.push(() => form.removeEventListener("focusin", onStart));
      const show = (target: HTMLElement | null) => {
        for (const el of [sent, failed]) el?.classList.toggle("is-shown", el === target);
        target?.focus();
      };
      const onSubmit = async (event: SubmitEvent) => {
        event.preventDefault();
        if (form.dataset.busy) return;
        form.dataset.busy = "true";
        if (button) button.disabled = true;
        form.setAttribute("aria-busy", "true");
        const formData = new FormData(form);
        const companySize = safeChoice(formData.get("company_size"), COMPANY_SIZES);
        const timeline = safeChoice(formData.get("timeline"), TIMELINES);
        const extra =
          leadForm === "scan"
            ? { company_size: companySize, timeline, source: safeChoice(formData.get("source"), SOURCES), industry: safeChoice(formData.get("industry"), INDUSTRIES) }
            : leadForm === "call"
              ? { company_size: companySize, timeline, preferred_time: safeChoice(formData.get("preferred_time"), PREFERRED_TIMES) }
              : {};
        const context = eventContext(extra);
        const attribution = leadAttribution(leadForm);
        for (const [key, value] of Object.entries(attribution.fields)) formData.set(key, value);
        try {
          const res = await fetch(form.action, {
            method: "POST",
            headers: { accept: "application/json", "content-type": "application/x-www-form-urlencoded" },
            body: new URLSearchParams(formData as unknown as Record<string, string>).toString(),
          });
          const data = (await res.json().catch(() => ({}))) as { ok?: boolean; delivered?: boolean };
          if (res.ok && data.ok) {
            form.reset();
            form.style.display = "none";
            show(sent);
            if (data.delivered === true) {
              track("lead_submitted", context);
              forgetCta();
              forgetLeadOrigin();
            }
          } else {
            show(failed);
            track("lead_failed", { ...context, status: res.status });
          }
        } catch {
          show(failed);
          track("lead_failed", { ...context, status: 0 });
        } finally {
          delete form.dataset.busy;
          form.removeAttribute("aria-busy");
          if (button) button.disabled = false;
        }
      };
      form.addEventListener("submit", onSubmit);
      cleanups.push(() => form.removeEventListener("submit", onSubmit));
    });
    document.querySelectorAll<HTMLElement>("[data-unwired]").forEach((link) => {
      const onClick = (event: Event) => {
        event.preventDefault();
        event.stopPropagation();
      };
      link.addEventListener("click", onClick);
      cleanups.push(() => link.removeEventListener("click", onClick));
    });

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
