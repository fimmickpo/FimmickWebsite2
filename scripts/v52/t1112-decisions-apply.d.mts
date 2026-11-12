/** [target, from, to]: target is "page:<id>:<locale>" or "chrome:<locale>". */
export const EDITS: [string, string, string][];
export function applyEdits(catalog: unknown, options?: { dryRun?: boolean }): string[];
