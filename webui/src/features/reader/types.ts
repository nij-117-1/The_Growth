/**
 * Shared types and input schemas for Margin, the PDF reader. Client-safe.
 * All positions are fractions (0 to 1) of the page width and height, so they
 * stay correct at any zoom level and screen size.
 */
import { z } from "zod";

export const MARK_COLORS = ["yellow", "green", "blue", "pink"] as const;
export const MARK_KINDS = ["highlight", "underline", "strike", "ink", "note"] as const;

const unit = z.number().min(0).max(1);
export const RectSchema = z.object({ x: unit, y: unit, w: unit, h: unit });

export const MarkSchema = z.object({
  id: z.uuid(),
  page: z.number().int().min(1).max(20_000),
  kind: z.enum(MARK_KINDS),
  color: z.enum(MARK_COLORS),
  /** Text marks: one box per line. Notes: a single zero-size box at the pin. */
  rects: z.array(RectSchema).max(300),
  /** Pen strokes: x0, y0, x1, y1, ... */
  points: z.array(unit).max(8000),
  text: z.string().max(5000),
  comment: z.string().max(5000),
  createdAt: z.number().int().nonnegative(),
});

export const MarkOpSchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("put"), mark: MarkSchema }),
  z.object({ type: z.literal("delete"), id: z.uuid() }),
]);

export const DocIdSchema = z.uuid();
export const TitleSchema = z.string().trim().min(1).max(200);
export const ProgressSchema = z.object({
  page: z.number().int().min(1).max(20_000),
  offset: unit,
  pages: z.number().int().min(1).max(20_000),
});

export type Rect = z.infer<typeof RectSchema>;
export type Mark = z.infer<typeof MarkSchema>;
export type MarkOp = z.infer<typeof MarkOpSchema>;
export type MarkColor = (typeof MARK_COLORS)[number];
export type MarkKind = (typeof MARK_KINDS)[number];
export type Progress = z.infer<typeof ProgressSchema>;

export interface DocMeta {
  id: string;
  title: string;
  size: number;
  /** Unknown until the document has been opened once. */
  pages: number | null;
  starred: boolean;
  createdAt: number;
  openedAt: number | null;
  page: number;
  offset: number;
  markCount: number;
  masterSubjectId?: string | null;
}
