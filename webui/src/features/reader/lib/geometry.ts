/** Pure layout and hit-testing maths for the reader. No DOM, so it runs in Node tests. */
import type { Mark, MarkOp, Rect } from "../types";

export const clamp = (value: number, min = 0, max = 1) => Math.min(max, Math.max(min, value));

/** Joins boxes that sit on the same line and touch or overlap, so one line gives one box. */
export function mergeRects(rects: Rect[]): Rect[] {
  const sorted = rects.filter((r) => r.w > 0.001 && r.h > 0.001).sort((a, b) => a.y - b.y || a.x - b.x);
  const lines: Rect[] = [];
  for (const rect of sorted) {
    const line = lines.find((other) => {
      const overlap = Math.min(other.y + other.h, rect.y + rect.h) - Math.max(other.y, rect.y);
      const gap = Math.max(other.x, rect.x) - Math.min(other.x + other.w, rect.x + rect.w);
      return overlap > 0.5 * Math.min(other.h, rect.h) && gap < 0.02;
    });
    if (!line) {
      lines.push({ ...rect });
      continue;
    }
    const right = Math.max(line.x + line.w, rect.x + rect.w);
    const bottom = Math.max(line.y + line.h, rect.y + rect.h);
    line.x = Math.min(line.x, rect.x);
    line.y = Math.min(line.y, rect.y);
    line.w = right - line.x;
    line.h = bottom - line.y;
  }
  return lines;
}

export interface PageLayout {
  tops: number[];
  heights: number[];
  total: number;
}

/** Stacks pages vertically. `aspects` holds height divided by width for each page. */
export function layoutPages(aspects: number[], width: number, gap: number, padTop: number, padBottom: number): PageLayout {
  const tops: number[] = [];
  const heights: number[] = [];
  let y = padTop;
  for (const aspect of aspects) {
    tops.push(y);
    heights.push(width * aspect);
    y += width * aspect + gap;
  }
  return { tops, heights, total: y - (aspects.length ? gap : 0) + padBottom };
}

/** Index of the last page that starts at or above `y`. */
export function pageIndexAt(layout: PageLayout, y: number): number {
  let low = 0;
  let high = layout.tops.length - 1;
  while (low < high) {
    const mid = Math.ceil((low + high) / 2);
    if (layout.tops[mid] <= y) low = mid;
    else high = mid - 1;
  }
  return Math.max(0, low);
}

/** Vertical position of a mark on its page, as a fraction of the page height. */
export function markTop(mark: Mark): number {
  if (mark.kind === "ink") {
    let top = 1;
    for (let i = 1; i < mark.points.length; i += 2) top = Math.min(top, mark.points[i]);
    return top;
  }
  return mark.rects[0]?.y ?? 0;
}

export function compareMarks(a: Mark, b: Mark): number {
  return a.page - b.page || markTop(a) - markTop(b) || a.createdAt - b.createdAt;
}

/** Places cards beside their passages, pushing later ones down so none overlap. */
export function stackCards(anchors: number[], cardHeight: number, gap: number): number[] {
  let free = -Infinity;
  return anchors.map((anchor) => {
    const top = Math.max(anchor, free);
    free = top + cardHeight + gap;
    return top;
  });
}

/** True when the point is on the mark. `aspect` is page height divided by width. */
export function hitMark(mark: Mark, x: number, y: number, aspect: number, tolerance = 0.012): boolean {
  if (mark.kind === "ink") {
    const p = mark.points;
    for (let i = 0; i + 1 < p.length; i += 2) {
      const ax = p[i];
      const ay = p[i + 1] * aspect;
      const bx = p[i + 2] ?? ax;
      const by = p[i + 3] === undefined ? ay : p[i + 3] * aspect;
      const dx = bx - ax;
      const dy = by - ay;
      const t = dx || dy ? clamp(((x - ax) * dx + (y * aspect - ay) * dy) / (dx * dx + dy * dy)) : 0;
      if (Math.hypot(x - ax - t * dx, y * aspect - ay - t * dy) <= tolerance) return true;
    }
    return false;
  }
  return mark.rects.some(
    (r) => x >= r.x - tolerance && x <= r.x + r.w + tolerance && y >= r.y - 0.004 && y <= r.y + r.h + 0.004,
  );
}

export function applyOps(marks: Mark[], ops: MarkOp[]): Mark[] {
  const byId = new Map(marks.map((mark) => [mark.id, mark]));
  for (const op of ops) {
    if (op.type === "put") byId.set(op.mark.id, op.mark);
    else byId.delete(op.id);
  }
  return [...byId.values()];
}
