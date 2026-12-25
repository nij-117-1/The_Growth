/** CV lines taken from "Get known" entries and achieved milestones. Nothing is rewritten. */
import "server-only";
import { readMilestones } from "@/features/learning/milestones/lib/store";
import { getMasterSubjectScope } from "@/features/master-subject/lib/context";
import { readKnown } from "@/features/path/known/lib/store";
import { TYPE_LABELS } from "@/features/path/known/types";
import type { Evidence } from "../types";

export async function readEvidence(username: string): Promise<Evidence[]> {
  const [known, milestones] = await Promise.allSettled([
    readKnown(username),
    getMasterSubjectScope(username).then((scope) => readMilestones(username, scope)),
  ]);
  const lines: Evidence[] = [];
  if (known.status === "fulfilled") {
    for (const entry of known.value.entries) {
      lines.push({ id: entry.id, text: `${TYPE_LABELS[entry.type]}: ${entry.title} (${entry.date.slice(0, 4)})${entry.link ? ` <${entry.link}>` : ""}` });
    }
  } else console.error("[career] Could not read Get known:", known.reason);
  if (milestones.status === "fulfilled") {
    for (const item of milestones.value.filter((m) => m.status === "achieved")) lines.push({ id: item.id, text: item.criterion });
  } else console.error("[career] Could not read milestones:", milestones.reason);
  return lines;
}
