/** Crew copy when Position # is not a whole number. Out-of-range numbers clamp. */
export const CHART_POSITION_ERROR = "Position # has to be a whole number.";

/**
 * Position # is a 1-based slot.
 * Blank is allowed only when `allowBlank` is set (an add appends).
 * A whole number may be outside 1..n; the caller clamps it.
 */
export function parseChartPosition(
  raw: unknown,
  options?: { allowBlank?: boolean },
): { ok: true; position: number | null } | { ok: false; error: string } {
  if (raw == null || (typeof raw === "string" && raw.trim() === "")) {
    return options?.allowBlank
      ? { ok: true, position: null }
      : { ok: false, error: CHART_POSITION_ERROR };
  }
  const text = positionToken(raw);
  if (text == null || !/^(0|[1-9]\d{0,8})$/.test(text)) {
    return { ok: false, error: CHART_POSITION_ERROR };
  }
  return { ok: true, position: Number(text) };
}

function positionToken(raw: unknown): string | null {
  if (typeof raw === "number") {
    if (!Number.isSafeInteger(raw) || raw < 0) return null;
    return String(raw);
  }
  if (typeof raw !== "string") return null;
  return raw.trim();
}

/** Clamp a whole-number slot into 1..max. max below 1 still lands on 1. */
export function clampChartSlot(position: number, max: number): number {
  const limit = Number.isInteger(max) && max >= 1 ? max : 1;
  if (!Number.isInteger(position) || position < 1) return 1;
  if (position > limit) return limit;
  return position;
}

/** Ids after inserting `newId` at a 1-based position. Null when that slot is outside 1..count+1. */
export function orderAfterInsert(
  ids: readonly number[],
  position: number,
  newId: number,
): number[] | null {
  if (!Number.isInteger(position) || position < 1 || position > ids.length + 1) return null;
  if (!Number.isInteger(newId) || newId <= 0 || ids.includes(newId)) return null;
  const next = ids.slice();
  next.splice(position - 1, 0, newId);
  return next;
}

/**
 * Ids after moving `id` to a 1-based position.
 * Null when `id` is missing or the position is outside 1..count.
 * The chart's current position is a no-op (`changed: false`).
 */
export function orderAfterMove(
  ids: readonly number[],
  id: number,
  position: number,
): { ids: number[]; changed: boolean } | null {
  const index = ids.indexOf(id);
  if (index < 0) return null;
  if (!Number.isInteger(position) || position < 1 || position > ids.length) return null;
  if (index === position - 1) return { ids: ids.slice(), changed: false };
  const next = ids.slice();
  const item = next[index];
  if (item == null) return null;
  next.splice(index, 1);
  next.splice(position - 1, 0, item);
  return { ids: next, changed: true };
}

/** Ids left after removing `id`, still in display order. Null when `id` is missing. */
export function orderAfterDelete(ids: readonly number[], id: number): number[] | null {
  const index = ids.indexOf(id);
  if (index < 0) return null;
  const next = ids.slice();
  next.splice(index, 1);
  return next;
}

/** New id order for earlier/later, or null when the chart is missing or already at that end. */
export function movedChartIds(
  ids: readonly number[],
  id: number,
  direction: "earlier" | "later",
): number[] | null {
  const index = ids.indexOf(id);
  if (index < 0) return null;
  const nextIndex = direction === "earlier" ? index - 1 : index + 1;
  if (nextIndex < 0 || nextIndex >= ids.length) return null;
  const copy = ids.slice();
  const item = copy[index];
  if (item == null) return null;
  copy.splice(index, 1);
  copy.splice(nextIndex, 0, item);
  return copy;
}

/** Dense 1..n positions for a display order. No gaps and no duplicates. */
export function densePositions(ids: readonly number[]): { id: number; position: number }[] {
  return ids.map((id, index) => ({ id, position: index + 1 }));
}

/**
 * Insert `newId` at `position`. Null appends. A number past count + 1 clamps
 * to the end. A number below 1 clamps to the front. Neighbors shift down.
 */
export function insertChartOrder(
  ids: readonly number[],
  newId: number,
  position: number | null,
): number[] | null {
  const slot = position == null ? ids.length + 1 : clampChartSlot(position, ids.length + 1);
  return orderAfterInsert(ids, slot, newId);
}

/**
 * Move `id` to `position`, clamping into 1..count.
 * Already being there is a no-op. Neighbors shift so the list stays 1..n.
 */
export function moveChartOrder(
  ids: readonly number[],
  id: number,
  position: number,
): { ids: number[]; changed: boolean } | null {
  if (ids.length === 0 || !ids.includes(id)) return null;
  const slot = clampChartSlot(position, ids.length);
  return orderAfterMove(ids, id, slot);
}
