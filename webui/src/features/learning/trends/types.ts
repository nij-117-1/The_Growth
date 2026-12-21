// src/features/learning/trends/types.ts
/**
 * Zod schemas and types for Trends & Latest News. The user types a topic and picks
 * a time window. Results are news items found by search, plus an AI summary.
 */
import { z } from "zod";

/** Time windows the user can pick. Values match SearXNG's time_range letters. */
export const TIME_WINDOWS = [
  { value: "d", label: "Past day", hint: "The last 24 hours" },
  { value: "w", label: "Past week", hint: "The last 7 days" },
  { value: "m", label: "Past month", hint: "The last 30 days" },
  { value: "y", label: "Past year", hint: "The last 12 months" },
] as const;

export const TimeWindowSchema = z.enum(["d", "w", "m", "y"]);
export type TimeWindow = z.infer<typeof TimeWindowSchema>;

export const TrendsFormSchema = z.object({
  topic: z.string().trim().min(2, "Enter a topic (at least 2 characters)").max(200, "Keep the topic under 200 characters"),
  time_window: TimeWindowSchema.default("w"),
  /** On: add news terms to the query and sort the stories newest first. Off: search the topic as typed. */
  latest_only: z.boolean().default(true),
});
export type TrendsFormValues = z.infer<typeof TrendsFormSchema>;

export const NewsItemSchema = z.object({
  title: z.string(),
  url: z.string(),
  host: z.string(),
  snippet: z.string(),
  /** ISO date from the search engine, or null when the engine gave none. */
  published_at: z.string().nullable(),
  /** Set only when the AI summary picked this item. */
  why_it_matters: z.string().optional(),
});
export type NewsItem = z.infer<typeof NewsItemSchema>;

export const TrendsResponseSchema = z.object({
  topic: z.string(),
  time_window: TimeWindowSchema,
  /** Markdown summary written by the model from the headlines only. Empty when unavailable. */
  summary: z.string(),
  items: z.array(NewsItemSchema),
  /** ISO time the search ran. */
  generated_at: z.string(),
  /** The exact query sent to the search engine. Optional so results saved earlier still load. */
  query_used: z.string().optional(),
  /** Plain message shown above the result, e.g. when no news was found or the summary failed. */
  note: z.string().optional(),
});
export type TrendsResponse = z.infer<typeof TrendsResponseSchema>;
