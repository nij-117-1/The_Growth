/** Server side of the "By skill" dashboard: reads the skills, the active board, and what can be added. */
import { Suspense } from "react";
import { StatusWindow } from "@/features/activity-log/components/StatusWindow";
import { summarize } from "@/features/activity-log/lib/entries";
import { readActivity, readQuestSettings } from "@/features/activity-log/lib/store";
import { score } from "@/features/activity-log/lib/xp";
import { MotivationQuote, MotivationQuoteSkeleton } from "@/features/dashboard/components/MotivationQuote";
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { getMasterSubjectScope, getMasterSubjectsForUser } from "@/features/master-subject/lib/context";
import { getPages } from "@/features/masteradmin/admin/actions/page-actions";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { currentNotesRoot } from "@/features/notes/lib/notes-root";
import { listTree } from "@/features/notes/lib/store";
import { dateKey } from "@/features/tools/tasks/lib/dates";
import { listWorkspaceAgents } from "../lib/agents";
import { skillEntries } from "../lib/progress";
import { readBoards, readWorkspaces } from "../lib/store";
import type { SkillNote } from "./NotesBox";
import { SkillWorkspace } from "./SkillWorkspace";

/** The notes inside one skill's folder. None until its first note is made. */
async function notesIn(folder: string | undefined): Promise<SkillNote[]> {
  if (!folder) return [];
  return (await listTree(await currentNotesRoot()))
    .filter((entry) => entry.kind === "note" && entry.path.startsWith(`${folder}/`))
    .map((entry) => ({ path: entry.path, title: entry.path.slice(folder.length + 1).replace(/\.md$/i, "") }));
}

export async function SkillDashboard({ denied }: { denied: boolean }) {
  const { username } = await validateIdentity();
  const [subjects, scope, workspaces, boards, pages, agents, settings, log] = await Promise.all([
    getMasterSubjectsForUser(username),
    getMasterSubjectScope(username),
    readWorkspaces(username),
    readBoards(username),
    getPages(),
    listWorkspaceAgents(username).catch((error) => {
      console.error("[skill-workspace] Could not load agents:", error);
      return null;
    }),
    readQuestSettings(username),
    readActivity(username).catch((error) => {
      console.error("[skill-workspace] Could not read the activity log:", error);
      return null;
    }),
  ]);
  const items = subjects.activeId ? (workspaces[subjects.activeId] ?? []) : [];
  const board = subjects.activeId ? boards[subjects.activeId] : undefined;
  const hidden = board?.hidden ?? [];
  const notes = await notesIn(board?.notesFolder).catch((error) => {
    console.error("[skill-workspace] Could not load notes:", error);
    return null;
  });

  const activeSubject = subjects.subjects.find((subject) => subject.id === subjects.activeId) ?? null;
  // Work is tagged with the skill in use when it happens. Older work counts for the first skill.
  const skillLog = log && activeSubject ? skillEntries(log, activeSubject.id, scope.legacyId) : null;
  const activityWeek = skillLog ? summarize(skillLog, dateKey(new Date())).week : null;
  const questPanel =
    settings.system && activeSubject ? <StatusWindow name={activeSubject.name} result={log === null ? null : score(skillLog ?? [])} /> : null;

  return (
    <div className="mx-auto w-full max-w-6xl space-y-4">
      <SetPageTitle title="" />
      {denied && <p role="alert" className="rounded-xl border border-destructive/40 p-4 text-sm text-destructive">You do not have access to that page.</p>}
      <SkillWorkspace
        key={subjects.activeId ?? "none"}
        subjects={subjects}
        items={items}
        hidden={hidden}
        notes={notes}
        motivation={
          hidden.includes("motivation") ? null : (
            <Suspense fallback={<MotivationQuoteSkeleton />}>
              <MotivationQuote />
            </Suspense>
          )
        }
        pages={pages.map(({ title, href, description }) => ({ title, href, description }))}
        agents={agents}
        questPanel={questPanel}
        activityWeek={activityWeek}
      />
    </div>
  );
}
