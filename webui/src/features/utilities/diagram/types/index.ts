// src/features/utilities/diagram/types/index.ts
/**
 * Zod schemas + TypeScript types for the Diagram Generator API
 * (Backend/utilities/diagram/api.md).
 */
import { z } from "zod";

export const diagramFormats = ["mermaid", "drawio"] as const;
export const DiagramFormatSchema = z.enum(diagramFormats);
export type DiagramFormat = z.infer<typeof DiagramFormatSchema>;

export const DiagramFormSchema = z.object({
  format: DiagramFormatSchema.default("mermaid"),
  instruction: z.string().trim().min(1, "Instruction is required").max(2000, "Keep the instruction under 2,000 characters"),
  context: z.string().trim().max(2000, "Keep the context under 2,000 characters").default(""),
  existing_mermaid: z.string().trim().max(60000, "The code is too long to send. Start a new diagram.").default(""),
  existing_drawio: z.string().trim().max(100000, "The diagram is too large to send. Start a new diagram.").default(""),
});
export type DiagramFormValues = z.infer<typeof DiagramFormSchema>;

/** What the action accepts: the form, plus the error to repair after a failed render. */
export const DiagramActionInputSchema = DiagramFormSchema.extend({
  render_error: z.string().max(2000).optional(),
});
export type DiagramActionInput = z.infer<typeof DiagramActionInputSchema>;

export const DiagramRequestSchema = z.object({
  format: DiagramFormatSchema,
  instruction: z.string().min(1),
  context: z.string().optional(),
  existing_code: z.string().optional(),
});
export type DiagramRequest = z.infer<typeof DiagramRequestSchema>;

export const DiagramResponseSchema = z.object({
  message: z.string(),
  code: z.string(),
  format: z.string(),
  status: z.string().default("success"),
});
export type DiagramResponse = z.infer<typeof DiagramResponseSchema>;

export type DiagramActionResult = { ok: true; data: DiagramResponse } | { ok: false; error: string };
