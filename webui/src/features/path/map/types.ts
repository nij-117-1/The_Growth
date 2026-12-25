/** Inputs for the Path map actions. Client-safe. */
import { z } from "zod";
import { LIMITS, PACK_IDS, StageSchema } from "../types";

export const NOW_LIMIT = 1000;

export const DetailsSchema = z.object({
  goal: z.string().trim().min(1, "Write your goal.").max(LIMITS.goal),
  field: z.string().trim().min(1, "Write your field.").max(LIMITS.field),
  pack: z.enum(PACK_IDS),
  country: z.string().trim().max(LIMITS.country),
  hoursPerWeek: z.number().min(0).max(100).nullable(),
});
export type Details = z.infer<typeof DetailsSchema>;

export const SetupSchema = DetailsSchema.extend({
  now: z.string().trim().max(NOW_LIMIT),
  mode: z.enum(["ai", "template"]),
});
export type SetupInput = z.infer<typeof SetupSchema>;

export const StagesSchema = z.array(StageSchema).max(LIMITS.stages);

export const IdSchema = z.string().min(1).max(64);
