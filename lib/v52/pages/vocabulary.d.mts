type Rule = { classes: (string | null)[]; attrs: string[] };
export const VOCABULARY: Record<string, Record<string, Rule>>;
export const LINKS: Record<string, RegExp[]>;
export const SLOTS: Record<string, string[]>;
export function treeProblems(family: string, nodes: unknown[], where?: string): string[];
