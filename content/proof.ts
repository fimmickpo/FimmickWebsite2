/**
 * Proof on the site (audit R4): client logos, testimonials and anonymised outcomes. EMPTY until the team
 * supplies approved material; while every list is empty nothing renders. Rules, checked by
 * tests/unit/proof.test.ts:
 *   - every entry records who approved it and when (approval.by, approval.date YYYY-MM-DD);
 *   - logos and testimonials also record the client's permission (approval.permission: where it is kept);
 *   - an outcome carries its date and its source (what the figure was measured from), and says it is
 *     anonymised unless the client approved naming it;
 *   - all copy passes the brand guideline scan (no "!", 您 not 你, no guarantees or hype), en + zh-Hant;
 *     zh-Hans is converted (lib/hans.ts), never written here.
 * Testimonials are shown as quotes only: no Review / AggregateRating structured data (Google ignores
 * self-serving reviews, and the guideline asks for genuine, attributable statements).
 */
export type ProofText = { en: string; "zh-hant": string };
export type Approval = { by: string; date: string; permission?: string };

export type ProofLogo = { name: string; src: string; width: number; height: number; approval: Approval };
export type Testimonial = { quote: ProofText; person: string; role: ProofText; company?: string; approval: Approval };
export type Outcome = { figure: string; label: ProofText; context: ProofText; measured: string; source: ProofText; named?: string; approval: Approval };
export type Proof = { logos: ProofLogo[]; testimonials: Testimonial[]; outcomes: Outcome[] };

export const PROOF: Proof = {
  logos: [],
  testimonials: [],
  outcomes: [],
};

/** Section copy, drafted to the guideline; pending sign-off with the first entries. */
export const NEW_PROOF_COPY_FOR_APPROVAL = {
  eyebrow: { en: "Results", "zh-hant": "成果" },
  title: { en: "What clients have seen.", "zh-hant": "客戶見到的成果。" },
  outcomesNote: { en: "Anonymised unless the client approved naming it. Each figure shows when and how it was measured.", "zh-hant": "除非客戶同意具名，否則均以匿名呈現。每項數字均註明量度時間及方法。" },
  measured: { en: "Measured", "zh-hant": "量度時間" },
  source: { en: "Source", "zh-hant": "來源" },
  logosLabel: { en: "Clients", "zh-hant": "客戶" },
} satisfies Record<string, ProofText>;

export const hasProof = (proof: Proof = PROOF) => proof.logos.length + proof.testimonials.length + proof.outcomes.length > 0;
