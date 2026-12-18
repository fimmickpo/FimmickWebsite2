import { track } from "@/lib/analytics";
import { ctaMatchesForm, forgetCta, forgetLeadOrigin, leadAttribution, readCta, safeChoice } from "@/lib/analytics/attribution";
import { COMPANY_SIZES, INDUSTRIES, PREFERRED_TIMES, SOURCES, TIMELINES } from "@/lib/lead";

/**
 * Progressive enhancement for one lead form: fetch submission, status messages, consent tracking and
 * validated CRM attribution. Loaded on demand by LeadFormMount so the shared page bundle does not carry
 * form logic on every page.
 */
export function mountLeadForm(formId: string): () => void {
  const form = document.getElementById(formId) as HTMLFormElement | null;
  if (!form || form.dataset.leadForm === undefined) return () => {};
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
    if (form.contains(document.activeElement)) onStart();
    const show = (target: HTMLElement | null) => {
      for (const el of [sent, failed]) el?.classList.toggle("is-shown", el === target);
      target?.focus();
    };
    const onSubmit = async (event: SubmitEvent) => {
      event.preventDefault();
      if (form.dataset.busy) return;
      onStart();
      form.dataset.busy = "true";
      if (button) button.disabled = true;
      form.setAttribute("aria-busy", "true");
      const formData = new FormData(form);
      const companySize = safeChoice(formData.get("company_size"), COMPANY_SIZES);
      const timeline = safeChoice(formData.get("timeline"), TIMELINES);
      const extra =
        leadForm === "scan"
          ? {
              company_size: companySize,
              timeline,
              source: safeChoice(formData.get("source"), SOURCES),
              industry: safeChoice(formData.get("industry"), INDUSTRIES),
            }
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
    return () => {
      form.removeEventListener("focusin", onStart);
      form.removeEventListener("submit", onSubmit);
    };
}
