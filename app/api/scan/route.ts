import { parseScanLead } from "@/lib/lead";
import { createLeadHandler, methodNotAllowed } from "@/lib/lead-handler";

/**
 * POST /api/scan: the scan-call request form on /scan (lib/v52/scan-form.ts). Delivery, rate limit,
 * honeypot and the no-JavaScript 303 to #lead-sent / #lead-error are in lib/lead-handler.ts.
 */
export const dynamic = "force-dynamic";

export const POST = createLeadHandler({ type: "scan_call_request", page: "/scan", anchor: "lead", log: "api/scan", parse: parseScanLead });

export const GET = methodNotAllowed;
