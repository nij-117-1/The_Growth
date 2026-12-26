/** Shared by the Mastery action files. Not a "use server" file, so none of this is a public endpoint. */
import "server-only";
import { z } from "zod";
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { LIMITS, type Field, type MasteryResponse, type Miss } from "../types";
import { forClient } from "./room";
import { readMastery, updateMastery } from "./store";

export const id = z.string().min(1).max(64);
export const answerText = z.string().trim().min(1).max(LIMITS.answer);
export const NO_AI = "The AI could not answer. Nothing was lost. Check Settings > AI, then try again.";

/** A message the person may see. Anything else thrown is replaced by a general one. */
export class Problem extends Error {}

export async function run(work: (username: string) => Promise<MasteryResponse>): Promise<MasteryResponse> {
  const { username } = await validateIdentity();
  try {
    const result = await work(username);
    return result.ok ? { ok: true, doc: forClient(result.doc) } : result;
  } catch (error) {
    if (error instanceof Problem) return { ok: false, error: error.message };
    if (error instanceof z.ZodError) return { ok: false, error: "Something in that form is missing or too long." };
    console.error("[mastery] action failed:", error);
    return { ok: false, error: "That did not work. Try again." };
  }
}

/** Changes one field inside the file lock. */
export async function changeField(username: string, fieldId: string, change: (field: Field) => Field): Promise<MasteryResponse> {
  const doc = await updateMastery(username, (current) => {
    if (!current.fields.some((field) => field.id === fieldId)) throw new Problem("That field no longer exists. Reload the page.");
    return { activeId: fieldId, fields: current.fields.map((field) => (field.id === fieldId ? change(field) : field)) };
  });
  return { ok: true, doc };
}

export async function readField(username: string, fieldId: string): Promise<Field> {
  const field = (await readMastery(username)).fields.find((item) => item.id === id.parse(fieldId));
  if (!field) throw new Problem("That field no longer exists. Reload the page.");
  return field;
}

export const openMisses = (field: Field, topicId: string): Miss[] => field.misses.filter((miss) => miss.topicId === topicId && !miss.fixedDay).slice(0, 5);
