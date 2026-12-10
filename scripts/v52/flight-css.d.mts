export type FlightRow = { id: string; tag: string; start: number; lengthStart?: number; textStart: number; end: number; text?: string };
export function flightPushes(html: string): { start: number; end: number; type: number; text: string }[];
export function inlinedCssRowIds(flightText: string): string[];
export function decodeFlight(stream: string | Uint8Array): FlightRow[];
export function withoutInlinedCss(html: string): string;
export function flightCssProblem(html: string): string | null;
export function flightCss(cwd: string, options?: { check?: boolean }): { problems: string[]; done: string[] };
