import { useCallback, useEffect } from "react";
import { createFileRoute, useNavigate, useRouter } from "@tanstack/react-router";
import { CollectionBrowser } from "@/components/collection-browser";
import { MemorabiliaCrew } from "@/components/memorabilia-crew";
import {
  collectionHeadMeta,
  COLLECTION_INTRO,
  pageAfterPerChange,
  readCollectionSearch,
  validateCollectionSearch,
  writeCollectionSearch,
  type CollectionPer,
} from "@/lib/memorabilia/frames";
import { loadMemorabilia } from "@/lib/memorabilia/frames.functions";

export const Route = createFileRoute("/comic/collection")({
  validateSearch: validateCollectionSearch,
  loaderDeps: ({ search }) => readCollectionSearch(search),
  loader: ({ deps }) => loadMemorabilia({ data: deps }),
  staleTime: 0,
  head: ({ loaderData }) => collectionHeadMeta(loaderData?.share ?? null),
  component: CollectionPage,
});

function CollectionPage() {
  const data = Route.useLoaderData();
  const search = Route.useSearch();
  const navigate = useNavigate();
  const router = useRouter();
  const current = readCollectionSearch(search);

  useEffect(() => {
    if (data.requestedPage === data.page) return;
    void navigate({
      to: "/comic/collection",
      search: writeCollectionSearch({ page: data.page, per: data.per, q: data.q }),
      replace: true,
      resetScroll: false,
    });
  }, [data.requestedPage, data.page, data.per, data.q, navigate]);

  const scrollGrid = useCallback(() => {
    const node = document.getElementById("collection-grid");
    if (!node) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    node.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
    if (node instanceof HTMLElement) node.focus({ preventScroll: true });
  }, []);

  const onSearch = useCallback(
    (q: string) => {
      void navigate({
        to: "/comic/collection",
        search: writeCollectionSearch({ page: 1, per: current.per, q }),
        replace: true,
        resetScroll: false,
      });
    },
    [navigate, current.per],
  );

  const onPage = useCallback(
    (page: number, source: "top" | "bottom") => {
      if (page === data.page) return;
      void navigate({
        to: "/comic/collection",
        search: writeCollectionSearch({ page, per: data.per, q: data.q }),
        resetScroll: false,
      }).then(() => {
        if (source === "bottom") requestAnimationFrame(scrollGrid);
      });
    },
    [navigate, data.page, data.per, data.q, scrollGrid],
  );

  const onPer = useCallback(
    (per: CollectionPer, source: "top" | "bottom") => {
      const page = pageAfterPerChange({
        page: data.page,
        from: data.per,
        to: per,
        total: data.matchCount,
      });
      void navigate({
        to: "/comic/collection",
        search: writeCollectionSearch({ page, per, q: data.q }),
        resetScroll: false,
      }).then(() => {
        if (source === "bottom") requestAnimationFrame(scrollGrid);
      });
    },
    [navigate, data.page, data.per, data.matchCount, data.q, scrollGrid],
  );

  const onAdminNavigate = useCallback(
    async (next: { page: number; q: string }) => {
      if (next.page === data.page && next.q === data.q) {
        await router.invalidate();
        return;
      }
      await navigate({
        to: "/comic/collection",
        search: writeCollectionSearch({ page: next.page, per: data.per, q: next.q }),
        resetScroll: false,
      });
    },
    [navigate, router, data.page, data.per, data.q],
  );

  return (
    <article>
      <header className="mx-auto max-w-6xl px-3 pt-6 sm:px-5">
        <div className="panel bg-paper p-6 sm:p-10">
          <span className="caption-box w-fit">John Mulligan</span>
          <h1 className="mt-4 max-w-3xl font-display text-5xl leading-none tracking-wide sm:text-6xl">
            Comic and movie collectibles.
          </h1>
          <p className="mt-5 max-w-2xl text-base leading-relaxed text-muted">{COLLECTION_INTRO}</p>
        </div>
      </header>

      {data.canManage ? (
        <div className="mx-auto max-w-6xl px-3 pt-6 sm:px-5">
          <MemorabiliaCrew
            frames={data.frames}
            total={data.total}
            query={{ page: data.page, per: data.per, q: data.q }}
            onNavigate={onAdminNavigate}
          />
        </div>
      ) : null}

      <section className="mx-auto max-w-6xl px-3 py-6 sm:px-5 sm:py-8">
        <CollectionBrowser
          frames={data.frames}
          matchCount={data.matchCount}
          page={data.page}
          pageCount={data.pageCount}
          per={data.per}
          q={data.q}
          start={data.start}
          end={data.end}
          onSearch={onSearch}
          onPage={onPage}
          onPer={onPer}
        />
      </section>
    </article>
  );
}
