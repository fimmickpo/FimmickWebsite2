export function sha256(text: string): string;
export function inlineScripts(html: string): string[];
export function pageHashes(html: string): string[];
export function policyFor(html: string): string;
export function withCspMeta(html: string): string;
export function builtHtmlFiles(cwd: string): { mode: "legacy" | "adapter"; files: string[] };
