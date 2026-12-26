/** Server side of the "By skill" dashboard: reads the skills, the active board, and what can be added. */
import { Suspense } from "react";
import { MotivationQuote, MotivationQuoteSkeleton } from "@/features/dashboard/components/MotivationQuote";
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { getMasterSubjectsForUser } from "@/features/master-subject/lib/context";
import { getPages } from "@/features/masteradmin/admin/actions/page-actions";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { currentNotesRoot } from "@/features/notes/lib/notes-root";
import { listTree } from "@/features/notes/lib/store";
import { listWorkspaceAgents } from "../lib/agents";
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
  const [subjects, workspaces, boards, pages, agents] = await Promise.all([
    getMasterSubjectsForUser(username),
    readWorkspaces(username),
    readBoards(username),
    getPages(),
    listWorkspaceAgents(username).catch((error) => {
      console.error("[skill-workspace] Could not load agents:", error);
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
      />
    </div>
  );
}
