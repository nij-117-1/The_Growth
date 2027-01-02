/**
 * One skill on Dashboard v2: a header, the numbers that matter, and tabs (Overview, Subskills,
 * Coach, Apps, Agents, Tasks), each with its own address. Server component. The skill must belong to the signed-in person.
 */
import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { Progress } from "@/components/ui/progress";
import { readActivity } from "@/features/activity-log/lib/store";
import { score } from "@/features/activity-log/lib/xp";
import type { ActivityEntry } from "@/features/activity-log/types";
import { MotivationQuote, MotivationQuoteSkeleton } from "@/features/dashboard/components/MotivationQuote";
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { getPages } from "@/features/masteradmin/admin/actions/page-actions";
import { currentNotesRoot } from "@/features/notes/lib/notes-root";
import { listTree } from "@/features/notes/lib/store";
import { listWorkspaceAgents } from "@/features/skill-workspace/lib/agents";
import { skillEntries } from "@/features/skill-workspace/lib/progress";
import { skillStatus, STATE_LABEL } from "@/features/skill-workspace/lib/skill-status";
import type { SkillNote } from "@/features/skill-workspace/components/NotesBox";
import { dateKey } from "@/features/tools/tasks/lib/dates";
import { listSkills, readAppData, readSkill } from "@/features/user-data/lib/skill-store";
import { cn } from "@/lib/utils";
import { normalizeCoach } from "../lib/coach-rules";
import { KIND_LABEL } from "../lib/labels";
import { normalizeBoard } from "../lib/skill-board-rules";
import { withSubskills } from "../lib/skill-entries";
import { accuracy, dailyCounts, streak, subskillStats, suggestNext } from "../lib/skill-stats";
import { SkillApps } from "./SkillApps";
import { SkillCoach } from "./SkillCoach";
import { SkillGoal } from "./SkillGoal";
import { SkillHeaderActions } from "./SkillHeaderActions";
import { SkillNotes, SkillTasks } from "./SkillBoxes";
import { SkillTasksTab } from "./SkillTasksTab";
import { SubskillManager } from "./SubskillManager";
import { countOpenSkillTasks } from "../lib/skill-project";
import { CARD, LINK, PracticeLinks } from "./skill-ui";

export const SKILL_TABS = ["overview", "subskills", "coach", "apps", "agents", "tasks"] as const;
export type SkillTab = (typeof SKILL_TABS)[number];
const TAB_LABEL: Record<SkillTab, string> = { overview: "Overview", subskills: "Subskills", coach: "Coach", apps: "Apps", agents: "Agents", tasks: "Tasks" };

const RECENT = 6;

async function notesIn(folder: string | undefined): Promise<SkillNote[]> {
  if (!folder) return [];
  return (await listTree(await currentNotesRoot()))
    .filter((entry) => entry.kind === "note" && entry.path.startsWith(`${folder}/`))
    .map((entry) => ({ path: entry.path, title: entry.path.slice(folder.length + 1).replace(/\.md$/i, "") }));
}

const logError = (what: string) => (error: unknown) => {
  console.error(`[dashboard-v2] Could not read ${what}:`, error);
  return null;
};

export async function SkillPageV2({ skillId, tab }: { skillId: string; tab: SkillTab }) {
  const { username } = await validateIdentity();
  // An id that is not a safe name, or not one of this person's skills, is simply not found.
  const skill = await readSkill(username, skillId).catch(() => null);
  if (!skill) notFound();

  const [log, skills, stored, coachStored] = await Promise.all([
    readActivity(username).catch(logError("the activity log")),
    listSkills(username).catch(logError("the skills")),
    readAppData<unknown>(username, { area: "skill", skillId: skill.id }, "board", {}).catch(logError("the skill page")),
    readAppData<unknown>(username, { area: "skill", skillId: skill.id }, "coach", {}).catch(logError("the coach")),
  ]);
  const board = stored === null ? null : normalizeBoard(stored);
  const coach = coachStored === null ? null : normalizeCoach(coachStored);
  const openTasks = await countOpenSkillTasks(username, skill.id).catch(logError("the tasks"));
  // Null legacyId: older entries belong to the first skill of the old layout, not to this one.
  const mine = log ? await withSubskills(username, skill.id, skillEntries(log, skill.id, null)) : null;
  const today = dateKey(new Date());
  const points = mine ? score(mine) : null;
  const status = mine ? skillStatus(mine, today) : null;
  const right = mine ? accuracy(mine) : null;
  const active = skill.subskills.filter((item) => !item.archived && !item.mergedInto);
  const stats = mine ? subskillStats(active, mine) : null;
  const href = `/dashboard/skills/${skill.id}`;

  const tiles: [string, string][] = [
    ["This week", status ? `${status.week} done` : "—"],
    ["Streak", mine ? `${streak(mine, today)} days` : "—"],
    ["Right answers", right === null ? "None scored" : `${right}%`],
    ["Last work", status?.lastDay ?? "None yet"],
  ];

  return (
    <div className="mx-auto w-full max-w-6xl space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="min-w-0">
          <Link href="/dashboard" className={`${LINK} gap-1 text-sm`}>
            <ArrowLeft className="size-4" aria-hidden="true" />
            Dashboard
          </Link>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="break-words text-3xl font-bold">{skill.name}</h1>
            <span className="rounded-full border border-border px-2.5 py-0.5 text-xs font-medium text-muted-foreground">
              {KIND_LABEL[skill.kind]}
            </span>
            {(skill.archived || status) && (
              <span className="rounded-full border border-primary/40 bg-primary/10 px-2.5 py-0.5 text-xs font-medium text-primary">
                {skill.archived ? "Archived" : STATE_LABEL[status!.state]}
              </span>
            )}
          </div>
        </div>
        <SkillHeaderActions
          skill={{ id: skill.id, name: skill.name, kind: skill.kind, archived: skill.archived }}
          others={(skills ?? []).filter((item) => !item.archived || item.id === skill.id).map(({ id, name }) => ({ id, name }))}
          tab={tab}
        />
      </div>

      <section aria-label="Progress" className="grid gap-3 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        <div className={`${CARD} space-y-2`}>
          {points === null ? (
            <p role="alert" className="text-sm text-destructive">The level could not be loaded. Nothing was changed.</p>
          ) : (
            <>
              <div className="flex items-baseline justify-between gap-2">
                <p className="text-2xl font-bold tabular-nums">Level {points.level}</p>
                <p className="text-sm text-muted-foreground tabular-nums">{points.total} XP</p>
              </div>
              <Progress value={(points.into / points.needed) * 100} aria-label={`Progress to level ${points.level + 1}`} />
              <p className="text-sm text-muted-foreground tabular-nums">
                {points.needed - points.into} XP to level {points.level + 1}
              </p>
            </>
          )}
        </div>
        <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {tiles.map(([label, value]) => (
            <div key={label} className={`${CARD} flex min-w-0 flex-col justify-center`}>
              <dt className="text-xs text-muted-foreground">{label}</dt>
              <dd className="break-words text-lg font-semibold tabular-nums">{value}</dd>
            </div>
          ))}
        </dl>
      </section>

      <nav aria-label="Skill sections" className="flex gap-1 border-b border-border">
        {SKILL_TABS.map((item) => (
          <Link
            key={item}
            href={item === "overview" ? href : `${href}?tab=${item}`}
            aria-current={item === tab ? "page" : undefined}
            className={cn(
              "inline-flex min-h-11 items-center border-b-2 px-4 text-sm font-medium outline-none focus-visible:ring-2 focus-visible:ring-ring",
              item === tab ? "border-primary text-foreground" : "border-transparent text-muted-foreground hover:text-foreground",
            )}
          >
            {TAB_LABEL[item]}
            {item === "coach" && coach?.on && <span className="ml-1.5 text-xs text-primary">On</span>}
            {item === "subskills" && <span className="ml-1.5 text-muted-foreground tabular-nums">{active.length}</span>}
            {item === "tasks" && openTasks !== null && <span className="ml-1.5 text-muted-foreground tabular-nums">{openTasks}</span>}
            {(item === "apps" || item === "agents") && board && (
              <span className="ml-1.5 text-muted-foreground tabular-nums">
                {board.items.filter((key) => key.startsWith("agent:") === (item === "agents")).length}
              </span>
            )}
          </Link>
        ))}
      </nav>

      {tab === "overview" && (
        <Overview
          skill={{ id: skill.id, name: skill.name }}
          board={board}
          entries={mine}
          stats={stats}
          today={today}
          names={new Map(skill.subskills.map((item) => [item.id, item.name]))}
          notes={await notesIn(board?.notesFolder).catch(logError("the notes"))}
        />
      )}
      {tab === "subskills" && (
        <section aria-label="Subskills">
          <SubskillManager
            skillId={skill.id}
            subskills={skill.subskills
              .filter((item) => !item.mergedInto)
              .map(({ id, name, archived, stage }) => ({ id, name, archived, level: stage ?? null }))}
            stats={stats ?? []}
          />
        </section>
      )}
      {tab === "tasks" && <SkillTasksTab skillId={skill.id} skillName={skill.name} />}
      {tab === "coach" &&
        (coach === null ? (
          <p role="alert" className="text-sm text-destructive">The coach could not be loaded. Nothing was changed.</p>
        ) : (
          <SkillCoach skillId={skill.id} coach={coach} subskills={active.map(({ id, name, stage }) => ({ id, name, level: stage ?? null }))} />
        ))}
      {(tab === "apps" || tab === "agents") &&
        (board === null ? (
          <p role="alert" className="text-sm text-destructive">The apps for this skill could not be loaded. Nothing was changed.</p>
        ) : (
          <AppsTab
            key={tab}
            kind={tab}
            username={username}
            skill={{ id: skill.id, name: skill.name, kind: skill.kind }}
            subskills={active.map(({ id, name }) => ({ id, name }))}
            items={board.items}
          />
        ))}
    </div>
  );
}

async function AppsTab({
  username,
  skill,
  subskills,
  items,
  kind,
}: {
  kind: "apps" | "agents";
  username: string;
  skill: { id: string; name: string; kind: "knowledge" | "physical" | "creative" | "mixed" };
  subskills: { id: string; name: string }[];
  items: string[];
}) {
  const [pages, agents] = await Promise.all([getPages(), listWorkspaceAgents(username).catch(logError("the agents"))]);
  return <SkillApps kind={kind} skill={skill} subskills={subskills} items={items} agents={agents} pages={pages.map(({ title, href, description }) => ({ title, href, description }))} />;
}

function Overview({
  skill,
  board,
  entries,
  stats,
  today,
  names,
  notes,
}: {
  skill: { id: string; name: string };
  board: ReturnType<typeof normalizeBoard> | null;
  entries: ActivityEntry[] | null;
  stats: ReturnType<typeof subskillStats> | null;
  today: string;
  names: Map<string, string>;
  notes: SkillNote[] | null;
}) {
  const next = stats ? suggestNext(stats) : null;
  const days = entries ? dailyCounts(entries, today) : [];
  const most = Math.max(1, ...days.map((day) => day.count));
  const recent = [...(entries ?? [])].sort((a, b) => (b.at ?? b.day).localeCompare(a.at ?? a.day)).slice(0, RECENT);

  return (
    <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
      <div className="min-w-0 space-y-4">
        <section aria-labelledby="skill-next" className={`${CARD} flex flex-wrap items-center justify-between gap-3 border-primary/30`}>
          <div className="min-w-0">
            <h2 id="skill-next" className="text-sm text-muted-foreground">Practise next</h2>
            <p className="break-words text-xl font-semibold">{next ? next.subskill.name : skill.name}</p>
            <p className="text-sm text-muted-foreground">
              {next ? next.reason : "Add subskills to get a suggestion for what to practise."}
            </p>
            {!next && (
              <Link href={`/dashboard/skills/${skill.id}?tab=subskills`} className={`${LINK} text-sm`}>Add subskills</Link>
            )}
          </div>
          <PracticeLinks skillId={skill.id} subskillId={next?.subskill.id} name={next ? next.subskill.name : skill.name} primary />
        </section>

        {board === null ? (
          <p role="alert" className="text-sm text-destructive">Your goal could not be loaded. Nothing was changed.</p>
        ) : (
          <SkillGoal skillId={skill.id} goal={board.goal} progress={board.progress} />
        )}

        {entries !== null && (
          <section aria-labelledby="skill-activity" className={`${CARD} space-y-3`}>
            <h2 id="skill-activity" className="text-sm font-semibold">Last 14 days</h2>
            <ul className="flex h-20 items-end gap-1" aria-label="Work done on each of the last 14 days">
              {days.map(({ day, count }) => (
                <li key={day} className="flex h-full flex-1 items-end" title={`${day}: ${count}`}>
                  <span className="sr-only">{`${day}: ${count} done`}</span>
                  <span
                    aria-hidden="true"
                    className={cn("w-full rounded-sm", count ? "bg-primary" : "bg-muted")}
                    style={{ height: count ? `${(count / most) * 100}%` : "4px" }}
                  />
                </li>
              ))}
            </ul>
            <h3 className="border-t border-border pt-3 text-sm font-semibold">Recent work</h3>
            {recent.length === 0 ? (
              <p className="text-sm text-muted-foreground">No work yet. Finish a practice set and it shows here.</p>
            ) : (
              <ul className="divide-y divide-border text-sm">
                {recent.map((entry) => (
                  <li key={entry.key} className="flex items-center justify-between gap-3 py-2">
                    <span className="min-w-0 truncate">
                      <span className="font-medium">{entry.label}</span>
                      {entry.subskillId && <span className="text-muted-foreground"> · {names.get(entry.subskillId)}</span>}
                    </span>
                    <span className="shrink-0 text-muted-foreground tabular-nums">
                      {entry.total ? `${entry.correct ?? 0}/${entry.total} · ` : ""}
                      {entry.day}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        )}
      </div>

      <div className="min-w-0 space-y-4">
        <SkillTasks skillId={skill.id} skillName={skill.name} />
        <SkillNotes skillId={skill.id} skillName={skill.name} notes={notes} />
        <Suspense fallback={<MotivationQuoteSkeleton />}>
          <MotivationQuote />
        </Suspense>
      </div>
    </div>
  );
}
