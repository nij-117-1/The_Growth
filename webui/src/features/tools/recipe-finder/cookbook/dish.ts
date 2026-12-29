/** Pure rules for the cookbook and cook mode. */
import { z } from "zod";
import { isSafeThumbnail } from "@/features/practice/visual-feedback/lib/image-check";

export const RESULTS = { great: "Turned out well", ok: "Fine, can improve", again: "Did not work yet" } as const;
export const MAX_DISHES = 60;
export const PHOTO_CHARS = 200_000;

export const dishSchema = z.object({
  name: z.string().trim().min(1).max(150),
  total_time: z.string().max(60),
  steps: z.array(z.string().max(1000)).max(40),
  result: z.enum(["great", "ok", "again"]),
  note: z.string().trim().max(1000),
  photo: z.string().refine((value) => value === "" || isSafeThumbnail(value, PHOTO_CHARS), "This photo cannot be used."),
});
export type DishInput = z.infer<typeof dishSchema>;
export type Dish = DishInput & { id: string; day: string };

/** The first cooking time named in a step, in minutes, or null. "10-12 minutes" gives 10, so you check early. */
export function stepMinutes(step: string): number | null {
  const match = /(\d+(?:\.\d+)?)(?:\s*(?:-|–|to)\s*\d+(?:\.\d+)?)?\s*(hours?|hrs?|minutes?|mins?)\b/i.exec(step);
  if (!match) return null;
  const minutes = Math.round(Number(match[1]) * (match[2].toLowerCase().startsWith("h") ? 60 : 1));
  return minutes > 0 && minutes <= 600 ? minutes : null;
}
