// src/features/tools/flexible-writer/types/index.ts
/**
 * Zod schemas + TypeScript types for the Flexible Writer API
 * (Backend/tools/flexible_writer/api.md).
 */
import { z } from "zod";

export const FlexibleWriterFormSchema = z
  .object({
    system_prompt: z.string().trim().max(2000, "Keep the persona under 2,000 characters.").default(""),
    input_data: z
      .string()
      .trim()
      .min(1, "Paste the text to work on.")
      .max(20000, "Keep the text under 20,000 characters."),
    additional_user_input: z
      .string()
      .trim()
      .max(2000, "Keep the instruction under 2,000 characters.")
      .default(""),
  })
  .refine((values) => values.system_prompt || values.additional_user_input, {
    path: ["additional_user_input"],
    message: "Say what to do with the text, or set a persona below.",
  });
export type FlexibleWriterFormValues = z.infer<typeof FlexibleWriterFormSchema>;

export const FlexibleWriterRequestSchema = z.object({
  system_prompt: z.string().min(1),
  input_data: z.unknown(),
  additional_user_input: z.string().optional(),
});
export type FlexibleWriterRequest = z.infer<typeof FlexibleWriterRequestSchema>;

export const FlexibleWriterResponseSchema = z.object({
  answer_message: z.string(),
  updated_data: z.unknown(),
  status: z.string().default("success"),
});
export type FlexibleWriterResponse = z.infer<typeof FlexibleWriterResponseSchema>;
