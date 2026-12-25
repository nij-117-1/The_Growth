// src/features/path/lib/cleanup.ts
/** Removes everything the other apps stored for one path. The username must come from validateIdentity(). */
import "server-only";
import { updateUserData } from "@/features/user-data/lib/user-data-store";
import { normalizeCoachDoc } from "../coach/lib/rules";
import { updateKnown } from "../known/lib/store";
import { updateSaved } from "../situations/lib/store";
import { updateToday } from "../today/lib/store";
import { PATH_NAMESPACES, updateScores } from "./store";

export async function removePathData(username: string, pathId: string): Promise<void> {
  const other = (record: { pathId: string }) => record.pathId !== pathId;
  // Coach access goes first, so it is gone even if a later step fails.
  await updateUserData<unknown>(username, PATH_NAMESPACES.coach, null, (stored) => {
    const doc = normalizeCoachDoc(stored);
    return { ...doc, grants: doc.grants.filter(other) };
  });
  await updateScores(username, (doc) => ({ metrics: doc.metrics.filter(other), scores: doc.scores.filter(other) }));
  await updateToday(username, (doc) => ({ ...doc, done: doc.done.filter(other) }));
  await updateSaved(username, (list) => list.filter(other));
  await updateKnown(username, (doc) => ({ entries: doc.entries.filter(other), profiles: doc.profiles.filter(other) }));
}
