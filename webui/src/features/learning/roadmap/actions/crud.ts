// src/features/learning/roadmap/actions/crud.ts
/**
 * Server Actions for roadmap CRUD backed by DATA_DIR/roadmaps.json.
 * The owner is always derived from the authenticated session (never trusted
 * from the client), so roadmaps stay scoped per user.
 */
"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { getMasterSubjectScope } from "@/features/master-subject/lib/context";
import { safeParse } from "@/lib/validate";
import { failure } from "../lib/result";
import {
  ActionResult,
  CreateRoadmapInput,
  CreateRoadmapInputSchema,
  Roadmap,
  RoadmapSchema,
} from "../types";
import {
  deleteRoadmap as dbDelete,
  getRoadmap as dbGet,
  insertRoadmap as dbInsert,
  listRoadmaps as dbList,
  saveRoadmap as dbSave,
} from "../lib/db";

export async function listRoadmapsAction(): Promise<Roadmap[]> {
  const identity = await validateIdentity();
  const scope = await getMasterSubjectScope(identity.username);
  return dbList(identity.username, scope);
}

export async function getRoadmapAction(id: string): Promise<Roadmap | null> {
  const identity = await validateIdentity();
  const scope = await getMasterSubjectScope(identity.username);
  return dbGet(id, identity.username, scope);
}

export async function createRoadmapAction(
  input: CreateRoadmapInput
): Promise<ActionResult<Roadmap>> {
  const identity = await validateIdentity();
  try {
  const scope = await getMasterSubjectScope(identity.username);
  if (!scope.activeId) return { ok: false, error: "Choose a master subject first from the Learning page." };
  const payload = safeParse(CreateRoadmapInputSchema, input, "Invalid roadmap");

  const now = new Date().toISOString();
  const roadmap: Roadmap = {
    id: crypto.randomUUID(),
    owner: identity.username,
    masterSubjectId: scope.activeId,
    subject: payload.subject.trim(),
    start_level: payload.start_level,
    target_level: payload.target_level,
    mode: payload.mode,
    persona_style: payload.persona_style,
    user_instructions: payload.user_instructions,
    persona: payload.persona,
    main_topics: payload.main_topics.map((title) => ({
      id: crypto.randomUUID(),
      title: title.trim(),
      done: false,
      subtopics: [],
    })),
    createdAt: now,
    updatedAt: now,
  };

  const validated = safeParse(RoadmapSchema, roadmap, "Invalid roadmap document");
  await dbInsert(validated);

  revalidatePath("/learning/roadmap");
  return { ok: true, data: validated };
  } catch (error) {
    return failure(error, "Could not create the roadmap. Try again.");
  }
}

export async function saveRoadmapAction(roadmap: Roadmap): Promise<Roadmap> {
  const identity = await validateIdentity();
  if (roadmap.owner !== identity.username) {
    throw new Error("You are not allowed to modify this roadmap.");
  }

  const scope = await getMasterSubjectScope(identity.username);
  const validated = safeParse(RoadmapSchema, roadmap, "Invalid roadmap document");
  const saved = await dbSave(validated.id, identity.username, validated, scope);
  if (!saved) throw new Error("Roadmap not found.");

  revalidatePath("/learning/roadmap");
  revalidatePath(`/learning/roadmap/${saved.id}`);
  return saved;
}

export async function deleteRoadmapAction(id: string): Promise<ActionResult<null>> {
  const identity = await validateIdentity();
  try {
    const scope = await getMasterSubjectScope(identity.username);
    await dbDelete(safeParse(z.string().min(1), id, "Invalid roadmap"), identity.username, scope);
    revalidatePath("/learning/roadmap");
    return { ok: true, data: null };
  } catch (error) {
    return failure(error, "Could not delete the roadmap. Try again.");
  }
}
