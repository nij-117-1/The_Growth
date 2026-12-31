/** Server side of the "By skill" dashboard: reads the skills, the active board, and what can be added. */
import { Suspense } from "react";
import { coachId, coachName } from "@/features/agent-builder/lib/coach-id";
import { listDashboard } from "@/features/agent-builder/lib/memory-store";
import { field } from "@/features/agent-builder/lib/memory-text";
import { goalProgress } from "@/features/agent-builder/lib/coach-settings";
import { readCoachSettings } from "@/features/agent-builder/lib/coach-settings-store";
import { isReplaced } from "@/features/agent-builder/lib/replaced-agents";
import { readMilestones } from "@/features/learning/milestones/lib/store";
import { enabledPrebuiltIds } from "@/features/agent-builder/lib/prebuilt-store";
import { PREBUILT_AGENTS } from "@/features/agent-builder/prebuilt/registry";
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
import { newSeed } from "../lib/shuffle";
import { SkillBoard } from "./SkillBoard";
import type { SkillStatusData } from "./SkillStatus";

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
  const questScore = log === null ? null : score(skillLog ?? []);

  const coachOn = activeSubject ? (await enabledPrebuiltIds(username)).has(coachId(activeSubject.id)) : false;
  const coachSettings = activeSubject ? await readCoachSettings(username, activeSubject.id) : null;
  const coachTitle = activeSubject ? coachSettings?.name || coachName(activeSubject.name) : "";
  const goalText = activeSubject?.profile.goal?.trim() ?? "";
  const latest = coachSettings && goalText ? goalProgress(coachSettings, goalText) : null;
  const milestones = activeSubject
    ? await readMilestones(username, { activeId: activeSubject.id, legacyId: scope.legacyId }).catch((error) => {
        console.error("[skill-workspace] Could not read milestones:", error);
        return [];
      })
    : [];
  const goal = {
    text: goalText,
    progress: latest && { percent: latest.percent, note: latest.note, by: latest.by, on: latest.at.slice(0, 10), change: latest.change },
    milestones: milestones.length ? { achieved: milestones.filter((item) => item.status === "achieved").length, total: milestones.length } : null,
  };
  // The noticeboard is shared by all agents, so only the items this coach put there are shown here.
  const coachTopics =
    coachOn && activeSubject
      ? await listDashboard(username)
          .then((list) => list.filter((item) => item.status === "open" && item.from === field(coachTitle)).map((item) => item.title))
          .catch((error) => {
            console.error("[skill-workspace] Could not read the noticeboard:", error);
            return [];
          })
      : [];

  // Plain data for the Status box. Levels are shown only when the quest system is on.
  const questOn = Boolean(settings.system && activeSubject);
  const status: SkillStatusData = {
    questOn,
    quest: questOn && questScore ? { level: questScore.level, into: questScore.into, needed: questScore.needed, total: questScore.total, areas: questScore.areas } : null,
    activityWeek,
    goalPercent: goal.progress?.percent ?? null,
  };

  return (
    <div className="mx-auto w-full max-w-6xl space-y-4">
      <SetPageTitle title="" />
      {denied && <p role="alert" className="rounded-xl border border-destructive/40 p-4 text-sm text-destructive">You do not have access to that page.</p>}
      <SkillBoard
        key={subjects.activeId ?? "none"}
        shuffleSeed={newSeed()}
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
        starterAgents={PREBUILT_AGENTS.filter((agent) => !isReplaced(agent.id)).map(({ id, name, description }) => ({ id, name, description }))}
        status={status}
        coach={{ on: coachOn, name: coachTitle, focus: coachSettings?.focus ?? "", topics: coachTopics.slice(-3).reverse() }}
        goal={goal}
      />
    </div>
  );
}
