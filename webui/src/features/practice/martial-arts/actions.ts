/**
 * Server Actions for the solo boxing coach. The owner always comes from validateIdentity(), and
 * every read and write is scoped to the active master subject. Each action returns fresh page data.
 */
"use server";

import { recordActivity } from "@/features/activity-log/lib/store";
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { getMasterSubjectScope } from "@/features/master-subject/lib/context";
import { resolveToday } from "../practice-log/lib/data";
import { readSessions, updateSessions } from "../practice-log/lib/store";
import { LIMITS as LOG_LIMITS } from "../practice-log/types";
import { BOXING } from "./lib/curriculum";
import { coachScope, loadMartialArtsData } from "./lib/data";
import { generatePlan } from "./lib/generate";
import { checkMakeInput, planMinutes, RED_FLAG_MESSAGE, SHARP_PAIN_MESSAGE } from "./lib/plan";
import { buildTechniqueViews, recordDrill, setPassed } from "./lib/progress";
import { readState, updateState } from "./lib/store";
import { LIMITS, type CompleteSessionInput, type MakeSessionInput, type MartialArtsResult, type SessionPlan } from "./types";

const NO_PLAN = "That session no longer exists. Reload the page.";

function fail(error: unknown, fallback: string): MartialArtsResult {
  console.warn("[martial-arts]", error instanceof Error ? error.message : error);
  return { ok: false, error: fallback };
}

/** `subject` is where coach progress lives; `scope` is the active master subject, which may be none. */
async function context() {
  const { username } = await validateIdentity();
  const scope = await getMasterSubjectScope(username);
  return { username, scope, coach: await coachScope(username, scope) };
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
    const { username, scope, coach } = await context();
    const checked = checkMakeInput(input);
    if (!checked.ok) {
      // Sharp pain and red flags also withdraw an unfinished plan, so it is not followed anyway.
      if (checked.error === SHARP_PAIN_MESSAGE || checked.error === RED_FLAG_MESSAGE) {
        await updateState(username, coach, (s) => (s.plan && !s.plan.completedAt ? { ...s, plan: null } : s));
      }
      return { ok: false, error: checked.error };
    }
    // Reporting pain withdraws an unfinished pain-free session first, so it cannot be followed
    // if making the lighter one fails.
    if (checked.value.pain !== "none") {
      await updateState(username, coach, (s) => (s.plan && !s.plan.completedAt && s.plan.pain === "none" ? { ...s, plan: null } : s));
    }
    const state = await readState(username, coach);
    const views = buildTechniqueViews(BOXING, state.progress);
    const recent = scope.activeId ? await readSessions(username, scope) : [];
    const content = await generatePlan({ ...checked.value, views }, recent);
    if (!content) return { ok: false, error: "There is nothing safe to train yet. Rest today." };
    const plan: SessionPlan = {
      id: crypto.randomUUID(),
      date: resolveToday(clientToday),
      ...checked.value,
      ...content,
      createdAt: new Date().toISOString(),
    };
    await updateState(username, coach, (s) => ({ ...s, plan }));
    return await done(username, clientToday);
  } catch (error) {
    return fail(error, "Could not make the session.");
  }
}

export async function completeSessionAction(input: CompleteSessionInput, clientToday?: string): Promise<MartialArtsResult> {
  try {
    const { username, scope, coach } = await context();
    const { planId, effort, feel, note } = input ?? {};
    if (typeof planId !== "string" || !planId) return { ok: false, error: NO_PLAN };
    if (!Number.isInteger(effort) || effort < 1 || effort > 10) return { ok: false, error: "Effort must be from 1 to 10." };
    if (!Number.isInteger(feel) || feel < 1 || feel > 5) return { ok: false, error: "Feel must be from 1 to 5." };

    const { plan, progress } = await readState(username, coach);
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
    // The practice log is per subject. Log there only for a boxing subject, or one that already holds coach progress.
    const name = scope.subject?.name ?? "";
    const holdsProgress = Object.keys(progress).length > 0;
    if (scope.subject && (holdsProgress || /box/i.test(name))) {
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
            subject: (/box/i.test(name) ? name : "Boxing").slice(0, LOG_LIMITS.subject),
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
    }
    if (full) return { ok: false, error: "Your practice log is full for this subject. Delete old entries first." };

    await recordActivity(username, [{ key: `boxing:${plan.id}`, day: today, at: now, source: "practice", area: "body", proof: "self", label: "Boxing session" }]);

    await updateState(username, coach, (s) => {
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
    const { username, coach } = await context();
    if (typeof techniqueId !== "string" || typeof passed !== "boolean") return { ok: false, error: "No technique was chosen." };
    let refused = "";
    await updateState(username, coach, (s) => {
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
