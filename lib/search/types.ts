/** Result groups of the site search (lib/search/index.ts KIND). */
export type SearchKind = "product" | "solution" | "service" | "platform" | "industry" | "case" | "article" | "event" | "overview" | "company" | "start" | "policy";

/** One search result: title (t), description (d), locale path (u), result group (k). Short keys keep the index small. */
export type SearchEntry = { t: string; d: string; u: string; k: SearchKind };
