// src/features/learning/one-percent/actions/one-percent.ts
/**
 * Server Actions for "How to Be 1%". The owner always comes from validateIdentity(), never
 * from the client. Paths are tagged with the learner's active master subject when created,
 * and listed only under that subject.
 *
 * Model calls run before the write and never inside the file lock. A revision only proposes
 * changes: nothing is saved until the learner accepts it through saveOnePercentPlanAction.
 */
"use server";

import { randomUUID } from "node:crypto";
import { unstable_rethrow } from "next/navigation";
import { z } from "zod";
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { getLlmForCurrentUser } from "@/features/ai/lib/llm";
import { runStructured } from "@/features/learning/lib/structured";
import { getMasterSubjectScope } from "@/features/master-subject/lib/context";
import { inMasterSubjectScope } from "@/features/master-subject/lib/scope";
import {
  CoachFormSchema,
  PracticeDaySchema,
  CoachReplyOutputSchema,
  MessageInputSchema,
  PLAN_SECTIONS,
  PlanBodySchema,
  PlanChangesSchema,
  RevisionOutputSchema,
  RevisionRequestSchema,
  type ActionResult,
  type CoachForm,
  type CoachMessage,
  type CoachReply,
  type OnePercentSession,
  type OnePercentSessionView,
  type PlanBody,
  type PlanSource,
  type RevisionProposal,
  type SessionList,
} from "../types";
import { SESSION_MISSING, createSession, deleteSession, listSessions, readSession, updateSession } from "../lib/store";
import { COACH_INSTRUCTIONS, PLAN_INSTRUCTIONS, REVISE_INSTRUCTIONS } from "../lib/prompts";
import {
  addVersion,
  changedSections,
  currentPlan,
  findVersion,
  makeVersion,
  mergeSections,
} from "../lib/versions";
import { isPlausibleToday, setPracticeDay } from "../lib/practice";

/** Recent messages sent to the model. Older ones are counted, not sent. */
const HISTORY_WINDOW = 20;
const COACH_TEMPERATURE = 0.4;
const PLAN_TEMPERATURE = 0.5;

type Section = { label: string; value: string | null | undefined };

/** Turns a thrown failure into a value, so its message reaches the learner in production too. */
async function attempt<T>(work: () => Promise<T>): Promise<ActionResult<T>> {
  try {
    return { ok: true, data: await work() };
  } catch (error) {
    unstable_rethrow(error);
    const message = error instanceof Error ? error.message : "";
    // File-system errors carry server paths: never show them.
    const safe = message && !(error && typeof error === "object" && "code" in error);
    return { ok: false, error: safe ? message : "Something went wrong. Nothing was changed." };
  }
}

async function ownerOf(): Promise<string> {
  const identity = await validateIdentity();
  return identity.username;
}

function toView(session: OnePercentSession): OnePercentSessionView {
  const view: Partial<OnePercentSession> = { ...session };
  delete view.owner;
  return view as OnePercentSessionView;
}

/** The path when it is the owner's and under the active master subject. */
async function readScoped(id: string, owner: string): Promise<OnePercentSession | null> {
  const session = await readSession(id, owner);
  return session && inMasterSubjectScope(session, await getMasterSubjectScope(owner)) ? session : null;
}

async function requireSession(id: string, owner: string): Promise<OnePercentSession> {
  const session = await readScoped(id, owner);
  if (!session) throw new Error(SESSION_MISSING);
  return session;
}

function parseWith<S extends z.ZodType>(schema: S, input: unknown, label: string): z.output<S> {
  const parsed = schema.safeParse(input);
  if (!parsed.success) {
    throw new Error(`${label}: ${parsed.error.issues.map((issue) => issue.message).join(", ")}`);
  }
  return parsed.data;
}

function formSections(form: CoachForm): Section[] {
  return [
    { label: "Field", value: form.field },
    { label: "Current level", value: form.current_level },
    { label: "What great looks like to the learner", value: form.goal || null },
    { label: "Hours per week", value: form.hours_per_week },
    { label: "Constraints", value: form.constraints || null },
  ];
}

function transcript(messages: CoachMessage[]): string {
  const recent = messages.slice(-HISTORY_WINDOW);
  const omitted = messages.length - recent.length;
  const speaker = { user: "Learner", assistant: "Coach", note: "Note" } as const;
  const lines = recent.map((message) => `${speaker[message.role]}: ${message.content}`);
  const head = omitted > 0 ? `[${omitted} older message(s) left out]\n` : "";
  return head + (lines.length > 0 ? lines.join("\n") : "Nothing yet.");
}

function planText(plan: PlanBody): string {
  return PLAN_SECTIONS.map((section) => `### ${section.title} (id: ${section.id})\n${plan[section.id]}`).join("\n\n");
}

async function callCoach(sections: Section[]): Promise<CoachReply> {
  const { client, modelName } = await getLlmForCurrentUser({ tier: "light" });
  const result = await runStructured({
    client,
    modelName,
    instructions: COACH_INSTRUCTIONS,
    sections,
    schema: CoachReplyOutputSchema,
    toolName: "coach_reply",
    toolDescription: "Return the coach's reply to the learner and whether enough is known to build the plan.",
    temperature: COACH_TEMPERATURE,
  });
  if (!result.ok) throw new Error(result.error);
  return result.data;
}

/** Starts a path: saves the form, then the coach opens the conversation with it. */
export async function startOnePercentAction(input: unknown): Promise<ActionResult<OnePercentSessionView>> {
  return attempt(async () => {
    const form = parseWith(CoachFormSchema, input, "Check your answers");
    const owner = await ownerOf();
    const scope = await getMasterSubjectScope(owner);
    if (!scope.activeId) throw new Error("Choose a master subject first from the Learning page.");

    const reply = await callCoach([
      ...formSections(form),
      {
        label: "Task",
        value: "Open the conversation. Reflect the answers in two or three sentences and say what happens next.",
      },
    ]);

    const now = new Date().toISOString();
    const session: OnePercentSession = {
      id: randomUUID(),
      owner,
      masterSubjectId: scope.activeId,
      title: form.field,
      form,
      messages: [{ id: randomUUID(), role: "assistant", content: reply.reply, createdAt: now }],
      coachSuggestsPlan: reply.ready_for_plan,
      versions: [],
      practiceDays: [],
      createdAt: now,
      updatedAt: now,
    };
    await createSession(session);
    return toView(session);
  });
}

/** Lists the paths under the active master subject. */
export async function listOnePercentSessionsAction(): Promise<SessionList> {
  const owner = await ownerOf();
  const scope = await getMasterSubjectScope(owner);
  if (!scope.activeId) return { activeSubjectId: null, activeSubjectName: null, sessions: [] };

  const sessions = (await listSessions(owner))
    .filter((session) => inMasterSubjectScope({ masterSubjectId: session.masterSubjectId }, scope))
    .map((session) => ({
      id: session.id,
      title: session.title,
      updatedAt: session.updatedAt,
      hasPlan: session.versions.length > 0,
    }));
  return { activeSubjectId: scope.activeId, activeSubjectName: scope.subject?.name ?? null, sessions };
}

export async function getOnePercentSessionAction(id: string): Promise<OnePercentSessionView | null> {
  const owner = await ownerOf();
  const session = await readScoped(id, owner);
  return session ? toView(session) : null;
}

/** One coach turn. Saves the learner's message and the reply together. */
export async function sendOnePercentMessageAction(id: string, input: unknown): Promise<ActionResult<OnePercentSessionView>> {
  return attempt(async () => {
    const { text } = parseWith(MessageInputSchema, input, "Check your message");
    const owner = await ownerOf();
    const session = await requireSession(id, owner);

    const reply = await callCoach([
      ...formSections(session.form),
      { label: "Conversation so far", value: transcript(session.messages) },
      { label: "Learner's new message", value: text },
    ]);

    const now = new Date().toISOString();
    const updated = await updateSession(id, owner, (current) => ({
      ...current,
      messages: [
        ...current.messages,
        { id: randomUUID(), role: "user", content: text, createdAt: now },
        { id: randomUUID(), role: "assistant", content: reply.reply, createdAt: now },
      ],
      coachSuggestsPlan: reply.ready_for_plan,
      updatedAt: now,
    }));
    return toView(updated);
  });
}

/** Saves changed answers and notes it in the chat. No model call, so the plan is not rewritten. */
export async function updateOnePercentFormAction(id: string, input: unknown): Promise<ActionResult<OnePercentSessionView>> {
  return attempt(async () => {
    const form = parseWith(CoachFormSchema, input, "Check your answers");
    const owner = await ownerOf();
    await requireSession(id, owner);

    const now = new Date().toISOString();
    const updated = await updateSession(id, owner, (current) => ({
      ...current,
      title: form.field,
      form,
      messages: [
        ...current.messages,
        {
          id: randomUUID(),
          role: "note",
          content: `Answers updated: ${form.current_level}, ${form.hours_per_week} hours a week.`,
          createdAt: now,
        },
      ],
      updatedAt: now,
    }));
    return toView(updated);
  });
}

/** Builds the first plan from the answers and the conversation, and saves it as a version. */
export async function buildOnePercentPlanAction(id: string): Promise<ActionResult<OnePercentSessionView>> {
  return attempt(async () => {
    const owner = await ownerOf();
    const session = await requireSession(id, owner);

    const { client, modelName } = await getLlmForCurrentUser();
    const result = await runStructured({
      client,
      modelName,
      instructions: PLAN_INSTRUCTIONS,
      sections: [
        ...formSections(session.form),
        { label: "Conversation so far", value: transcript(session.messages) },
      ],
      schema: PlanBodySchema,
      toolName: "create_plan",
      toolDescription: "Return the learner's plan, one Markdown text for each section id.",
      temperature: PLAN_TEMPERATURE,
    });
    if (!result.ok) throw new Error(result.error);
    const sections = result.data;

    const now = new Date().toISOString();
    const updated = await updateSession(id, owner, (current) => ({
      ...current,
      versions: addVersion(current.versions, makeVersion(randomUUID(), sections, "generated", now)),
      updatedAt: now,
    }));
    return toView(updated);
  });
}

/** Asks the coach to change the current plan. Returns a proposal only; nothing is saved. */
export async function proposeOnePercentRevisionAction(id: string, input: unknown): Promise<ActionResult<RevisionProposal>> {
  return attempt(async () => {
    const { request } = parseWith(RevisionRequestSchema, input, "Check your request");
    const owner = await ownerOf();
    const session = await requireSession(id, owner);

    const plan = currentPlan(session.versions);
    if (!plan) throw new Error("Build a plan first, then ask the coach to change it.");

    const { client, modelName } = await getLlmForCurrentUser();
    const result = await runStructured({
      client,
      modelName,
      instructions: REVISE_INSTRUCTIONS,
      sections: [
        ...formSections(session.form),
        { label: "Current plan", value: planText(plan) },
        { label: "Learner's change request", value: request },
      ],
      schema: RevisionOutputSchema,
      toolName: "revise_plan",
      toolDescription: "Return a one-sentence summary and only the sections that change, with their full new text.",
      temperature: PLAN_TEMPERATURE,
    });
    if (!result.ok) throw new Error(result.error);

    const changes: Partial<PlanBody> = {};
    for (const change of result.data.changes) changes[change.id] = change.body;
    return { summary: result.data.summary, changes };
  });
}

/**
 * Saves section changes as one new version. Used for the learner's own edits ("edited") and
 * for the parts of a proposal they accepted ("revised"). The merge runs against the plan as
 * stored at write time, so another tab's newer edits to other sections are kept.
 */
export async function saveOnePercentPlanAction(
  id: string,
  changes: unknown,
  source: Extract<PlanSource, "edited" | "revised">,
): Promise<ActionResult<OnePercentSessionView>> {
  return attempt(async () => {
    const parsed = PlanChangesSchema.safeParse(changes);
    if (source !== "edited" && source !== "revised") throw new Error("Those changes are not valid. Nothing was saved.");
    if (!parsed.success) throw new Error("Those changes are not valid. Nothing was saved.");
    const owner = await ownerOf();
    await requireSession(id, owner);

    const now = new Date().toISOString();
    const updated = await updateSession(id, owner, (current) => {
      const base = currentPlan(current.versions);
      if (!base) throw new Error("Build a plan first, then make changes.");
      const next = mergeSections(base, parsed.data);
      if (changedSections(base, next).length === 0) return current;
      return {
        ...current,
        versions: addVersion(current.versions, makeVersion(randomUUID(), next, source, now)),
        updatedAt: now,
      };
    });
    return toView(updated);
  });
}

/** Makes an earlier version current. The restore is itself saved as a new version. */
export async function restoreOnePercentVersionAction(id: string, versionId: string): Promise<ActionResult<OnePercentSessionView>> {
  return attempt(async () => {
    const owner = await ownerOf();
    await requireSession(id, owner);

    const now = new Date().toISOString();
    const updated = await updateSession(id, owner, (current) => {
      const version = findVersion(current.versions, versionId);
      if (!version) throw new Error("That version is no longer in the history.");
      return {
        ...current,
        versions: addVersion(current.versions, makeVersion(randomUUID(), version.sections, "restored", now)),
        updatedAt: now,
      };
    });
    return toView(updated);
  });
}

/** Marks or unmarks the daily action for the learner's "today". */
export async function setOnePercentPracticeAction(
  id: string,
  day: string,
  done: boolean,
): Promise<ActionResult<OnePercentSessionView>> {
  return attempt(async () => {
    const parsed = PracticeDaySchema.safeParse(day);
    if (!parsed.success || !isPlausibleToday(parsed.data, new Date())) {
      throw new Error("Check the date on this device, then try again.");
    }
    const owner = await ownerOf();
    await requireSession(id, owner);
    const now = new Date().toISOString();
    const updated = await updateSession(id, owner, (current) => ({
      ...current,
      practiceDays: setPracticeDay(current.practiceDays, parsed.data, done === true),
      updatedAt: now,
    }));
    return toView(updated);
  });
}

/** Deletes one path with its chat, plan history, and practice days. */
export async function deleteOnePercentSessionAction(id: string): Promise<ActionResult<null>> {
  return attempt(async () => {
    const owner = await ownerOf();
    await requireSession(id, owner);
    await deleteSession(id, owner);
    return null;
  });
}
