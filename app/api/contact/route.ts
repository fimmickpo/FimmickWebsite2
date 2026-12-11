import { parseCallLead } from "@/lib/lead";
import { createLeadHandler, methodNotAllowed } from "@/lib/lead-handler";

/**
 * POST /api/contact: the "Book a 20-minute consultation" request form on /contact#book (lib/v52/booking.ts).
 * Delivery, rate limit, honeypot and the no-JavaScript 303 to #book-sent / #book-error are in
 * lib/lead-handler.ts.
 */
export const dynamic = "force-dynamic";

export const POST = createLeadHandler({ type: "call_request", page: "/contact", anchor: "book", log: "api/contact", parse: parseCallLead });

export const GET = methodNotAllowed;
