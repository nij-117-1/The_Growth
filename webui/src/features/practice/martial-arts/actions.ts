/**
 * Server Actions for the solo boxing coach. The owner always comes from validateIdentity(), and
 * every read and write is scoped to the active master subject. Each action returns fresh page data.
 */
"use server";

import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { getMasterSubjectScope } from "@/features/master-subject/lib/context";
import { resolveToday } from "../practice-log/lib/data";
import { readSessions, updateSessions } from "../practice-log/lib/store";
import { LIMITS as LOG_LIMITS } from "../practice-log/types";
import { BOXING } from "./lib/curriculum";
import { loadMartialArtsData } from "./lib/data";
import { generatePlan } from "./lib/generate";
import { checkMakeInput, planMinutes, SHARP_PAIN_MESSAGE } from "./lib/plan";
import { buildTechniqueViews, recordDrill, setPassed } from "./lib/progress";
import { readState, updateState } from "./lib/store";
import { LIMITS, type CompleteSessionInput, type MakeSessionInput, type MartialArtsResult, type SessionPlan } from "./types";

const NO_SUBJECT = "Choose a master subject first from the Learning page.";
const NO_PLAN = "That session no longer exists. Reload the page.";

function fail(error: unknown, fallback: string): MartialArtsResult {
  console.warn("[martial-arts]", error instanceof Error ? error.message : error);
  return { ok: false, error: fallback };
}

async function context() {
  const { username } = await validateIdentity();
  return { username, scope: await getMasterSubjectScope(username) };
}

async function done(username: string, clientToday: unknown): Promise<MartialArtsResult> {
  return { ok: true, data: await loadMartialArtsData(username, clientToday) };
}

export async function loadMartialArtsAction(clientToday?: string): Promise<MartialArtsResult> {
  try {
    const { username } = await validateIdentity();
    return await done(username, clientToday);
  } catch (error) {
    return fail(error, "Could not load your coach.");
  }
}

export async function makeSessionAction(input: MakeSessionInput, clientToday?: string): Promise<MartialArtsResult> {
  try {
    const { username, scope } = await context();
    if (!scope.activeId) return { ok: false, error: NO_SUBJECT };
    const checked = checkMakeInput(input);
    if (!checked.ok) {
      // Sharp pain also withdraws an unfinished plan, so it is not followed anyway.
      if (checked.error === SHARP_PAIN_MESSAGE) {
        await updateState(username, scope, (s) => (s.plan && !s.plan.completedAt ? { ...s, plan: null } : s));
      }
      return { ok: false, error: checked.error };
    }
    // Reporting pain withdraws an unfinished pain-free session first, so it cannot be followed
    // if making the lighter one fails.
    if (checked.value.pain !== "none") {
      await updateState(username, scope, (s) => (s.plan && !s.plan.completedAt && s.plan.pain === "none" ? { ...s, plan: null } : s));
    }
    const state = await readState(username, scope);
    const views = buildTechniqueViews(BOXING, state.progress);
    const recent = await readSessions(username, scope);
    const content = await generatePlan({ ...checked.value, views }, recent);
    if (!content) return { ok: false, error: "There is nothing safe to train yet. Rest today." };
    const plan: SessionPlan = {
      id: crypto.randomUUID(),
      date: resolveToday(clientToday),
      ...checked.value,
      ...content,
      createdAt: new Date().toISOString(),
    };
    await updateState(username, scope, (s) => ({ ...s, plan }));
    return await done(username, clientToday);
  } catch (error) {
    return fail(error, "Could not make the session.");
  }
}

export async function completeSessionAction(input: CompleteSessionInput, clientToday?: string): Promise<MartialArtsResult> {
  try {
    const { username, scope } = await context();
    if (!scope.activeId || !scope.subject) return { ok: false, error: NO_SUBJECT };
    const { planId, effort, feel, note } = input ?? {};
    if (typeof planId !== "string" || !planId) return { ok: false, error: NO_PLAN };
    if (!Number.isInteger(effort) || effort < 1 || effort > 10) return { ok: false, error: "Effort must be from 1 to 10." };
    if (!Number.isInteger(feel) || feel < 1 || feel > 5) return { ok: false, error: "Feel must be from 1 to 5." };

    const { plan } = await readState(username, scope);
    if (!plan || plan.id !== planId) return { ok: false, error: NO_PLAN };
    if (plan.completedAt) return await done(username, clientToday);

    const today = resolveToday(clientToday);
    const now = new Date().toISOString();
    const text = typeof note === "string" ? note.trim().slice(0, LIMITS.note) : "";
    const pain = plan.pain === "none" ? "" : `Pain before training: ${plan.pain}${plan.painWhere ? ` (${plan.painWhere})` : ""}.`;
    const sessionId = `martial-${plan.id}`;

    // The log is written first: if it fails, the plan stays open and a retry works. The fixed id
    // stops a retry or a double tap from adding a second entry.
    let full = false;
    await updateSessions(username, scope, (current) => {
      if (current.some((s) => s.id === sessionId)) return current;
      if (current.length >= LOG_LIMITS.maxSessionsPerSubject) {
        full = true;
        return current;
      }
      return [
        ...current,
        {
          id: sessionId,
          date: today,
          subject: scope.subject!.name.slice(0, LOG_LIMITS.subject),
          minutes: planMinutes(plan),
          focus: plan.blocks.map((b) => b.title).join(", ").slice(0, LOG_LIMITS.focus),
          type: "drill",
          effort,
          feel,
          notes: [pain, text].filter(Boolean).join(" ").slice(0, LOG_LIMITS.notes),
          createdAt: now,
          updatedAt: now,
        },
      ];
    });
    if (full) return { ok: false, error: "Your practice log is full for this subject. Delete old entries first." };

    await updateState(username, scope, (s) => {
      if (!s.plan || s.plan.id !== planId || s.plan.completedAt) return s;
      return {
        progress: recordDrill(s.progress, s.plan.blocks.map((b) => b.techniqueId), today),
        plan: { ...s.plan, completedAt: now },
      };
    });
    return await done(username, clientToday);
  } catch (error) {
    return fail(error, "Could not save the session.");
  }
}

export async function setPassedAction(techniqueId: string, passed: boolean, clientToday?: string): Promise<MartialArtsResult> {
  try {
    const { username, scope } = await context();
    if (!scope.activeId) return { ok: false, error: NO_SUBJECT };
    if (typeof techniqueId !== "string" || typeof passed !== "boolean") return { ok: false, error: "No technique was chosen." };
    let refused = "";
    await updateState(username, scope, (s) => {
      const outcome = setPassed(BOXING, s.progress, techniqueId, passed, new Date().toISOString());
      if (!outcome.ok) {
        refused = outcome.error;
        return s;
      }
      return { ...s, progress: outcome.progress };
    });
    if (refused) return { ok: false, error: refused };
    return await done(username, clientToday);
  } catch (error) {
    return fail(error, "Could not save your progress.");
  }
}
