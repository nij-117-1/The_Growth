"use server";

import { z } from "zod";
import { revalidatePath } from "next/cache";
import { changeMarks, patchDocument, ReaderError, removeDocument } from "../lib/store";
import { DocIdSchema, MarkOpSchema, ProgressSchema, TitleSchema, type MarkOp, type Progress } from "../types";

export type ActionResult = { ok: true } | { ok: false; error: string };

async function run(work: () => Promise<void>): Promise<ActionResult> {
  try {
    await work();
    return { ok: true };
  } catch (error) {
    if (error instanceof ReaderError) return { ok: false, error: error.message };
    console.error("[reader]", error);
    return { ok: false, error: "That could not be saved. Please try again." };
  }
}

export async function renameDocument(id: string, title: string): Promise<ActionResult> {
  return run(async () => {
    await patchDocument(DocIdSchema.parse(id), { title: TitleSchema.parse(title) });
    revalidatePath("/learn/reader");
  });
}

export async function starDocument(id: string, starred: boolean): Promise<ActionResult> {
  return run(async () => {
    await patchDocument(DocIdSchema.parse(id), { starred: z.boolean().parse(starred) });
    revalidatePath("/learn/reader");
  });
}

export async function deleteDocument(id: string): Promise<ActionResult> {
  return run(async () => {
    await removeDocument(DocIdSchema.parse(id));
    revalidatePath("/learn/reader");
  });
}

export async function saveProgress(id: string, progress: Progress): Promise<ActionResult> {
  return run(async () => {
    const { page, offset, pages } = ProgressSchema.parse(progress);
    await patchDocument(DocIdSchema.parse(id), { page, offset, pages, openedAt: Date.now() });
  });
}

export async function saveMarks(id: string, ops: MarkOp[]): Promise<ActionResult> {
  return run(() => changeMarks(DocIdSchema.parse(id), z.array(MarkOpSchema).max(500).parse(ops)));
}
