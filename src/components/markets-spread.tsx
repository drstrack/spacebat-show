import { useEffect, useState } from "react";
import { renderMarketSpread, type PublicChart } from "@/lib/markets/charts";

export function MarketsSpread({ charts }: { charts: readonly PublicChart[] }) {
  const [open, setOpen] = useState<{ src: string; alt: string } | null>(null);

  useEffect(() => {
    if (!open) return;
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(null);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <>
      <div
        className="markets-page"
        data-testid="markets-spread"
        onClick={(event) => {
          if (
            event.button !== 0 ||
            event.metaKey ||
            event.ctrlKey ||
            event.shiftKey ||
            event.altKey
          ) {
            return;
          }
          const link = (event.target as Element).closest?.("a.markets-frame-link");
          if (!(link instanceof HTMLAnchorElement)) return;
          event.preventDefault();
          const image = link.querySelector("img");
          setOpen({ src: link.href, alt: image?.getAttribute("alt") ?? "" });
        }}
        dangerouslySetInnerHTML={{ __html: renderMarketSpread(charts) }}
      />
      {open ? (
        <div
          className="markets-lightbox"
          role="dialog"
          aria-modal="true"
          aria-label="Full size chart"
          data-testid="markets-lightbox"
          onClick={() => setOpen(null)}
        >
          <img src={open.src} alt={open.alt} />
        </div>
      ) : null}
    </>
  );
}
