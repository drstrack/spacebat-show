import { upload } from "@vercel/blob/client";
import { useRouter } from "@tanstack/react-router";
import { useRef, useState, type ChangeEvent, type FormEvent } from "react";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { getBearerToken } from "@/lib/auth/client";
import { stripLocationMetadata } from "@/lib/memorabilia/gps";
import {
  CAPTION_MAX,
  MARKETS_MAX_BYTES,
  MARKETS_SIZE_ERROR,
  marketsPathname,
  TITLE_MAX,
  type PublicChart,
} from "@/lib/markets/charts";
import {
  deleteMarket,
  editMarketText,
  moveMarket,
  placeMarket,
  recordMarket,
  replaceMarket,
} from "@/lib/markets/charts.functions";
import { parseChartPosition } from "@/lib/markets/position";

/** Same field chrome as the Tech description textarea. */
const DESCRIPTION_FIELD =
  "mt-2 w-full rounded-xs border-4 border-ink bg-ivory px-4 py-3 text-base text-ink shadow-[4px_4px_0_0_var(--color-ink)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-crimson";

const HEIC_JPEG_QUALITY = 0.95;
const ACCEPT =
  "image/jpeg,image/png,image/webp,image/gif,image/heic,image/heif,.jpg,.jpeg,.png,.webp,.gif,.heic,.heif";

function errorText(err: unknown, fallback: string): string {
  if (err instanceof Error && err.message) return err.message;
  if (typeof err === "object" && err && "message" in err && typeof err.message === "string") {
    return err.message;
  }
  return fallback;
}

function isHeic(file: File): boolean {
  const type = file.type.toLowerCase();
  return (
    type === "image/heic" ||
    type === "image/heif" ||
    type === "image/heic-sequence" ||
    type === "image/heif-sequence" ||
    /\.heic$/i.test(file.name) ||
    /\.heif$/i.test(file.name)
  );
}

function contentTypeFor(file: File): string {
  if (isHeic(file)) return "image/heic";
  const type = file.type.toLowerCase();
  if (type === "image/jpg") return "image/jpeg";
  if (type) return type;
  const name = file.name.toLowerCase();
  if (name.endsWith(".png")) return "image/png";
  if (name.endsWith(".webp")) return "image/webp";
  if (name.endsWith(".gif")) return "image/gif";
  if (name.endsWith(".heic") || name.endsWith(".heif")) return "image/heic";
  return "image/jpeg";
}

function extensionFor(type: string, name: string): "jpg" | "png" | "gif" | "webp" | "heic" {
  if (type === "image/png" || name.toLowerCase().endsWith(".png")) return "png";
  if (type === "image/webp" || name.toLowerCase().endsWith(".webp")) return "webp";
  if (type === "image/gif" || name.toLowerCase().endsWith(".gif")) return "gif";
  if (
    type === "image/heic" ||
    type === "image/heif" ||
    /\.heic$/i.test(name) ||
    /\.heif$/i.test(name)
  ) {
    return "heic";
  }
  return "jpg";
}

async function prepareUpload(file: File): Promise<{ display: File; original: File | null }> {
  if (isHeic(file)) {
    const heic2any = (await import("heic2any")).default;
    const converted = await heic2any({
      blob: file,
      toType: "image/jpeg",
      quality: HEIC_JPEG_QUALITY,
    });
    const blob = Array.isArray(converted) ? converted[0] : converted;
    if (!blob) throw new Error("Couldn't prepare that HEIC.");
    const stem = file.name.replace(/\.[^.]+$/, "") || "chart";
    return {
      display: new File([blob], `${stem}.jpg`, { type: "image/jpeg" }),
      original: file,
    };
  }
  const type = contentTypeFor(file);
  if (type === "image/jpeg" || type === "image/png") {
    const bytes = new Uint8Array(await file.arrayBuffer());
    const stripped = stripLocationMetadata(bytes, type);
    if (stripped === bytes) return { display: file, original: null };
    const copy = new ArrayBuffer(stripped.byteLength);
    new Uint8Array(copy).set(stripped);
    return {
      display: new File([copy], file.name, { type }),
      original: null,
    };
  }
  return { display: file, original: null };
}

async function imageSize(file: File): Promise<{ width: number; height: number } | null> {
  if (typeof createImageBitmap !== "function") return null;
  try {
    const bitmap = await createImageBitmap(file);
    const size = { width: bitmap.width, height: bitmap.height };
    bitmap.close();
    if (size.width < 1 || size.height < 1) return null;
    return size;
  } catch {
    return null;
  }
}

export function MarketsDesk({ charts }: { charts: readonly PublicChart[] }) {
  const router = useRouter();
  const replaceRef = useRef<HTMLInputElement>(null);
  const replaceId = useRef<string | null>(null);
  const [title, setTitle] = useState("");
  const [caption, setCaption] = useState("");
  const [position, setPosition] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState("");
  const [pending, setPending] = useState<PublicChart | null>(null);
  const [editing, setEditing] = useState<string | null>(null);
  const [titleDraft, setTitleDraft] = useState("");
  const [captionDraft, setCaptionDraft] = useState("");

  async function refresh() {
    await router.invalidate();
  }

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    const form = event.currentTarget;
    const input = form.elements.namedItem("file");
    const picked = input instanceof HTMLInputElement ? input.files?.[0] : undefined;
    if (!title.trim()) {
      setError("Add a title.");
      return;
    }
    if (!picked) {
      setError("Choose a chart.");
      return;
    }
    if (picked.size > MARKETS_MAX_BYTES) {
      setError(MARKETS_SIZE_ERROR);
      return;
    }
    const parsedPosition = parseChartPosition(position, { allowBlank: true });
    if (!parsedPosition.ok) {
      setError(parsedPosition.error);
      return;
    }
    setBusy("add");
    try {
      const prepared = await prepareUpload(picked);
      if (prepared.display.size > MARKETS_MAX_BYTES) {
        setError(MARKETS_SIZE_ERROR);
        return;
      }
      if (prepared.original && prepared.original.size > MARKETS_MAX_BYTES) {
        setError(MARKETS_SIZE_ERROR);
        return;
      }
      const size = await imageSize(prepared.display);
      try {
        await uploadToBlob(prepared, title, caption, size, parsedPosition.position);
      } catch (err) {
        if (!(await blobStoreIsOff(err))) throw err;
        await uploadDirect(prepared, title, caption, undefined, parsedPosition.position);
      }
      setTitle("");
      setCaption("");
      setPosition("");
      form.reset();
      await refresh();
    } catch (err) {
      setError(errorText(err, "Couldn't add that chart."));
    } finally {
      setBusy("");
    }
  }

  async function place(chart: PublicChart, raw: string) {
    setError("");
    const parsed = parseChartPosition(raw);
    if (!parsed.ok || parsed.position == null) {
      setError(parsed.ok ? "Position # has to be a whole number." : parsed.error);
      return;
    }
    setBusy(chart.id);
    try {
      await placeMarket({ data: { id: Number(chart.id), position: parsed.position } });
      await refresh();
    } catch (err) {
      setError(errorText(err, "Couldn't move that chart."));
    } finally {
      setBusy("");
    }
  }

  async function move(chart: PublicChart, direction: "earlier" | "later") {
    setError("");
    setBusy(chart.id);
    try {
      await moveMarket({ data: { id: Number(chart.id), direction } });
      await refresh();
    } catch (err) {
      setError(errorText(err, "Couldn't move that chart."));
    } finally {
      setBusy("");
    }
  }

  async function onReplace(event: ChangeEvent<HTMLInputElement>) {
    const chartId = replaceId.current;
    const picked = event.currentTarget.files?.[0];
    event.currentTarget.value = "";
    if (!chartId || !picked) return;
    setError("");
    if (picked.size > MARKETS_MAX_BYTES) {
      setError(MARKETS_SIZE_ERROR);
      return;
    }
    setBusy(chartId);
    try {
      const prepared = await prepareUpload(picked);
      if (
        prepared.display.size > MARKETS_MAX_BYTES ||
        (prepared.original && prepared.original.size > MARKETS_MAX_BYTES)
      ) {
        setError(MARKETS_SIZE_ERROR);
        return;
      }
      const size = await imageSize(prepared.display);
      const chart = charts.find((item) => item.id === chartId);
      try {
        const stored = await sendPrepared(
          prepared,
          chart?.title ?? "Market chart",
          chart?.caption ?? "",
        );
        await replaceMarket({
          data: {
            id: Number(chartId),
            pathname: stored.pathname,
            originalPathname: stored.originalPathname,
            width: size?.width,
            height: size?.height,
          },
        });
      } catch (err) {
        if (!(await blobStoreIsOff(err))) throw err;
        await uploadDirect(prepared, chart?.title ?? "Market chart", chart?.caption ?? "", chartId);
      }
      await refresh();
    } catch (err) {
      setError(errorText(err, "Couldn't replace that chart."));
    } finally {
      setBusy("");
    }
  }

  async function saveText(event: FormEvent<HTMLFormElement>, chart: PublicChart) {
    event.preventDefault();
    setError("");
    setBusy(chart.id);
    try {
      await editMarketText({
        data: { id: Number(chart.id), title: titleDraft, caption: captionDraft },
      });
      setEditing(null);
      await refresh();
    } catch (err) {
      setError(errorText(err, "Couldn't save that chart."));
    } finally {
      setBusy("");
    }
  }

  async function confirmDelete() {
    const chart = pending;
    if (!chart) return;
    setError("");
    setBusy(chart.id);
    try {
      await deleteMarket({ data: { id: Number(chart.id) } });
      setPending(null);
      await refresh();
    } catch (err) {
      setError(errorText(err, "Couldn't delete that chart."));
    } finally {
      setBusy("");
    }
  }

  return (
    <section className="panel bg-paper p-5 sm:p-6" data-testid="markets-desk">
      <span className="caption-box">Crew</span>
      <h2 className="mt-4 font-display text-4xl tracking-wide">Add a chart</h2>
      <p className="mt-2 max-w-xl text-sm leading-relaxed text-muted">
        JPEG, PNG, WebP, GIF, or iPhone HEIC. Up to 25 MB, kept at full quality. The title sits
        under the chart. The description is optional.
      </p>
      <form className="mt-5 grid gap-4" data-testid="markets-upload" onSubmit={onSubmit}>
        <label className="block text-sm" htmlFor="markets-file">
          Chart
          <input
            id="markets-file"
            name="file"
            type="file"
            accept={ACCEPT}
            className="mt-2 block w-full text-sm file:mr-3 file:border-4 file:border-ink file:bg-caption file:px-3 file:py-2 file:font-display file:text-base file:uppercase file:tracking-wide"
          />
        </label>
        <label className="block text-sm" htmlFor="markets-title">
          Title
          <Input
            id="markets-title"
            name="title"
            value={title}
            maxLength={TITLE_MAX}
            required
            className="mt-2"
            onChange={(event) => setTitle(event.target.value)}
          />
        </label>
        <label className="block text-sm" htmlFor="markets-description">
          Description <span className="text-muted">(optional)</span>
          <textarea
            id="markets-description"
            name="caption"
            value={caption}
            maxLength={CAPTION_MAX}
            rows={4}
            className={DESCRIPTION_FIELD}
            onChange={(event) => setCaption(event.target.value)}
          />
        </label>
        <label className="block text-sm" htmlFor="markets-position">
          Position # <span className="text-muted">(optional)</span>
          <Input
            id="markets-position"
            name="position"
            value={position}
            inputMode="numeric"
            autoComplete="off"
            maxLength={9}
            aria-describedby="markets-position-help"
            className="mt-2"
            onChange={(event) => setPosition(event.target.value)}
          />
        </label>
        <p id="markets-position-help" className="text-sm text-muted">
          Leave blank to add at the end. 1 is the first chart. A number past the end is added at the
          end.
        </p>
        {error ? (
          <p className="text-sm text-crimson" role="alert">
            {error}
          </p>
        ) : null}
        <Button type="submit" className="w-full sm:w-fit" disabled={busy === "add"}>
          {busy === "add" ? "Adding" : "Add chart"}
        </Button>
      </form>

      <input
        ref={replaceRef}
        type="file"
        accept={ACCEPT}
        className="sr-only"
        aria-label="Replacement chart"
        onChange={(event) => void onReplace(event)}
      />
      <h3 className="mt-8 font-display text-3xl tracking-wide">On the page</h3>
      <ul className="mt-3 border-t-4 border-ink">
        {charts.map((chart, index) => {
          return (
            <li
              key={chart.id}
              className="flex flex-col gap-3 border-b-4 border-ink py-3 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="flex min-w-0 items-center gap-3">
                <img
                  src={chart.src}
                  alt=""
                  width={chart.width}
                  height={chart.height}
                  className="h-16 w-28 shrink-0 border-4 border-ink bg-transparent object-contain"
                />
                <div className="min-w-0">
                  <p className="font-display text-2xl tracking-wide">Chart {index + 1}</p>
                  {editing === chart.id ? (
                    <form
                      className="mt-2 grid min-w-0 gap-2"
                      onSubmit={(event) => void saveText(event, chart)}
                    >
                      <Input
                        value={titleDraft}
                        maxLength={TITLE_MAX}
                        aria-label={`Title for chart ${index + 1}`}
                        onChange={(event) => setTitleDraft(event.target.value)}
                      />
                      <textarea
                        value={captionDraft}
                        maxLength={CAPTION_MAX}
                        rows={4}
                        aria-label={`Description for chart ${index + 1}`}
                        placeholder="Description (optional)"
                        className={DESCRIPTION_FIELD}
                        onChange={(event) => setCaptionDraft(event.target.value)}
                      />
                      <div className="flex flex-wrap gap-2">
                        <Button type="submit" size="sm" disabled={busy === chart.id}>
                          {busy === chart.id ? "Saving" : "Save"}
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant="ghost"
                          disabled={busy === chart.id}
                          onClick={() => setEditing(null)}
                        >
                          Cancel
                        </Button>
                      </div>
                    </form>
                  ) : (
                    <>
                      <p className="truncate text-sm text-ink">{chart.title}</p>
                      <p className="truncate text-sm text-muted">
                        {chart.caption || "No description"}
                      </p>
                    </>
                  )}
                </div>
              </div>
              <div className="flex flex-col gap-2">
                <form
                  className="flex items-center gap-2"
                  onSubmit={(event) => {
                    event.preventDefault();
                    const field = event.currentTarget.elements.namedItem("position");
                    const raw = field instanceof HTMLInputElement ? field.value : "";
                    void place(chart, raw);
                  }}
                >
                  <label
                    className="flex items-center gap-2 text-sm"
                    htmlFor={`markets-position-${chart.id}`}
                  >
                    Position #
                    <Input
                      key={`${chart.id}-${index}`}
                      id={`markets-position-${chart.id}`}
                      name="position"
                      defaultValue={String(index + 1)}
                      inputMode="numeric"
                      autoComplete="off"
                      maxLength={9}
                      aria-label={`Position # for chart ${index + 1}`}
                      className="h-10 w-20 px-2"
                    />
                  </label>
                  <Button
                    type="submit"
                    size="sm"
                    variant="secondary"
                    disabled={busy === chart.id}
                    aria-label={`Move chart ${index + 1}`}
                  >
                    Move
                  </Button>
                </form>
                <div className="flex flex-wrap gap-2">
                  <Button
                    type="button"
                    size="sm"
                    variant="secondary"
                    disabled={busy === chart.id || index === 0}
                    onClick={() => void move(chart, "earlier")}
                  >
                    Earlier
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    disabled={busy === chart.id || index === charts.length - 1}
                    onClick={() => void move(chart, "later")}
                  >
                    Later
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    disabled={busy === chart.id}
                    onClick={() => {
                      replaceId.current = chart.id;
                      replaceRef.current?.click();
                    }}
                  >
                    {busy === chart.id ? "Working" : "Replace"}
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    disabled={busy === chart.id}
                    onClick={() => {
                      setError("");
                      setTitleDraft(chart.title);
                      setCaptionDraft(chart.caption);
                      setEditing(chart.id);
                    }}
                  >
                    Edit
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    disabled={busy === chart.id}
                    onClick={() => {
                      setError("");
                      setPending(chart);
                    }}
                  >
                    Delete
                  </Button>
                </div>
              </div>
            </li>
          );
        })}
      </ul>
      <ConfirmDialog
        open={pending != null}
        description={
          pending
            ? `Delete “${pending.title}”? This removes it from the markets page.`
            : "Delete this chart? This removes it from the markets page."
        }
        confirmLabel="Delete"
        pendingLabel="Deleting"
        pending={pending != null && busy === pending.id}
        error={pending ? error : ""}
        onOpenChange={(open) => {
          if (open || busy) return;
          setPending(null);
          setError("");
        }}
        onConfirm={() => void confirmDelete()}
      />
    </section>
  );
}

async function sendBlob(file: File, title: string, caption: string) {
  const type = contentTypeFor(file);
  const headers: Record<string, string> = {};
  const token = getBearerToken();
  if (token) headers.Authorization = `Bearer ${token}`;
  return upload(marketsPathname(extensionFor(type, file.name)), file, {
    access: "public",
    handleUploadUrl: "/api/markets/upload",
    contentType: type,
    multipart: file.size > 4 * 1024 * 1024,
    clientPayload: JSON.stringify({
      name: file.name,
      type,
      size: file.size,
      title,
      caption,
    }),
    headers,
  });
}

async function sendPrepared(
  prepared: { display: File; original: File | null },
  title: string,
  caption: string,
): Promise<{ pathname: string; originalPathname?: string }> {
  const display = await sendBlob(prepared.display, title, caption);
  let originalPathname: string | undefined;
  if (prepared.original) {
    const original = await sendBlob(prepared.original, title, caption);
    originalPathname = original.pathname;
  }
  return { pathname: display.pathname, originalPathname };
}

async function uploadToBlob(
  prepared: { display: File; original: File | null },
  title: string,
  caption: string,
  size: { width: number; height: number } | null,
  position: number | null,
) {
  const stored = await sendPrepared(prepared, title, caption);
  await recordMarket({
    data: {
      pathname: stored.pathname,
      originalPathname: stored.originalPathname,
      title,
      caption,
      width: size?.width,
      height: size?.height,
      position,
    },
  });
}

async function blobStoreIsOff(err: unknown): Promise<boolean> {
  if (!errorText(err, "").toLowerCase().includes("client token")) return false;
  const headers = new Headers({ "content-type": "application/json" });
  const token = getBearerToken();
  if (token) headers.set("Authorization", `Bearer ${token}`);
  const response = await fetch("/api/markets/upload", {
    method: "POST",
    headers,
    credentials: "same-origin",
    body: JSON.stringify({
      type: "blob.generate-client-token",
      payload: {
        pathname: `markets/2026-10/${"a".repeat(32)}.jpg`,
        clientPayload: JSON.stringify({
          name: "a.jpg",
          type: "image/jpeg",
          size: 1,
          title: "Chart",
          caption: "",
        }),
        multipart: false,
      },
    }),
  });
  if (response.status !== 503) return false;
  const payload = (await response.json().catch(() => null)) as { error?: string } | null;
  return payload?.error === "Uploads are off.";
}

async function uploadDirect(
  prepared: { display: File; original: File | null },
  title: string,
  caption: string,
  chartId?: string,
  position?: number | null,
) {
  const body = new FormData();
  body.set("file", prepared.display);
  body.set("title", title);
  body.set("caption", caption);
  if (chartId) body.set("chartId", chartId);
  if (position != null) body.set("position", String(position));
  if (prepared.original) body.set("original", prepared.original);
  const headers = new Headers();
  const token = getBearerToken();
  if (token) headers.set("Authorization", `Bearer ${token}`);
  const response = await fetch("/api/markets/direct", {
    method: "POST",
    body,
    headers,
    credentials: "same-origin",
  });
  if (!response.ok) {
    const payload = (await response.json().catch(() => null)) as { error?: string } | null;
    throw new Error(payload?.error || "Couldn't add that chart.");
  }
}
