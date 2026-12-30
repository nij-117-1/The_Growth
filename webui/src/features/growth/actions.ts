// src/features/growth/actions.ts
/** Server Actions for Weekly Review. The owner always comes from validateIdentity(). */
"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { updateUserData } from "@/features/user-data/lib/user-data-store";
import { normalizeReviews, previousWeekStart, REVIEW_LIMIT, REVIEW_NAMESPACE, REVIEW_TEXT_MAX, weekStart, type WeeklyReview } from "./lib/reviews";

const field = z.string().trim().max(REVIEW_TEXT_MAX, `Keep each answer under ${REVIEW_TEXT_MAX} characters.`);

const saveSchema = z
  .object({
    week: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    wentWell: field,
    blocked: field,
    changeNext: field,
    lastChangeDone: z.enum(["", "yes", "partly", "no"]).optional(),
  })
  .refine((value) => value.wentWell || value.blocked || value.changeNext, "Answer at least one question.");

export type ReviewResult = { ok: true } | { ok: false; error: string };

export async function saveWeeklyReviewAction(input: z.input<typeof saveSchema>): Promise<ReviewResult> {
  const parsed = saveSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid input." };
  const identity = await validateIdentity();
  const now = new Date();
  if (parsed.data.week !== weekStart(now) && parsed.data.week !== previousWeekStart(now)) {
    return { ok: false, error: "Only this week and last week can be edited. Reload the page." };
  }
  try {
    const entry: WeeklyReview = { ...parsed.data, lastChangeDone: parsed.data.lastChangeDone ?? "", updatedAt: now.toISOString() };
    await updateUserData<unknown>(identity.username, REVIEW_NAMESPACE, [], (current) =>
      normalizeReviews([...normalizeReviews(current), entry]).slice(0, REVIEW_LIMIT),
    );
  } catch (error) {
    console.error("[growth] Could not save the weekly review:", error);
    return { ok: false, error: "Could not save. Your text is still here, so try again." };
  }
  revalidatePath("/growth", "layout");
  revalidatePath("/organise", "layout");
  revalidatePath("/personal/review", "page");
  return { ok: true };
}

export async function deleteWeeklyReviewAction(week: string): Promise<ReviewResult> {
  const identity = await validateIdentity();
  try {
    await updateUserData<unknown>(identity.username, REVIEW_NAMESPACE, [], (current) =>
      normalizeReviews(current).filter((review) => review.week !== week),
    );
  } catch (error) {
    console.error("[growth] Could not delete the weekly review:", error);
    return { ok: false, error: "Could not delete. Try again." };
  }
  revalidatePath("/growth", "layout");
  revalidatePath("/organise", "layout");
  revalidatePath("/personal/review", "page");
  return { ok: true };
}
