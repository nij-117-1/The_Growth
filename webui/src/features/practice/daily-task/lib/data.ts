/** Server-only: builds the data the page needs for the signed-in user's active master subject. */
import "server-only";
import { getMasterSubjectScope } from "@/features/master-subject/lib/context";
import { resolveToday } from "../../practice-log/lib/data";
import { TASK_MINUTES, type TaskData, type TaskForm } from "../types";
import { readState } from "./store";

export async function loadTaskData(username: string, clientToday?: unknown): Promise<TaskData> {
  const today = resolveToday(clientToday);
  const scope = await getMasterSubjectScope(username);
  const state = scope.activeId ? await readState(username, scope) : null;
  const subject = scope.subject;
  const defaults: TaskForm = {
    level: subject?.profile.level ?? "beginner",
    minutes: TASK_MINUTES[1],
    focus: "",
    have: subject?.profile.equipment ?? "",
    custom: "",
  };
  return {
    subject: subject ? { id: subject.id, name: subject.name, kind: subject.kind } : null,
    today,
    form: state?.form ?? defaults,
    offer: state?.offer?.date === today ? state.offer : null,
    history: state?.history ?? [],
  };
}
