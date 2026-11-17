/** [target, from, to]: target is "page:<id>:<locale>[:<field>]", "hans:<id>:<field>" or "chrome:<locale>". */
export const EDITS: [string, string, string][];
export const SUPERSEDED: Set<string>;
export function applyEdits(catalog: unknown, options?: { dryRun?: boolean }): string[];
