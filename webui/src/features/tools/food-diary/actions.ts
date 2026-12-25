// src/features/tools/food-diary/actions.ts
/**
 * Server Actions for the Food diary. The owner always comes from validateIdentity(), never from
 * the client. Every write checks consent on the server first. Errors are returned as data.
 */
"use server";

import { randomUUID } from "node:crypto";
import { recordActivity, removeActivity } from "@/features/activity-log/lib/store";
import { readBody } from "@/features/body/lib/store";
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { getLlmForCurrentUser } from "@/features/ai/lib/llm";
import { runStructured } from "@/features/ai/lib/structured";
import { actionFailure } from "@/features/tools/lib/action-error";
import type { ActionResult } from "@/features/tools/lib/action-result";
import { readDiary, updateDiary } from "./lib/store";
import { MEAL_ORDER, mealInstructions, supplementInstructions } from "./lib/prompts";
import { resolveDay } from "./lib/days";
import {
  buildMeal,
  buildSupplement,
  emptyDiary,
  LOW_TARGET_MESSAGE,
  MealInputSchema,
  needsAdvice,
  parseCalorieTarget,
  replaceMeal,
  SupplementInputSchema,
} from "./lib/records";
import {
  MealEstimateSchema,
  SupplementEstimateSchema,
  type DiaryData,
  type MealEntry,
  type MealEstimate,
  type SupplementEntry,
  type SupplementEstimate,
} from "./types";

const TEMPERATURE = 0.1;
const MAX_TEXT_CHARS = 5000;
const MAX_PORTION_CHARS = 200;
const MAX_PHOTO_BYTES = 10 * 1024 * 1024;
/** Upper bound so one user's file cannot grow without limit. */
const MAX_MEALS = 5000;
const MAX_SUPPLEMENTS = 50;

export type DiaryView = { day: string; diary: DiaryData };
export type EstimateOutcome =
  | { ok: true; kind: "meal"; data: MealEstimate }
  | { ok: true; kind: "supplement"; data: SupplementEstimate }
  | { ok: false; error: string };

const CONSENT_REQUIRED = "Please agree to the food diary notice before you add food.";

function serverDay(): string {
  return new Date().toISOString().slice(0, 10);
}

function consentError(): { ok: false; error: string } {
  return { ok: false, error: CONSENT_REQUIRED };
}

/** Loads the diary for the day the device is on. The device day is used only when it is close to the server's. */
export async function loadDiaryAction(clientDay: unknown): Promise<ActionResult<DiaryView>> {
  const identity = await validateIdentity();
  try {
    const diary = await readDiary(identity.username);
    return { ok: true, data: { day: resolveDay(clientDay, serverDay()), diary } };
  } catch (error) {
    return actionFailure(error, "Could not load food diary");
  }
}

export async function acceptNoticeAction(): Promise<ActionResult<DiaryData>> {
  const identity = await validateIdentity();
  try {
    const diary = await updateDiary(identity.username, (current) =>
      current.consentAt ? current : { ...current, consentAt: new Date().toISOString() },
    );
    return { ok: true, data: diary };
  } catch (error) {
    return actionFailure(error, "Could not save food diary notice");
  }
}

export async function setCalorieTargetAction(value: unknown, advised?: boolean): Promise<ActionResult<DiaryData>> {
  const identity = await validateIdentity();
  let target: number | null;
  try {
    target = parseCalorieTarget(value);
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : "Enter a valid target." };
  }
  try {
    const teen = (await readBody(identity.username)).settings.age === "teen";
    if (needsAdvice(target, teen) && advised !== true) return { ok: false, error: LOW_TARGET_MESSAGE };
    const diary = await updateDiary(identity.username, (current) => ({ ...current, calorieTarget: target }));
    return { ok: true, data: diary };
  } catch (error) {
    return actionFailure(error, "Could not save calorie target");
  }
}

/** Deletes every food diary record for this user, including the consent. */
export async function deleteAllDiaryAction(): Promise<ActionResult<DiaryData>> {
  const identity = await validateIdentity();
  try {
    const days = new Set((await readDiary(identity.username).catch(() => emptyDiary())).meals.map((m) => m.day));
    const diary = await updateDiary(identity.username, () => emptyDiary());
    await removeActivity(identity.username, [...days].map((day) => `food-day:${day}`));
    return { ok: true, data: diary };
  } catch (error) {
    return actionFailure(error, "Could not delete food diary");
  }
}

/**
 * Estimates a meal or a supplement from a photo and/or typed text. Nothing is saved here: the
 * browser shows the estimate for review, and the user saves it with saveMealAction or
 * saveSupplementAction. The photo is sent to the model and not stored.
 */
export async function analyzeFoodAction(
  file: File | null,
  text: string,
  portion: string,
  kind: "meal" | "supplement",
): Promise<EstimateOutcome> {
  const identity = await validateIdentity();
  const trimmedText = text.trim();
  if (!file && !trimmedText) {
    return { ok: false, error: kind === "meal" ? "Add a photo or type what you ate." : "Add a label photo or type the product name." };
  }
  if (trimmedText.length > MAX_TEXT_CHARS || portion.length > MAX_PORTION_CHARS) {
    return { ok: false, error: "Shorten the text: 5,000 characters for food, 200 for the portion." };
  }

  let images: { mimeType: string; base64: string }[] = [];
  if (file) {
    if (!file.type.startsWith("image/")) return { ok: false, error: "File must be an image." };
    if (file.size > MAX_PHOTO_BYTES) return { ok: false, error: "This photo is too large. Choose a photo under 10 MB." };
    images = [{ mimeType: file.type, base64: Buffer.from(await file.arrayBuffer()).toString("base64") }];
  }

  try {
    const diary = await readDiary(identity.username);
    if (!diary.consentAt) return consentError();

    const { client, modelName } = await getLlmForCurrentUser();

    if (kind === "supplement") {
      const result = await runStructured({
        client,
        modelName,
        instructions: supplementInstructions,
        sections: [
          { label: "Typed product text or label text", value: trimmedText },
          { label: "Dose or portion", value: portion },
        ],
        images,
        schema: SupplementEstimateSchema,
        toolName: "report_supplement",
        toolDescription: "Return the supplement's name, one daily dose's vitamins and minerals, and any notes.",
        temperature: TEMPERATURE,
      });
      if (!result.ok) return { ok: false, error: result.error };
      return { ok: true, kind: "supplement", data: result.data };
    }

    const result = await runStructured({
      client,
      modelName,
      instructions: mealInstructions,
      sections: [
        { label: "Typed foods or label text", value: trimmedText },
        { label: "Portion or quantity", value: portion },
      ],
      images,
      schema: MealEstimateSchema,
      toolName: "report_meal_estimate",
      toolDescription:
        "Return a short description, the basis and confidence, the portion, calories and macronutrients, micronutrients with daily-value percentages, and notes.",
      orderRule: MEAL_ORDER,
      temperature: TEMPERATURE,
    });
    if (!result.ok) return { ok: false, error: result.error };
    return { ok: true, kind: "meal", data: result.data };
  } catch (error) {
    const failed = actionFailure(error, "Food estimate failed");
    return { ok: false, error: failed.error };
  }
}

/** Saves a reviewed meal. With `existingId` it replaces that meal (an edit). */
export async function saveMealAction(input: unknown, existingId?: string): Promise<ActionResult<DiaryView>> {
  const identity = await validateIdentity();
  const parsed = MealInputSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Check the numbers: calories and nutrients must be within range." };
  try {
    const day = resolveDay(parsed.data.day, serverDay());
    const data = await updateDiary(identity.username, (current) => {
      if (!current.consentAt) throw new Error(CONSENT_REQUIRED);
      const now = new Date().toISOString();
      if (existingId) {
        const found = current.meals.find((m) => m.id === existingId);
        if (!found) throw new Error("That meal is no longer in your diary.");
        const next: MealEntry = { ...buildMeal({ ...parsed.data, day }, existingId, found.createdAt) };
        return { ...current, meals: replaceMeal(current.meals, next) };
      }
      if (current.meals.length >= MAX_MEALS) throw new Error("The diary is full. Delete older meals to add more.");
      return { ...current, meals: [...current.meals, buildMeal({ ...parsed.data, day }, randomUUID(), now)] };
    });
    await recordActivity(identity.username, [
      { key: `food-day:${day}`, day, at: null, source: "tools", area: "body", proof: "self", label: "Food diary day" },
    ]);
    return { ok: true, data: { day, diary: data } };
  } catch (error) {
    if (error instanceof Error && (error.message === CONSENT_REQUIRED || error.message.startsWith("That meal") || error.message.startsWith("The diary is full"))) {
      return { ok: false, error: error.message };
    }
    return actionFailure(error, "Could not save meal");
  }
}

export async function deleteMealAction(id: string): Promise<ActionResult<DiaryData>> {
  const identity = await validateIdentity();
  try {
    let day = "";
    const diary = await updateDiary(identity.username, (current) => {
      day = current.meals.find((m) => m.id === id)?.day ?? "";
      return { ...current, meals: current.meals.filter((m) => m.id !== id) };
    });
    if (day && !diary.meals.some((m) => m.day === day)) await removeActivity(identity.username, [`food-day:${day}`]);
    return { ok: true, data: diary };
  } catch (error) {
    return actionFailure(error, "Could not delete meal");
  }
}

export async function saveSupplementAction(input: unknown, existingId?: string): Promise<ActionResult<DiaryData>> {
  const identity = await validateIdentity();
  const parsed = SupplementInputSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Check the supplement details and try again." };
  try {
    const diary = await updateDiary(identity.username, (current) => {
      if (!current.consentAt) throw new Error(CONSENT_REQUIRED);
      const now = new Date().toISOString();
      if (existingId) {
        const found = current.supplements.find((s) => s.id === existingId);
        if (!found) throw new Error("That supplement is no longer on your shelf.");
        const next: SupplementEntry = buildSupplement(parsed.data, existingId, found.createdAt);
        return { ...current, supplements: current.supplements.map((s) => (s.id === existingId ? next : s)) };
      }
      if (current.supplements.length >= MAX_SUPPLEMENTS) throw new Error("Your shelf is full. Remove a supplement to add another.");
      return { ...current, supplements: [...current.supplements, buildSupplement(parsed.data, randomUUID(), now)] };
    });
    return { ok: true, data: diary };
  } catch (error) {
    if (error instanceof Error && (error.message === CONSENT_REQUIRED || error.message.startsWith("That supplement") || error.message.startsWith("Your shelf"))) {
      return { ok: false, error: error.message };
    }
    return actionFailure(error, "Could not save supplement");
  }
}

export async function deleteSupplementAction(id: string): Promise<ActionResult<DiaryData>> {
  const identity = await validateIdentity();
  try {
    const diary = await updateDiary(identity.username, (current) => ({ ...current, supplements: current.supplements.filter((s) => s.id !== id) }));
    return { ok: true, data: diary };
  } catch (error) {
    return actionFailure(error, "Could not remove supplement");
  }
}
