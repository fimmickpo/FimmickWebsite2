type Labels = { main: string; language: string; home: string; menu: string; closeMenu: string };
export const chromeAria: Record<"en" | "zh-hant" | "zh-hans", Labels>;
export function localiseChromeLabels(html: string, locale: "en" | "zh-hant" | "zh-hans" | null): string;
