/** Writes finished sessions to the practice log. The username must come from validateIdentity(). */
import "server-only";
import { getMasterSubjectScope } from "@/features/master-subject/lib/context";
import { updateSessions } from "@/features/practice/practice-log/lib/store";
import type { Phase } from "./content";
import { addLogEntry, removeLogEntry, type FinishedSession, type LogOutcome } from "./log-entry";

/** Never throws: the finished session is already saved, and this must not undo or hide that. */
export async function syncPracticeLog(
  username: string,
  session: FinishedSession & { topic: string; phase: Phase },
  done: boolean,
): Promise<LogOutcome> {
  try {
    const scope = await getMasterSubjectScope(username);
    if (!scope.activeId) return "no-subject";
    let outcome: LogOutcome = "failed";
    await updateSessions(username, scope, (current) => {
      const result = done ? addLogEntry(current, session, new Date().toISOString()) : removeLogEntry(current, session);
      outcome = result.outcome;
      return result.list;
    });
    return outcome;
  } catch (error) {
    console.error("[path/today] Could not update the practice log:", error);
    return "failed";
  }
}
