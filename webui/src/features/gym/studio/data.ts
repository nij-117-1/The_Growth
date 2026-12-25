/** The signed-in person's saved studio results, oldest first, for server pages. */
import "server-only";
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { dateKey } from "@/features/tools/tasks/lib/dates";
import { practiceDay } from "../practice/lib/session";
import { readPracticeLog } from "../practice/lib/store";
import type { StudioRow } from "./lib/results";

export async function readStudioResults() {
  const { username } = await validateIdentity();
  const today = dateKey(new Date());
  // null means the history could not be read; the drills still work.
  const rows: StudioRow[] | null = await readPracticeLog(username)
    .then((log) => log.filter((entry) => entry.kind === "studio").map((entry) => ({ day: practiceDay(entry), activity: entry.activity, correct: entry.correct, total: entry.total })))
    .catch((error) => {
      console.error("[studio] Could not read results:", error);
      return null;
    });
  return { username, today, rows };
}
