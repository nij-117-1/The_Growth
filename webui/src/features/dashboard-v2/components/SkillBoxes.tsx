"use client";

/** This skill's tasks and notes. Both use the same stores as the Tasks and Notes apps. */
import { NotesBox, type SkillNote } from "@/features/skill-workspace/components/NotesBox";
import { TasksBox } from "@/features/skill-workspace/components/TasksBox";
import { useTasks } from "@/features/tools/tasks/hooks/useTasks";
import { createSkillNoteV2 } from "../lib/skill-page-actions";
import { CARD } from "./skill-ui";

export function SkillTasks({ skillId, skillName }: { skillId: string; skillName: string }) {
  const store = useTasks();
  return (
    <section aria-label="Tasks" className={`${CARD} space-y-2`}>
      <h2 className="text-sm font-semibold">Tasks</h2>
      <TasksBox store={store} subjectId={skillId} skillName={skillName} />
    </section>
  );
}

export function SkillNotes({ skillId, skillName, notes }: { skillId: string; skillName: string; notes: SkillNote[] | null }) {
  return (
    <section aria-label="Notes" className={`${CARD} space-y-2`}>
      <h2 className="text-sm font-semibold">Notes</h2>
      <NotesBox subjectId={skillId} skillName={skillName} notes={notes} create={createSkillNoteV2} />
    </section>
  );
}
