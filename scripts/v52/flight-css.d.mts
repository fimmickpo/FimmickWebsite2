/** One Flight row; offsets are UTF-8 byte offsets in the decoded stream. `lengthStart` and `text` only on length-prefixed rows. */
export type FlightRow = { id: string; tag: string; start: number; lengthStart?: number; textStart: number; end: number; text?: string };
/** A Flight push: type 1 carries text; other types (3: base64 binary, 2: form state) carry other values. */
export type FlightPush = { start: number; end: number } & ({ type: 1; text: string } | { type: 2 | 3; text: unknown });
export function flightPushes(html: string): FlightPush[];
export function headInlinedStyles(html: string): string[];
export function stylesRepeatedInScripts(html: string): boolean;
export function inlinedCssRowIds(flightText: string): string[];
export function decodeFlight(stream: string | Uint8Array): FlightRow[];
export function withoutInlinedCss(html: string): string;
export function flightCssProblem(html: string): string | null;
export function flightCss(cwd: string, options?: { check?: boolean }): { problems: string[]; done: string[] };
