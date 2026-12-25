/** Server Actions for the Path map. The owner comes from validateIdentity(). */
"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { removePathData } from "../lib/cleanup";
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { readPaths, updatePaths } from "../lib/store";
import { LIMITS, PathSchema, type ActionResult, type CareerPath } from "../types";
import { draftStages } from "./lib/draft";
import { buildStages, mergeEdit, pickStageId } from "./lib/stages";
import { templateStages } from "./lib/templates";
import { DetailsSchema, IdSchema, NOW_LIMIT, SetupSchema, StagesSchema, type Details, type SetupInput } from "./types";

const TOO_MANY = `You can keep ${LIMITS.paths} paths. Delete one you no longer need first.`;
const GONE = "This path no longer exists. Reload the page.";

type Failure = { ok: false; error: string };
const fail = (error: unknown): Failure => ({
  ok: false,
  error: error instanceof Error ? error.message : "Something went wrong. Try again.",
});

const refresh = () => revalidatePath("/path", "layout");

/**
 * Changes one path under the file lock. The result is parsed before it is written: an invalid
 * record would be dropped by the store's normaliser, so it must never be saved.
 */
async function changePath(id: string, change: (path: CareerPath) => CareerPath): Promise<ActionResult<null>> {
  try {
    const { username } = await validateIdentity();
    const pathId = IdSchema.parse(id);
    await updatePaths(username, (doc) => {
      if (!doc.paths.some((path) => path.id === pathId)) throw new Error(GONE);
      return {
        ...doc,
        paths: doc.paths.map((path) =>
          path.id === pathId ? PathSchema.parse({ ...change(path), updatedAt: new Date().toISOString() }) : path,
        ),
      };
    });
    refresh();
    return { ok: true, data: null };
  } catch (error) {
    return fail(error);
  }
}

export async function createPathAction(input: SetupInput): Promise<ActionResult<{ searched: boolean }>> {
  try {
    const { username } = await validateIdentity();
    const parsed = SetupSchema.safeParse(input);
    if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Check your answers." };
    const { now, mode, ...details } = parsed.data;
    if ((await readPaths(username)).paths.length >= LIMITS.paths) return { ok: false, error: TOO_MANY };

    let plain = templateStages(details.pack, details.field, details.goal);
    let sources: CareerPath["sources"] = [];
    let searched = true;
    if (mode === "ai") {
      const draft = await draftStages(details, now);
      if (!draft.ok) return draft;
      ({ stages: plain, sources, searched } = draft.data);
    }

    const stages = buildStages(plain, randomUUID);
    const time = new Date().toISOString();
    const created = PathSchema.parse({
      ...details,
      id: randomUUID(),
      stages,
      stageId: pickStageId(stages, ""),
      aiDrafted: mode === "ai",
      sources,
      createdAt: time,
      updatedAt: time,
    });
    await updatePaths(username, (doc) => {
      if (doc.paths.length >= LIMITS.paths) throw new Error(TOO_MANY);
      return { activeId: created.id, paths: [...doc.paths, created] };
    });
    refresh();
    return { ok: true, data: { searched } };
  } catch (error) {
    return fail(error);
  }
}

/** Replaces the stages with a new AI draft. Nothing changes if the draft fails. */
export async function redraftPathAction(id: string, now: string): Promise<ActionResult<{ searched: boolean }>> {
  try {
    const { username } = await validateIdentity();
    const path = (await readPaths(username)).paths.find((item) => item.id === IdSchema.parse(id));
    if (!path) return { ok: false, error: GONE };
    const details = DetailsSchema.parse(path);
    const draft = await draftStages(details, String(now).trim().slice(0, NOW_LIMIT));
    if (!draft.ok) return draft;
    const saved = await changePath(path.id, (current) => {
      const stages = buildStages(draft.data.stages, randomUUID, current.stages);
      return { ...current, stages, stageId: pickStageId(stages, ""), aiDrafted: true, sources: draft.data.sources };
    });
    return saved.ok ? { ok: true, data: { searched: draft.data.searched } } : saved;
  } catch (error) {
    return fail(error);
  }
}

export async function saveStagesAction(id: string, stages: unknown): Promise<ActionResult<null>> {
  const parsed = StagesSchema.safeParse(stages);
  if (!parsed.success) return { ok: false, error: "Every stage needs a name, and every checkpoint needs some text." };
  return changePath(id, (path) => {
    const next = mergeEdit(path.stages, parsed.data);
    return { ...path, stages: next, stageId: pickStageId(next, path.stageId) };
  });
}

export async function saveDetailsAction(id: string, input: Details): Promise<ActionResult<null>> {
  const parsed = DetailsSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Check your answers." };
  return changePath(id, (path) => ({ ...path, ...parsed.data }));
}

export async function tickAction(id: string, checkpointId: string, done: boolean): Promise<ActionResult<null>> {
  return changePath(id, (path) => ({
    ...path,
    stages: path.stages.map((stage) => ({
      ...stage,
      checkpoints: stage.checkpoints.map((item) => (item.id === checkpointId ? { ...item, done: done === true } : item)),
    })),
  }));
}

export async function setStageAction(id: string, stageId: string): Promise<ActionResult<null>> {
  return changePath(id, (path) => ({ ...path, stageId: pickStageId(path.stages, stageId) }));
}

export async function confirmPathAction(id: string): Promise<ActionResult<null>> {
  return changePath(id, (path) => ({ ...path, aiDrafted: false }));
}

export async function switchPathAction(id: string): Promise<ActionResult<null>> {
  try {
    const { username } = await validateIdentity();
    const pathId = IdSchema.parse(id);
    await updatePaths(username, (doc) => ({ ...doc, activeId: pathId }));
    refresh();
    return { ok: true, data: null };
  } catch (error) {
    return fail(error);
  }
}

export async function deletePathAction(id: string): Promise<ActionResult<null>> {
  try {
    const { username } = await validateIdentity();
    const pathId = IdSchema.parse(id);
    // The related data goes first: if it fails, the path is still there to delete again.
    await removePathData(username, pathId);
    await updatePaths(username, (doc) => ({ ...doc, paths: doc.paths.filter((path) => path.id !== pathId) }));
    refresh();
    return { ok: true, data: null };
  } catch (error) {
    return fail(error);
  }
}
