import { useEffect, useRef, useState, type FormEvent } from "react";
import { MemorabiliaSpread } from "@/components/memorabilia-spread";
import { Input } from "@/components/ui/input";
import {
  COLLECTION_PER_OPTIONS,
  COLLECTION_SEARCH_DEBOUNCE_MS,
  collectionPageNumbers,
  collectionShowing,
  parseCollectionPer,
  parseCollectionQuery,
  type CollectionPer,
  type PublicFrame,
} from "@/lib/memorabilia/frames";
import { cn } from "@/lib/utils";

export function CollectionBrowser({
  frames,
  matchCount,
  page,
  pageCount,
  per,
  q,
  start,
  end,
  onSearch,
  onPage,
  onPer,
}: {
  frames: readonly PublicFrame[];
  matchCount: number;
  page: number;
  pageCount: number;
  per: CollectionPer;
  q: string;
  start: number;
  end: number;
  onSearch: (query: string) => void;
  onPage: (page: number, source: "top" | "bottom") => void;
  onPer: (per: CollectionPer, source: "top" | "bottom") => void;
}) {
  const [draft, setDraft] = useState(q);
  const focused = useRef(false);

  useEffect(() => {
    if (!focused.current) setDraft(q);
  }, [q]);

  useEffect(() => {
    const next = parseCollectionQuery(draft);
    if (next === q) return;
    const timer = window.setTimeout(() => onSearch(next), COLLECTION_SEARCH_DEBOUNCE_MS);
    return () => window.clearTimeout(timer);
  }, [draft, q, onSearch]);

  function commit(next: string) {
    const query = parseCollectionQuery(next);
    setDraft(query);
    if (query !== q) onSearch(query);
  }

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    commit(draft);
  }

  const noMatches = matchCount === 0 && q.length > 0;
  const pager = {
    page,
    pageCount,
    per,
    start,
    end,
    total: matchCount,
    onPage,
    onPer,
  };

  return (
    <section aria-label="Collection">
      <form
        role="search"
        className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-end"
        onSubmit={onSubmit}
      >
        <label className="block min-w-0 flex-1 text-sm" htmlFor="collection-search">
          Search captions
          <Input
            id="collection-search"
            type="search"
            value={draft}
            placeholder="Batman, statue…"
            autoComplete="off"
            enterKeyHint="search"
            maxLength={200}
            className="mt-2"
            data-testid="collection-search"
            onFocus={() => {
              focused.current = true;
            }}
            onBlur={() => {
              focused.current = false;
            }}
            onChange={(event) => setDraft(event.target.value)}
          />
        </label>
        {q || draft.trim() ? (
          <button
            type="button"
            className={pagerButtonClass(false)}
            data-testid="collection-clear"
            onClick={() => commit("")}
          >
            Clear search
          </button>
        ) : null}
      </form>

      {noMatches ? (
        <div
          className="border-4 border-ink bg-ivory p-6 text-ink shadow-[6px_6px_0_0_var(--color-ink)]"
          role="status"
          data-testid="collection-empty"
        >
          <p className="font-display text-3xl tracking-wide">No frames match “{q}”.</p>
          <p className="mt-2 max-w-xl text-sm leading-relaxed text-muted">
            Try a different caption, or clear the search to see the whole collection.
          </p>
          <button
            type="button"
            className={cn(pagerButtonClass(false), "mt-4")}
            onClick={() => commit("")}
          >
            Clear search
          </button>
        </div>
      ) : (
        <>
          <div id="collection-grid" tabIndex={-1} className="scroll-mt-20 outline-none">
            <CollectionPager placement="top" {...pager} />
            <MemorabiliaSpread frames={frames} />
          </div>
          <CollectionPager placement="bottom" {...pager} />
        </>
      )}
    </section>
  );
}

function CollectionPager({
  placement,
  page,
  pageCount,
  per,
  start,
  end,
  total,
  onPage,
  onPer,
}: {
  placement: "top" | "bottom";
  page: number;
  pageCount: number;
  per: CollectionPer;
  start: number;
  end: number;
  total: number;
  onPage: (page: number, source: "top" | "bottom") => void;
  onPer: (per: CollectionPer, source: "top" | "bottom") => void;
}) {
  const perId = `collection-per-${placement}`;
  const numbers = collectionPageNumbers(page, pageCount);
  const showing = collectionShowing(start, end, total);

  return (
    <div className={cn("grid gap-3", placement === "top" ? "mb-4" : "mt-4")}>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p
          className="font-display text-2xl tracking-wide"
          aria-live={placement === "top" ? "polite" : undefined}
          data-testid={placement === "top" ? "collection-showing" : undefined}
        >
          {showing}
        </p>
        <label className="flex items-center gap-2 text-sm" htmlFor={perId}>
          Per page
          <select
            id={perId}
            value={per === "all" ? "all" : String(per)}
            data-testid={`collection-per-${placement}`}
            className="h-11 min-h-11 min-w-20 border-4 border-ink bg-ivory px-2 font-display text-lg text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-crimson"
            onChange={(event) => onPer(parseCollectionPer(event.target.value), placement)}
          >
            {COLLECTION_PER_OPTIONS.map((option) => (
              <option key={option} value={option}>
                {option === "all" ? "All" : option}
              </option>
            ))}
          </select>
        </label>
      </div>
      {pageCount > 0 ? (
        <nav aria-label={placement === "bottom" ? "Collection pages, bottom" : "Collection pages"}>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              className={pagerButtonClass(false)}
              disabled={page <= 1}
              aria-label="Previous page"
              data-testid={`collection-prev-${placement}`}
              onClick={() => onPage(page - 1, placement)}
            >
              Previous
            </button>
            {numbers.map((item, index) =>
              item === "ellipsis" ? (
                <span
                  key={`gap-${placement}-${index}`}
                  aria-hidden="true"
                  className="px-1 font-display text-2xl leading-none"
                >
                  …
                </span>
              ) : (
                <button
                  key={`${placement}-${item}`}
                  type="button"
                  className={pagerButtonClass(item === page)}
                  aria-current={item === page ? "page" : undefined}
                  aria-label={`Page ${item}`}
                  data-testid={`collection-page-${item}-${placement}`}
                  onClick={() => onPage(item, placement)}
                >
                  {item}
                </button>
              ),
            )}
            <button
              type="button"
              className={pagerButtonClass(false)}
              disabled={page >= pageCount}
              aria-label="Next page"
              data-testid={`collection-next-${placement}`}
              onClick={() => onPage(page + 1, placement)}
            >
              Next
            </button>
          </div>
        </nav>
      ) : null}
    </div>
  );
}

function pagerButtonClass(current: boolean): string {
  return cn(
    "inline-flex min-h-11 min-w-11 items-center justify-center border-4 border-ink px-3 font-display text-lg uppercase tracking-wide",
    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-crimson focus-visible:ring-offset-2 focus-visible:ring-offset-paper",
    "disabled:pointer-events-none disabled:opacity-40",
    current ? "bg-ink text-paper" : "bg-paper text-ink",
  );
}
