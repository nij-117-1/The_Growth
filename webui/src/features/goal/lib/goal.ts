/** Reads the one shared goal. The username must come from validateIdentity(). */
import "server-only";
import { readMasterSubjectFile } from "@/features/master-subject/lib/store";
import { activePath } from "@/features/path/lib/paths";
import { readPaths } from "@/features/path/lib/store";
import type { SharedGoal } from "../types";
import { minutesFromHours } from "./mapping";

/** The active path wins, then the active master subject. Throws only when neither can be read. */
export async function readSharedGoal(username: string): Promise<SharedGoal | null> {
  const [paths, subjects] = await Promise.allSettled([readPaths(username), readMasterSubjectFile(username)]);
  if (paths.status === "rejected" && subjects.status === "rejected") throw paths.reason;
  for (const result of [paths, subjects]) {
    if (result.status === "rejected") console.error("[goal] Could not read one source:", result.reason);
  }

  const path = paths.status === "fulfilled" ? activePath(paths.value) : null;
  const file = subjects.status === "fulfilled" ? subjects.value : null;
  const subject = file?.subjects.find((item) => item.id === file.activeId) ?? null;
  const goal = path?.goal ?? subject?.profile.goal;
  if (!goal) return null;

  return {
    goal,
    pack: path?.pack ?? null,
    minutesPerDay: minutesFromHours(path?.hoursPerWeek ?? subject?.profile.hoursPerWeek),
    subjectName: subject?.name ?? null,
    hasPath: path !== null,
  };
}
