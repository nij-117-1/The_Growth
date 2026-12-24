/** Server Actions for Story Sayer. The owner always comes from the signed-in session. */
"use server";

import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { asResult, type ActionResult } from "@/features/learning/memory-helper/lib/action-result";
import { DEFAULT_EASE, isGrade, schedule, type Grade } from "@/features/learning/memory-revision/lib/scheduler";
import { getMasterSubjectScope } from "@/features/master-subject/lib/context";
import { safeParse } from "@/lib/validate";
import { generateChapter } from "../lib/generate";
import { changeThread, getThread, insertThread, listThreads } from "../lib/store";
import {
  AddChapterSchema,
  CorrectionSchema,
  MAX_CHAPTERS,
  MAX_THREADS,
  StartThreadSchema,
  type AddChapterInput,
  type StartThreadInput,
  type StoryThread,
} from "../types";

const DAY_MS = 86_400_000;
const CHANGED = "This story changed in another tab. Reload the page and try again.";

async function session() {
  const { username } = await validateIdentity();
  const scope = await getMasterSubjectScope(username);
  return { username, scope };
}

export async function loadThreadsAction() {
  const { username, scope } = await session();
  return { threads: await listThreads(username, scope), hasSubject: scope.activeId !== null, asOf: Date.now() };
}

export async function loadThreadAction(id: string) {
  const { username, scope } = await session();
  return { thread: await getThread(username, scope, id), asOf: Date.now() };
}

export async function startThreadAction(input: StartThreadInput): Promise<ActionResult<{ id: string }>> {
  return asResult(async () => {
    const { username, scope } = await session();
    if (!scope.activeId) throw new Error("Choose a master subject first from the Learning page.");
    const { topic, notes, style } = safeParse(StartThreadSchema, input, "Invalid story");
    const { threadTitle, chapter } = await generateChapter({ topic, notes, style, threadTitle: null, prior: [], parent: null });
    const now = new Date();
    const thread: StoryThread = {
      id: crypto.randomUUID(),
      masterSubjectId: scope.activeId,
      title: threadTitle,
      style,
      chapters: [chapter],
      sched: { intervalDays: 1, ease: DEFAULT_EASE, repetitions: 0, lapses: 0 },
      dueAt: new Date(now.getTime() + DAY_MS).toISOString(),
      lastReviewedAt: null,
      createdAt: now.toISOString(),
      updatedAt: now.toISOString(),
    };
    await insertThread(username, thread, MAX_THREADS);
    return { id: thread.id };
  });
}

export async function addChapterAction(id: string, input: AddChapterInput): Promise<ActionResult<StoryThread>> {
  return asResult(async () => {
    const { username, scope } = await session();
    const { topic, notes, parentId } = safeParse(AddChapterSchema, input, "Invalid topic");
    const thread = await getThread(username, scope, id);
    if (!thread) throw new Error("That story no longer exists.");
    if (thread.chapters.length >= MAX_CHAPTERS) throw new Error(`A story holds ${MAX_CHAPTERS} chapters. Start a new story to continue.`);
    const parent = thread.chapters.find((c) => c.id === parentId) ?? null;
    const { chapter } = await generateChapter({ topic, notes, style: thread.style, threadTitle: thread.title, prior: thread.chapters, parent });
    const lastId = thread.chapters.at(-1)?.id;
    const saved = await changeThread(username, scope, id, (current) => {
      // The chapter was written against this exact story. Never attach it to a different one.
      if (current.chapters.at(-1)?.id !== lastId) throw new Error(CHANGED);
      return { ...current, chapters: [...current.chapters, chapter], updatedAt: chapter.createdAt };
    });
    return saved!;
  });
}

/** Rewrites only the newest chapter. Earlier chapters and their facts are never touched. */
export async function rewriteLastChapterAction(id: string, correction: string): Promise<ActionResult<StoryThread>> {
  return asResult(async () => {
    const { username, scope } = await session();
    const note = safeParse(CorrectionSchema, correction, "Invalid correction");
    const thread = await getThread(username, scope, id);
    const old = thread?.chapters.at(-1);
    if (!thread || !old) throw new Error("That story no longer exists.");
    const prior = thread.chapters.slice(0, -1);
    const { chapter } = await generateChapter({
      topic: old.topic,
      notes: old.notes,
      style: thread.style,
      threadTitle: thread.title,
      prior,
      parent: prior.find((c) => c.id === old.parentId) ?? null,
      correction: note,
    });
    const saved = await changeThread(username, scope, id, (current) => {
      if (current.chapters.at(-1)?.id !== old.id) throw new Error(CHANGED);
      return { ...current, chapters: [...prior, chapter], updatedAt: chapter.createdAt };
    });
    return saved!;
  });
}

export async function removeLastChapterAction(id: string, chapterId: string): Promise<ActionResult<StoryThread>> {
  return asResult(async () => {
    const { username, scope } = await session();
    const saved = await changeThread(username, scope, id, (current) => {
      if (current.chapters.at(-1)?.id !== chapterId) throw new Error(CHANGED);
      if (current.chapters.length === 1) throw new Error("This is the only chapter. Delete the story instead.");
      return { ...current, chapters: current.chapters.slice(0, -1), updatedAt: new Date().toISOString() };
    });
    return saved!;
  });
}

/** Records how well the whole story was recalled and sets the next review time. */
export async function gradeThreadAction(id: string, grade: Grade): Promise<ActionResult<{ thread: StoryThread; early: boolean }>> {
  return asResult(async () => {
    const { username, scope } = await session();
    if (!isGrade(grade)) throw new Error("Choose Again, Hard, Good or Easy.");
    let early = false;
    const saved = await changeThread(username, scope, id, (current) => {
      const now = new Date();
      const result = schedule({ ...current.sched, dueAt: current.dueAt }, grade, now);
      early = result.unchanged;
      const { dueAt, ...sched } = result.state;
      return { ...current, sched, dueAt, lastReviewedAt: now.toISOString() };
    });
    return { thread: saved!, early };
  });
}

export async function deleteThreadAction(id: string): Promise<ActionResult<null>> {
  return asResult(async () => {
    const { username, scope } = await session();
    await changeThread(username, scope, id, () => null);
    return null;
  });
}
