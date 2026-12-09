"use client";

import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import Link from "@/components/AppLink";
import type { Locale } from "@/lib/i18n";
import type { SearchEntry, SearchKind } from "@/lib/search/types";
import { highlight, searchEntries, type SearchHit } from "@/lib/search/match";

export type SiteSearchText = {
  label: string;
  placeholder: string;
  submit: string;
  loading: string;
  failed: string;
  /** "{count} results for “{query}”" */
  results: string;
  /** "1 result for “{query}”" */
  result: string;
  none: string;
  more: string;
  all: string;
  /** Name of the result-type chips. */
  filter: string;
  kinds: Record<SearchKind, string>;
};

const PAGE = 20;

const noSubscribe = () => () => {};
const addressQuery = () => new URLSearchParams(window.location.search).get("q") ?? "";

function Marked({ text, query }: { text: string; query: string }) {
  return (
    <>
      {highlight(text, query).map((part, i) => (part.match ? <mark key={i}>{part.text}</mark> : part.text))}
    </>
  );
}

/**
 * The search box and results of /search. The page renders the form, so without JavaScript it still submits
 * (?q=), and the browse list below stays. With JavaScript the index for this locale (/search-index/{locale}.json,
 * lib/search) is fetched on the first search, results update as the visitor types, and the address keeps ?q=.
 */
export function SiteSearch({ locale, text }: { locale: Locale; text: SiteSearchText }) {
  // A shared or reloaded link (?q=) searches straight away: the query starts from the address (empty while
  // prerendering) until the visitor types.
  const fromAddress = useSyncExternalStore(noSubscribe, addressQuery, () => "");
  const [typed, setTyped] = useState<string | null>(null);
  const query = typed ?? fromAddress;
  const [index, setIndex] = useState<SearchEntry[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [kind, setKind] = useState<SearchKind | null>(null);
  const [shown, setShown] = useState(PAGE);
  const loading = useRef(false);
  const input = useRef<HTMLInputElement>(null);

  // Fetches the index once; state changes only when the response arrives.
  const load = useCallback(() => {
    if (index || loading.current) return;
    loading.current = true;
    fetch(`/search-index/${locale}.json`)
      .then((res) => (res.ok ? (res.json() as Promise<SearchEntry[]>) : Promise.reject(new Error(String(res.status)))))
      .then((entries) => setIndex(entries))
      .catch(() => {
        loading.current = false;
        setFailed(true);
      });
  }, [index, locale]);

  useEffect(() => {
    if (query.trim()) load();
  }, [query, load]);

  // Keep ?q= in the address, so the results can be shared and the back button returns to them. Until the
  // visitor types, the address already holds the query (and while hydrating, query is still the empty
  // server value, which must not clear a shared ?q=).
  useEffect(() => {
    document.documentElement.toggleAttribute("data-searching", Boolean(query.trim()));
    if (typed === null) return;
    const url = new URL(window.location.href);
    if (query.trim()) url.searchParams.set("q", query.trim());
    else url.searchParams.delete("q");
    if (url.href !== window.location.href) window.history.replaceState(window.history.state, "", url);
  }, [query, typed]);

  const hits: SearchHit[] = useMemo(() => (index && query.trim() ? searchEntries(index, query) : []), [index, query]);
  const kinds = useMemo(() => {
    const counts = new Map<SearchKind, number>();
    for (const hit of hits) counts.set(hit.k, (counts.get(hit.k) ?? 0) + 1);
    return [...counts.entries()].sort((a, b) => b[1] - a[1]);
  }, [hits]);
  const filtered = kind ? hits.filter((hit) => hit.k === kind) : hits;
  const q = query.trim();

  let status = "";
  if (q && failed) status = text.failed;
  else if (q && !index) status = text.loading;
  else if (q && index) status = filtered.length === 1 ? text.result.replace("{query}", q) : text.results.replace("{count}", String(filtered.length)).replace("{query}", q);

  return (
    <div className="site-search">
      <form
        role="search"
        className="site-search-form"
        action={`/${locale}/search`}
        method="get"
        onSubmit={(event) => {
          event.preventDefault();
          load();
          input.current?.blur();
        }}
      >
        <label htmlFor="site-search-q" className="site-search-label">
          {text.label}
        </label>
        <div className="site-search-row">
          <input
            ref={input}
            id="site-search-q"
            name="q"
            type="search"
            autoComplete="off"
            enterKeyHint="search"
            placeholder={text.placeholder}
            value={query}
            onFocus={load}
            onChange={(event) => {
              setTyped(event.target.value);
              setFailed(false);
              setKind(null);
              setShown(PAGE);
              load();
            }}
          />
          <button type="submit" className="btn btn-primary">
            {text.submit}
          </button>
        </div>
      </form>

      <p className="site-search-status" role="status" aria-live="polite">
        {status}
      </p>

      {q && index && hits.length > 0 && kinds.length > 1 ? (
        <div className="filter site-search-kinds" role="group" aria-label={text.filter}>
          <button type="button" className="fchip" aria-pressed={kind === null} onClick={() => (setKind(null), setShown(PAGE))}>
            {text.all} ({hits.length})
          </button>
          {kinds.map(([k, count]) => (
            <button key={k} type="button" className="fchip" aria-pressed={kind === k} onClick={() => (setKind(k), setShown(PAGE))}>
              {text.kinds[k]} ({count})
            </button>
          ))}
        </div>
      ) : null}

      {q && index && hits.length === 0 ? <p className="site-search-none">{text.none}</p> : null}

      {q && index && filtered.length > 0 ? (
        <ol className="site-search-results">
          {filtered.slice(0, shown).map((hit) => (
            <li key={hit.u} className="site-search-hit">
              <span className="site-search-kind">{text.kinds[hit.k]}</span>
              <h2 className="site-search-title">
                <Link href={hit.u}>
                  <Marked text={hit.t} query={q} />
                </Link>
              </h2>
              {hit.d ? (
                <p className="site-search-desc">
                  <Marked text={hit.d} query={q} />
                </p>
              ) : null}
            </li>
          ))}
        </ol>
      ) : null}

      {q && index && filtered.length > shown ? (
        <p className="site-search-more">
          <button type="button" className="btn btn-secondary" onClick={() => setShown((n) => n + PAGE)}>
            {text.more}
          </button>
        </p>
      ) : null}
    </div>
  );
}
