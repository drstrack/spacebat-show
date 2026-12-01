import { createServerFn } from "@tanstack/react-start";
import { authMiddleware } from "@/lib/auth/middleware";
import {
  cleanChartCaption,
  cleanTitle,
  framePixelSize,
  MARKETS_BLOB_PATH,
} from "@/lib/markets/charts";
import {
  deleteMarketChart,
  loadMarketsPage,
  moveMarketChart,
  placeMarketChart,
  recordMarketChart,
  replaceMarketChart,
  updateMarketChartText,
} from "@/lib/markets/charts.server";
import { parseChartPosition } from "@/lib/markets/position";

export const loadMarkets = createServerFn({ method: "GET" }).handler(async () => loadMarketsPage());

function readPixels(input: { width?: unknown; height?: unknown }): {
  width: number | null;
  height: number | null;
} {
  const width = input.width == null ? null : framePixelSize(input.width);
  const height = input.height == null ? null : framePixelSize(input.height);
  if (input.width != null && width == null) throw new Error("That chart isn't available.");
  if (input.height != null && height == null) throw new Error("That chart isn't available.");
  return { width, height };
}

export const recordMarket = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator(
    (input: {
      pathname: string;
      originalPathname?: string;
      title?: string;
      caption?: string;
      width?: number;
      height?: number;
      position?: unknown;
    }) => {
      if (!input || typeof input.pathname !== "string" || !MARKETS_BLOB_PATH.test(input.pathname)) {
        throw new Error("That chart isn't available.");
      }
      if (input.originalPathname != null && !MARKETS_BLOB_PATH.test(input.originalPathname)) {
        throw new Error("That chart isn't available.");
      }
      const title = cleanTitle(typeof input.title === "string" ? input.title : "");
      if (typeof title !== "string") throw new Error(title.error);
      const caption = cleanChartCaption(typeof input.caption === "string" ? input.caption : "");
      if (typeof caption !== "string") throw new Error(caption.error);
      const position = parseChartPosition(input.position, { allowBlank: true });
      if (!position.ok) throw new Error(position.error);
      const pixels = readPixels(input);
      return {
        pathname: input.pathname,
        originalPathname: input.originalPathname,
        title,
        caption,
        width: pixels.width,
        height: pixels.height,
        position: position.position,
      };
    },
  )
  .handler(async ({ data, context }) => recordMarketChart(context.userId, data));

export const replaceMarket = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator(
    (input: {
      id: number;
      pathname: string;
      originalPathname?: string;
      width?: number;
      height?: number;
    }) => {
      if (!input || typeof input.id !== "number" || !Number.isInteger(input.id) || input.id <= 0) {
        throw new Error("That chart isn't on the page.");
      }
      if (typeof input.pathname !== "string" || !MARKETS_BLOB_PATH.test(input.pathname)) {
        throw new Error("That chart isn't available.");
      }
      if (input.originalPathname != null && !MARKETS_BLOB_PATH.test(input.originalPathname)) {
        throw new Error("That chart isn't available.");
      }
      const pixels = readPixels(input);
      return {
        id: input.id,
        pathname: input.pathname,
        originalPathname: input.originalPathname,
        width: pixels.width,
        height: pixels.height,
      };
    },
  )
  .handler(async ({ data, context }) => replaceMarketChart(context.userId, data));

export const editMarketText = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator((input: { id: number; title?: string; caption?: string }) => {
    if (!input || typeof input.id !== "number" || !Number.isInteger(input.id) || input.id <= 0) {
      throw new Error("That chart isn't on the page.");
    }
    const title = cleanTitle(typeof input.title === "string" ? input.title : "");
    if (typeof title !== "string") throw new Error(title.error);
    const caption = cleanChartCaption(typeof input.caption === "string" ? input.caption : "");
    if (typeof caption !== "string") throw new Error(caption.error);
    return { id: input.id, title, caption };
  })
  .handler(async ({ data, context }) =>
    updateMarketChartText(context.userId, data.id, data.title, data.caption),
  );

export const deleteMarket = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator((input: { id: number }) => {
    if (!input || typeof input.id !== "number" || !Number.isInteger(input.id) || input.id <= 0) {
      throw new Error("That chart isn't on the page.");
    }
    return { id: input.id };
  })
  .handler(async ({ data, context }) => {
    await deleteMarketChart(context.userId, data.id);
    return { ok: true as const };
  });

export const moveMarket = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator((input: { id: number; direction: "earlier" | "later" }) => {
    if (!input || typeof input.id !== "number" || !Number.isInteger(input.id) || input.id <= 0) {
      throw new Error("That chart isn't on the page.");
    }
    if (input.direction !== "earlier" && input.direction !== "later") {
      throw new Error("That chart isn't on the page.");
    }
    return { id: input.id, direction: input.direction };
  })
  .handler(async ({ data, context }) => {
    await moveMarketChart(context.userId, data.id, data.direction);
    return { ok: true as const };
  });

export const placeMarket = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator((input: { id: number; position: unknown }) => {
    if (!input || typeof input.id !== "number" || !Number.isInteger(input.id) || input.id <= 0) {
      throw new Error("That chart isn't on the page.");
    }
    const position = parseChartPosition(input.position);
    if (!position.ok || position.position == null) {
      throw new Error(position.ok ? "Position # has to be a whole number." : position.error);
    }
    return { id: input.id, position: position.position };
  })
  .handler(async ({ data, context }) => {
    await placeMarketChart(context.userId, data.id, data.position);
    return { ok: true as const };
  });
