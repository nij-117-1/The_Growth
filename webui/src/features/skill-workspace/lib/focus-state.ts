/** The skill focus for the signed-in user, read on the server by the authenticated layout. */
import "server-only";
import { readMasterSubjectFile } from "@/features/master-subject/lib/store";
import type { SkillFocus } from "./focus";
import { readWorkspaces } from "./store";

export async function skillFocusFor(username: string, subjectId: string): Promise<SkillFocus | null> {
  const subject = (await readMasterSubjectFile(username)).subjects.find((item) => item.id === subjectId);
  if (!subject) return null;
  const keys = (await readWorkspaces(username))[subjectId] ?? [];
  return {
    subjectId,
    name: subject.name,
    hrefs: keys.filter((key) => key.startsWith("app:")).map((key) => key.slice("app:".length)),
  };
}
