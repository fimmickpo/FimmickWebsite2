/**
 * Matching and ranking for the site search (components/v52/pages/SiteSearch.tsx). Every word of the query must
 * appear in a page's title or description; title matches rank above description matches, and offer pages
 * (products, solutions, services) rank above archive articles when the words match equally well.
 */
import type { SearchEntry, SearchKind } from "./types";

export const normalize = (text: string) => text.normalize("NFKC").toLowerCase();

/** The query's words. Chinese has no spaces, so a run of Chinese characters is matched as one phrase. */
export const queryWords = (query: string) => normalize(query).split(/[\s,，、;；]+/).filter(Boolean);

const KIND_WEIGHT: Record<SearchKind, number> = {
  product: 3,
  solution: 3,
  service: 3,
  platform: 2,
  industry: 2,
  case: 2,
  overview: 2,
  start: 2,
  company: 1,
  event: 0,
  article: 0,
  policy: -1,
};

const startsWord = (text: string, word: string) => {
  const at = text.indexOf(word);
  return at === 0 || (at > 0 && !/[a-z0-9]/.test(text[at - 1]));
};

export type SearchHit = SearchEntry & { score: number };

export function searchEntries(entries: SearchEntry[], query: string): SearchHit[] {
  const words = queryWords(query);
  if (!words.length) return [];
  const phrase = normalize(query).trim();
  const hits: SearchHit[] = [];
  entries.forEach((entry, order) => {
    const title = normalize(entry.t);
    const description = normalize(entry.d);
    let score = 0;
    for (const word of words) {
      if (title.includes(word)) score += startsWord(title, word) ? 6 : 4;
      else if (description.includes(word)) score += 1;
      else return;
    }
    if (title === phrase) score += 10;
    else if (words.length > 1 && title.includes(phrase)) score += 4;
    // Earlier pages in publicPages order (hubs, then their pages) win ties.
    hits.push({ ...entry, score: score + KIND_WEIGHT[entry.k] - order / 100000 });
  });
  return hits.sort((a, b) => b.score - a.score);
}

/** The text split into plain and matched parts, for highlighting each query word. */
export function highlight(text: string, query: string): { text: string; match: boolean }[] {
  const words = queryWords(query).sort((a, b) => b.length - a.length);
  if (!words.length) return [{ text, match: false }];
  const lower = normalize(text);
  // NFKC can change length (e.g. full-width letters); only highlight when it does not.
  if (lower.length !== text.length) return [{ text, match: false }];
  const marks = new Array<boolean>(text.length).fill(false);
  for (const word of words) {
    let at = lower.indexOf(word);
    while (at !== -1) {
      for (let i = at; i < at + word.length; i++) marks[i] = true;
      at = lower.indexOf(word, at + word.length);
    }
  }
  const out: { text: string; match: boolean }[] = [];
  for (let i = 0; i < text.length; i++) {
    const last = out[out.length - 1];
    if (last && last.match === marks[i]) last.text += text[i];
    else out.push({ text: text[i], match: marks[i] });
  }
  return out;
}
