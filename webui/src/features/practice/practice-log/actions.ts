// src/features/practice/practice-log/actions.ts
/**
 * Server Actions for the Practice Log. The owner always comes from validateIdentity(), and every
 * read and write is scoped to the active master subject. Each action returns the refreshed page
 * data, so the client never edits its own copy of the list.
 */
"use server";

import { recordActivity, removeActivity } from "@/features/activity-log/lib/store";
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { getMasterSubjectScope } from "@/features/master-subject/lib/context";
import { debriefSession } from "./lib/debrief";
import { loadPracticeLogData, resolveToday } from "./lib/data";
import { validateSessionInput } from "./lib/sessions";
import { readSessions, updateSessions } from "./lib/store";
import { LIMITS, type PracticeActionResult } from "./types";

const NO_SUBJECT = "Choose a master subject first from the Learning page.";

function fail(error: unknown, fallback: string): PracticeActionResult {
  console.warn("[practice-log]", error instanceof Error ? error.message : error);
  return { ok: false, error: error instanceof Error && error.message ? error.message : fallback };
}

export async function loadPracticeLogAction(clientToday?: string): Promise<PracticeActionResult> {
  try {
    const { username } = await validateIdentity();
    return { ok: true, data: await loadPracticeLogData(username, clientToday) };
  } catch (error) {
    return fail(error, "Could not load your practice log.");
  }
}

export async function savePracticeSessionAction(input: unknown, clientToday?: string): Promise<PracticeActionResult> {
  try {
    const { username } = await validateIdentity();
    const scope = await getMasterSubjectScope(username);
    if (!scope.activeId) return { ok: false, error: NO_SUBJECT };
    const checked = validateSessionInput(input, resolveToday(clientToday));
    if (!checked.ok) return { ok: false, error: checked.error };
    const value = checked.value;
    const now = new Date().toISOString();
    let savedId = value.id ?? crypto.randomUUID();
    let missing = false;
    let full = false;

    await updateSessions(username, scope, (current) => {
      if (value.id) {
        const existing = current.find((s) => s.id === value.id);
        if (!existing) {
          missing = true;
          return current;
        }
        savedId = existing.id;
        return current.map((s) => {
          if (s.id !== existing.id) return s;
          const { id: _id, ...fields } = value;
          void _id;
          // Editing the facts of a session makes an older AI debrief stale, so it is dropped.
          return { ...s, ...fields, updatedAt: now, debrief: undefined };
        });
      }
      if (current.length >= LIMITS.maxSessionsPerSubject) {
        full = true;
        return current;
      }
      const { id: _id, ...fields } = value;
      void _id;
      return [...current, { ...fields, id: savedId, createdAt: now, updatedAt: now }];
    });

    if (missing) return { ok: false, error: "That session no longer exists. Reload the page." };
    if (full) return { ok: false, error: `You have reached ${LIMITS.maxSessionsPerSubject} sessions for this subject. Delete old ones first.` };
    // Entries added by My Path are already in the activity log.
    if (!savedId.startsWith("path-")) {
      await recordActivity(username, [
        { key: `practice-log:${savedId}`, day: value.date, at: null, source: "practice", area: "craft", proof: "self", label: "Practice session", minutes: value.minutes },
      ]);
    }
    return { ok: true, data: await loadPracticeLogData(username, clientToday), savedId };
  } catch (error) {
    return fail(error, "Could not save the session.");
  }
}

export async function deletePracticeSessionAction(id: string, clientToday?: string): Promise<PracticeActionResult> {
  try {
    if (typeof id !== "string" || !id) return { ok: false, error: "No session was chosen." };
    const { username } = await validateIdentity();
    const scope = await getMasterSubjectScope(username);
    if (!scope.activeId) return { ok: false, error: NO_SUBJECT };
    // Only this subject's session counts. A session of another subject is left alone, and so is its activity entry.
    let removed = false;
    await updateSessions(username, scope, (current) => {
      const next = current.filter((s) => s.id !== id);
      removed = next.length !== current.length;
      return next;
    });
    if (removed) await removeActivity(username, [`practice-log:${id}`]);
    return { ok: true, data: await loadPracticeLogData(username, clientToday) };
  } catch (error) {
    return fail(error, "Could not delete the session.");
  }
}

/** Sends one session (and recent weekly totals) to the model and stores the debrief on it. */
export async function debriefPracticeSessionAction(id: string, clientToday?: string): Promise<PracticeActionResult> {
  try {
    if (typeof id !== "string" || !id) return { ok: false, error: "No session was chosen." };
    const { username } = await validateIdentity();
    const scope = await getMasterSubjectScope(username);
    if (!scope.activeId) return { ok: false, error: NO_SUBJECT };
    const data = await loadPracticeLogData(username, clientToday);
    const session = (await readSessions(username, scope)).find((s) => s.id === id);
    if (!session) return { ok: false, error: "That session no longer exists. Reload the page." };

    const outcome = await debriefSession(session, data.insights);
    if (!outcome.ok) return { ok: false, error: outcome.error };

    await updateSessions(username, scope, (current) =>
      current.map((s) => (s.id === id && s.updatedAt === session.updatedAt ? { ...s, debrief: outcome.debrief } : s)),
    );
    return { ok: true, data: await loadPracticeLogData(username, clientToday), savedId: id };
  } catch (error) {
    return fail(error, "Could not make the debrief.");
  }
}
