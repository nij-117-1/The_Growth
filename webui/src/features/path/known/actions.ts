/** Server Actions for "Get known". The owner comes from validateIdentity(). Nothing is published. */
"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { AiNotConfiguredError, getLlmForCurrentUser } from "@/features/ai/lib/llm";
import { runStructured } from "@/features/ai/lib/structured";
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { addDays, dateKey } from "@/features/tools/tasks/lib/dates";
import { readPaths } from "../lib/store";
import type { ActionResult } from "../types";
import { entriesForAi } from "./lib/known";
import { readKnown, updateKnown } from "./lib/store";
import {
  DRAFT_KINDS,
  EntryInputSchema,
  KNOWN_LIMITS,
  ProfileSchema,
  type DraftKind,
  type Entry,
  type EntryInput,
  type Profile,
} from "./types";

const PATH_GONE = "That path no longer exists. Reload the page.";
const idSchema = z.string().min(1).max(64);

async function ownedPath(username: string, pathId: unknown) {
  const doc = await readPaths(username);
  return doc.paths.find((path) => path.id === pathId) ?? null;
}

function failure(what: string, error: unknown): { ok: false; error: string } {
  console.error(`[path/known] ${what}:`, error);
  return { ok: false, error: `${what}. Nothing you typed is lost, so try again.` };
}

/** Adds an entry, or updates the one named by `id`. */
export async function saveEntryAction(pathId: string, input: EntryInput, id?: string): Promise<ActionResult<Entry>> {
  const identity = await validateIdentity();
  const parsed = EntryInputSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Check what you typed." };
  // One day of slack: the person may be a time zone ahead of the server.
  if (parsed.data.date > dateKey(addDays(new Date(), 1))) {
    return { ok: false, error: "Add work after it has happened. That date is in the future." };
  }
  if (id !== undefined && !idSchema.safeParse(id).success) return { ok: false, error: "That entry was not found." };
  try {
    if (!(await ownedPath(identity.username, pathId))) return { ok: false, error: PATH_GONE };
    let saved: Entry | null = null;
    let problem = "That entry was not found. It may have been deleted.";
    await updateKnown(identity.username, (doc) => {
      const old = id ? doc.entries.find((entry) => entry.id === id && entry.pathId === pathId) : undefined;
      if (id && !old) return doc;
      if (!old && doc.entries.filter((entry) => entry.pathId === pathId).length >= KNOWN_LIMITS.entries) {
        problem = `You can keep up to ${KNOWN_LIMITS.entries} entries on one path. Delete one first.`;
        return doc;
      }
      saved = { ...parsed.data, id: old?.id ?? randomUUID(), pathId, createdAt: old?.createdAt ?? new Date().toISOString() };
      return { ...doc, entries: [saved, ...doc.entries.filter((entry) => entry.id !== saved!.id)] };
    });
    if (!saved) return { ok: false, error: problem };
    revalidatePath("/path/known");
    return { ok: true, data: saved };
  } catch (error) {
    return failure("Could not save", error);
  }
}

export async function deleteEntryAction(id: string, pathId: string): Promise<ActionResult<null>> {
  const identity = await validateIdentity();
  if (!idSchema.safeParse(id).success || !idSchema.safeParse(pathId).success) return { ok: false, error: "That entry was not found." };
  try {
    // Matches the path too, so an old screen cannot delete an entry kept for another path.
    await updateKnown(identity.username, (doc) => ({
      ...doc,
      entries: doc.entries.filter((entry) => !(entry.id === id && entry.pathId === pathId)),
    }));
    revalidatePath("/path/known");
    return { ok: true, data: null };
  } catch (error) {
    return failure("Could not delete", error);
  }
}

export async function saveProfileAction(input: Profile): Promise<ActionResult<Profile>> {
  const identity = await validateIdentity();
  const parsed = ProfileSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: `Keep your name under ${KNOWN_LIMITS.name} and About me under ${KNOWN_LIMITS.about} characters.` };
  }
  try {
    if (!(await ownedPath(identity.username, parsed.data.pathId))) return { ok: false, error: PATH_GONE };
    await updateKnown(identity.username, (doc) => ({
      ...doc,
      profiles: [parsed.data, ...doc.profiles.filter((profile) => profile.pathId !== parsed.data.pathId)],
    }));
    revalidatePath("/path/known");
    return { ok: true, data: parsed.data };
  } catch (error) {
    return failure("Could not save your profile", error);
  }
}

const draftInputSchema = z.object({
  pathId: idSchema,
  kind: z.enum(DRAFT_KINDS),
  entryIds: z.array(idSchema).min(1).max(KNOWN_LIMITS.aiEntries),
});

const draftSchema = z.object({ text: z.string().max(KNOWN_LIMITS.about).describe("The draft, in plain text.") });

const DRAFT_TASKS: Record<DraftKind, string> = {
  bio: "Write a short first-person bio of at most 80 words.",
  post: "Write a short, modest first-person post of at most 100 words that shares this work. No hashtags.",
};

/** Drafts a bio or post from the chosen entries only. The result is not saved. */
export async function draftAction(input: { pathId: string; kind: DraftKind; entryIds: string[] }): Promise<ActionResult<string>> {
  const identity = await validateIdentity();
  const parsed = draftInputSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: `Tick between 1 and ${KNOWN_LIMITS.aiEntries} entries first.` };
  const { pathId, kind } = parsed.data;
  try {
    const path = await ownedPath(identity.username, pathId);
    if (!path) return { ok: false, error: PATH_GONE };
    const wanted = new Set(parsed.data.entryIds);
    const entries = (await readKnown(identity.username)).entries.filter((entry) => entry.pathId === pathId && wanted.has(entry.id));
    if (!entries.length) return { ok: false, error: "Those entries were not found. Reload the page." };

    const { client, modelName } = await getLlmForCurrentUser();
    const result = await runStructured({
      client,
      modelName,
      instructions: `You help a person describe their real work in plain, everyday words. ${DRAFT_TASKS[kind]}
Use only facts written in the entries. Never add or guess results, numbers, titles, jobs, ages, places, skills, feelings of others or praise. If there is little to say, write less.
Do not promise or suggest fame or future success. Leave out anything that could identify a patient, pupil, customer or child, and any contact details or address.`,
      sections: [
        { label: "Field", value: path.field },
        { label: "Entries", value: entriesForAi(entries) },
      ],
      schema: draftSchema,
      toolName: "give_draft",
      toolDescription: "Return the draft text.",
      temperature: 0.4,
    });
    if (!result.ok) return failure("The AI could not write a draft", result.error);
    return { ok: true, data: result.data.text };
  } catch (error) {
    if (error instanceof AiNotConfiguredError) return { ok: false, error: error.message };
    return failure("The AI could not write a draft", error);
  }
}
