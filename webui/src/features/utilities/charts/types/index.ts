// src/features/utilities/charts/types/index.ts
/**
 * Zod schemas + TypeScript types for the Chart.js Generator API
 * (Backend/utilities/charts/api.md).
 */
import { z } from "zod";

export const CHART_TYPES = ["bar", "line", "doughnut"] as const;
export const ChartTypeSchema = z.enum(CHART_TYPES);
export type ChartType = z.infer<typeof ChartTypeSchema>;

export const ChartsFormSchema = z.object({
  data_input: z.string().trim().min(1, "Data input is required").max(20000, "Keep the data under 20,000 characters"),
  chart_type: ChartTypeSchema.default("bar"),
  custom_instructions: z
    .string()
    .trim()
    .min(1, "Instructions are required")
    .max(2000, "Keep the instructions under 2,000 characters"),
  previous_code: z
    .string()
    .trim()
    .max(60000, "The chart code is too long to send. Start a new chart.")
    .default(""),
});
export type ChartsFormValues = z.infer<typeof ChartsFormSchema>;

/** What the action accepts: the form, plus the error to repair after a failed render. */
export const ChartsActionInputSchema = ChartsFormSchema.extend({
  render_error: z.string().max(2000).optional(),
});
export type ChartsActionInput = z.infer<typeof ChartsActionInputSchema>;

export const ChartRequestSchema = z.object({
  data_input: z.unknown(),
  custom_instructions: z.string().min(1),
  previous_code: z.string().optional(),
});
export type ChartRequest = z.infer<typeof ChartRequestSchema>;

export const ChartResponseSchema = z.object({
  answer_message: z.string(),
  chart_div_code: z.string(),
  status: z.string().default("success"),
  /** "local": drawn in the browser from the data, no model call. Missing on older AI results. */
  source: z.enum(["ai", "local"]).optional(),
});
export type ChartResponse = z.infer<typeof ChartResponseSchema>;

export type ChartsActionResult = { ok: true; data: ChartResponse } | { ok: false; error: string };
