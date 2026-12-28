"use client";

/**
 * Choose or create a skill. Its board has three default boxes (tasks, notes, motivation), which can
 * be removed, and the apps and agents the user added.
 */
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useOptimistic, useState, useTransition, type ReactNode } from "react";
import { Bot, ChevronDown, Package, Plus, Sparkles, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { coachId } from "@/features/agent-builder/lib/coach-id";
import { useTasks } from "@/features/tools/tasks/hooks/useTasks";
import { selectMasterSubject } from "@/features/master-subject/actions/master-subjects";
import { MasterSubjectFormDialog } from "@/features/master-subject/components/master-subject-form-dialog";
import { MAX_MASTER_SUBJECTS, notifyMasterSubjectChanged, type MasterSubjectsState } from "@/features/master-subject/types";
import type { SearchablePage } from "@/features/navigation/lib/nav-index";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { applyStarterPack, setBoxShown, setWorkspaceItem, setWorkspaceItems, startSkillFocus } from "../actions";
import { BOXES, BOX_TITLES, skillProjectId, type Box } from "../lib/board";
import { boardOrder, buildAgents, buildApps, forSkillBoard, isRetiredKey, withReplacements, type CatalogEntry, type WorkspaceAgent } from "../lib/catalog";
import { setItems } from "../lib/items";
import { AddItemsDialog, type PickerTab } from "./AddItemsDialog";
import { CoachPanel } from "./CoachPanel";
import { GoalPanel, type GoalView } from "./GoalPanel";
import { AppManagerDialog } from "./AppManagerDialog";
import { AreaLabel } from "./AreaLabel";
import { NotesBox, type SkillNote } from "./NotesBox";
import { StarterPacks, type StarterAgent } from "./StarterPacks";
import { TasksBox } from "./TasksBox";

interface Props {
  subjects: MasterSubjectsState;
  /** Item keys of the active skill. */
  items: string[];
  /** Default boxes the user removed from the active skill. */
  hidden: Box[];
  /** Null when notes could not be loaded. */
  notes: SkillNote[] | null;
  motivation: ReactNode;
  /** The Solo Leveling status for this skill. Null unless the Quest system is on. */
  questPanel: ReactNode;
  /** The level shown on the collapsed Status line. Null when the log could not be read. */
  questLevel: number | null;
  /** The active skill's coach and what it has pinned to the noticeboard. */
  coach: { on: boolean; name: string; focus: string; topics: string[] };
  goal: GoalView;
  /** Activity in the last 7 days for this skill. Null when the log could not be read. */
  activityWeek: number | null;
  pages: SearchablePage[];
  /** Null when agents could not be loaded. */
  agents: WorkspaceAgent[] | null;
  /** Every prebuilt agent, on or off, so a starter pack can offer it. */
  starterAgents: StarterAgent[];
}

export function SkillWorkspace({ subjects, items, hidden, notes, motivation, questPanel, questLevel, coach, goal, activityWeek, pages, agents, starterAgents }: Props) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [saved, applyOptimistic] = useOptimistic(items, (current: string[], change: { keys: string[]; on: boolean }) =>
    setItems(current, change.keys, change.on),
  );
  const [picker, setPicker] = useState<PickerTab | null>(null);
  const [creating, setCreating] = useState(false);
  const [managing, setManaging] = useState(false);
  const [packs, setPacks] = useState(false);
  // One task store for the whole board: the Tasks box and the progress numbers read the same copy.
  const store = useTasks();
  const [filter, setFilter] = useState("All");
  const [query, setQuery] = useState("");

  const agentEntries = useMemo(() => buildAgents(agents ?? []), [agents]);
  const { apps: allApps, byKey, replaced } = useMemo(() => withReplacements(buildApps(pages), agentEntries), [pages, agentEntries]);
  const apps = useMemo(() => forSkillBoard(allApps), [allApps]);
  // What the board holds, with a replaced app shown as its agent.
  const keys = [...new Set(saved.filter((key) => !isRetiredKey(key)).map((key) => byKey.get(key)?.key ?? key))];

  const active = subjects.subjects.find((subject) => subject.id === subjects.activeId) ?? null;
  // Shown in a fixed order, so each app stays where the person last saw it.
  const cards = boardOrder(keys.map((key) => byKey.get(key)).filter((entry): entry is CatalogEntry => Boolean(entry)), allApps);
  // Saved items whose app or agent is gone or switched off. Unknown while agents failed to load.
  const missing = keys.filter((key) => !byKey.has(key) && !(agents === null && key.startsWith("agent:")));
  const labels = [...new Set(cards.map((card) => card.label))];
  const current = labels.includes(filter) ? filter : "All";
  // Search matches the title, description and area, the same way the "Add to skill" picker does.
  const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const matches = (entry: CatalogEntry) => words.every((word) => `${entry.title} ${entry.description} ${entry.label} ${entry.also ?? ""}`.toLowerCase().includes(word));
  const boardShown = cards.filter((card) => (current === "All" || card.label === current) && matches(card));
  const pageMatches = words.length > 0 ? apps.filter(matches) : [];
  const skillTasks = active ? store.tasks.filter((task) => task.projectId === skillProjectId(active.id)) : [];
  const openTasks = skillTasks.filter((task) => !task.completed).length;
  const tasksDone = skillTasks.length - openTasks;

  function choose(id: string) {
    startTransition(async () => {
      const result = await selectMasterSubject(id);
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      notifyMasterSubjectChanged();
      router.refresh();
    });
  }

  /** Removing an agent also removes the saved app keys it stands for. */
  const withOldKeys = (list: string[]) => list.flatMap((key) => [key, ...(replaced.get(key) ?? []).filter((old) => saved.includes(old))]);

  function toggle(key: string, on: boolean) {
    if (!active) return;
    const changed = on ? [key] : withOldKeys([key]);
    startTransition(async () => {
      applyOptimistic({ keys: changed, on });
      const result = changed.length > 1 ? await setWorkspaceItems(active.id, changed, on) : await setWorkspaceItem(active.id, key, on);
      if (!result.ok) toast.error(result.error);
    });
  }

  /** Takes every key off the board in one save. Used by "Remove all" in the picker. */
  function removeAll(removed: string[]) {
    if (!active || removed.length === 0) return;
    const changed = withOldKeys(removed);
    startTransition(async () => {
      applyOptimistic({ keys: changed, on: false });
      const result = await setWorkspaceItems(active.id, changed, false);
      if (!result.ok) toast.error(result.error);
    });
  }

  /** Adds every key in one save. Used by "Add all shown" in the picker. */
  function addAll(newKeys: string[]) {
    if (!active || newKeys.length === 0) return;
    startTransition(async () => {
      applyOptimistic({ keys: newKeys, on: true });
      const result = await setWorkspaceItems(active.id, newKeys, true);
      if (!result.ok) toast.error(result.error);
    });
  }

  function applyPack(packId: string, newKeys: string[]) {
    if (!active) return;
    startTransition(async () => {
      const result = await applyStarterPack(active.id, packId, newKeys).catch(() => ({ ok: false as const, error: "Could not add the starter pack. Please try again." }));
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      setPacks(false);
      toast.success(`Added to ${active.name}`);
    });
  }

  const starterPacks = active && (
    <StarterPacks skill={active} coach={{ id: coachId(active.id), name: coach.name, description: `Your personal coach for ${active.name}.` }} agents={starterAgents} byKey={byKey} added={keys} pending={pending} onApply={applyPack} />
  );

  function showBox(box: Box, shown: boolean) {
    if (!active) return;
    startTransition(async () => {
      const result = await setBoxShown(active.id, box, shown);
      if (!result.ok) toast.error(result.error);
    });
  }

  function removeBox(box: Box) {
    showBox(box, false);
    toast(`Removed ${BOX_TITLES[box]}`, { action: { label: "Undo", onClick: () => showBox(box, true) } });
  }

  function boxBody(box: Box) {
    if (!active) return null;
    if (box === "tasks") return <TasksBox store={store} subjectId={active.id} skillName={active.name} />;
    if (box === "notes") return <NotesBox subjectId={active.id} skillName={active.name} notes={notes} />;
    return motivation;
  }

  const managerButton = (
    <Button variant="outline" className="h-11 sm:h-9" onClick={() => setManaging(true)}>
      <Sparkles className="size-4" aria-hidden="true" /> Ask app manager
    </Button>
  );

  /** Opening an app from the board also makes the sidebars list only this skill's apps. */
  function openApp(event: React.MouseEvent<HTMLAnchorElement>, href: string) {
    if (!active || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    startTransition(async () => {
      const result = await startSkillFocus(active.id);
      // Still open the app if the sidebar could not change: the app itself works either way.
      if (!result.ok) toast.error(result.error);
      router.push(href);
    });
  }

  function remove(entry: CatalogEntry) {
    toggle(entry.key, false);
    toast(`Removed ${entry.title}`, { action: { label: "Undo", onClick: () => toggle(entry.key, true) } });
  }

  return (
    <section aria-labelledby="skill-workspace-heading" className="space-y-4">
      <div className="space-y-2">
        <h1 id="skill-workspace-heading" className="text-2xl font-semibold">{active ? active.name : "Choose a skill"}</h1>
        <p className="text-sm text-muted-foreground">
          One skill, only the apps and agents you picked for it. The chosen skill is also the one the AI tools use.
        </p>
        <ul className="flex flex-wrap items-center gap-2" aria-label="Your skills">
          {subjects.subjects.map((subject) => (
            <li key={subject.id}>
              <Button variant={subject.id === active?.id ? "default" : "outline"} className="h-11 max-w-60 sm:h-9" aria-pressed={subject.id === active?.id} disabled={pending} onClick={() => subject.id !== active?.id && choose(subject.id)}>
                <span className="truncate">{subject.name}</span>
              </Button>
            </li>
          ))}
          <li>
            <Button variant="ghost" className="h-11 sm:h-9" disabled={subjects.subjects.length >= MAX_MASTER_SUBJECTS} onClick={() => setCreating(true)}>
              <Plus className="size-4" aria-hidden="true" /> New skill
            </Button>
          </li>
          {subjects.subjects.length > 0 && (
            <li>
              <Link href="/skills" className="inline-flex min-h-11 items-center px-2 text-sm text-muted-foreground underline underline-offset-4 hover:text-foreground">
                Manage skills
              </Link>
            </li>
          )}
        </ul>
      </div>

      {active && (
        <section aria-labelledby="skill-progress" className="space-y-3">
          <h2 id="skill-progress" className="sr-only">Progress for {active.name}</h2>
          {/* Goal, coach and status sit side by side on desktop, in the same kind of box as the default boxes below. */}
          <div className="grid grid-cols-1 gap-3 lg:grid-cols-3">
            <GoalPanel key={`goal-${active.id}`} subjectId={active.id} goal={goal} hasCoach={coach.on} />
            <CoachPanel key={active.id} subjectId={active.id} name={coach.name} on={coach.on} focus={coach.focus} topics={coach.topics} />
            {questPanel && (
              <details className="group self-start rounded-2xl border border-primary/40 bg-card">
                <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-3 rounded-2xl p-4 text-sm font-medium outline-none focus-visible:ring-2 focus-visible:ring-ring [&::-webkit-details-marker]:hidden">
                  <span className="flex flex-wrap items-center gap-x-2">
                    Status
                    <span className="font-normal text-muted-foreground tabular-nums">{questLevel === null ? "Unknown" : `Level ${questLevel}`}</span>
                  </span>
                  <ChevronDown className="size-4 shrink-0 text-muted-foreground transition-transform group-open:rotate-180 motion-reduce:transition-none" aria-hidden="true" />
                </summary>
                <div className="px-4 pb-4">{questPanel}</div>
              </details>
            )}
          </div>
          <dl className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {[
              ["Open tasks", store.loaded ? String(openTasks) : "…"],
              ["Tasks done", store.loaded ? String(tasksDone) : "…"],
              ["Notes", notes === null ? "—" : String(notes.length)],
              ["Activity this week", activityWeek === null ? "—" : String(activityWeek)],
            ].map(([label, value]) => (
              <div key={label} className="rounded-2xl border border-border bg-card p-3">
                <dt className="text-xs text-muted-foreground">{label}</dt>
                <dd className="text-lg font-semibold tabular-nums">{value}</dd>
              </div>
            ))}
          </dl>
        </section>
      )}
      {active && hidden.length < BOXES.length && (
        <ul className="grid grid-cols-1 gap-3 lg:grid-cols-3" aria-label="Skill boxes">
          {BOXES.filter((box) => !hidden.includes(box)).map((box) => (
            <li key={box} className="relative flex flex-col gap-2 rounded-2xl border border-border bg-card p-4">
              <h2 className="pr-10 text-sm font-semibold">{BOX_TITLES[box]}</h2>
              {boxBody(box)}
              <Button variant="ghost" size="icon" className="absolute right-1.5 top-1.5 size-11 text-muted-foreground" aria-label={`Remove the ${BOX_TITLES[box]} box from ${active.name}`} disabled={pending} onClick={() => removeBox(box)}>
                <X className="size-4" aria-hidden="true" />
              </Button>
            </li>
          ))}
        </ul>
      )}
      {active && hidden.length > 0 && (
        <p className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
          Removed boxes:
          {hidden.map((box) => (
            <Button key={box} variant="ghost" className="h-11 sm:h-9" disabled={pending} onClick={() => showBox(box, true)}>
              <Plus className="size-4" aria-hidden="true" /> {BOX_TITLES[box]}
            </Button>
          ))}
        </p>
      )}

      {!active ? (
        <div className="rounded-2xl border border-dashed border-border p-8 text-center text-sm text-muted-foreground">
          {subjects.subjects.length === 0 ? "Create your first skill, for example Spanish or Thai boxing." : "Pick a skill above to open its board."}
        </div>
      ) : (
        <>
          <Input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search pages by title or description"
            aria-label="Search pages by title or description"
            className="h-11 w-full"
          />
          {/* The toolbar and the grid below always render, so adding or removing an app never moves the page. */}
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <Select value={current} onValueChange={setFilter}>
              <SelectTrigger aria-label="Show category" className="h-11 w-full sm:h-9 sm:w-64">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {["All", ...labels].map((label) => (
                  <SelectItem key={label} value={label}>{label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <div className="flex flex-wrap gap-2">
              <Button className="h-11 sm:h-9" onClick={() => setPicker("apps")}><Plus className="size-4" aria-hidden="true" /> Add app</Button>
              <Button className="h-11 sm:h-9" variant="outline" onClick={() => setPicker("agents")}><Bot className="size-4" aria-hidden="true" /> Add agent</Button>
              <Button className="h-11 sm:h-9" variant="outline" onClick={() => setPacks(true)}><Package className="size-4" aria-hidden="true" /> Starter packs</Button>
              {managerButton}
            </div>
          </div>
          {boardShown.length === 0 ? (
            <p className="rounded-2xl border border-dashed border-border p-6 text-center text-sm text-muted-foreground">
              {keys.length === 0
                ? `${active.name} has no apps or agents yet. Add one above, or take a starter pack.`
                : "Nothing matches this category or search. Choose All or clear the search."}
            </p>
          ) : (
          <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {boardShown.map((card) => (
              <li key={card.key} className="relative">
                <Link href={card.href} onClick={(event) => openApp(event, card.href)} className="flex h-full flex-col gap-2 rounded-2xl border border-border bg-card p-4 outline-none hover:border-primary/50 focus-visible:ring-2 focus-visible:ring-ring">
                  <span className="flex items-center gap-2 pr-10">
                    <card.icon className="size-5 text-primary" aria-hidden="true" />
                    <AreaLabel label={card.label} />
                  </span>
                  <span className="pr-10 font-medium">{card.title}</span>
                  <span className="line-clamp-2 text-sm text-muted-foreground">{card.description}</span>
                </Link>
                <Button variant="ghost" size="icon" className="absolute right-1.5 top-1.5 size-11 text-muted-foreground" aria-label={`Remove ${card.title} from ${active.name}`} onClick={() => remove(card)}>
                  <X className="size-4" aria-hidden="true" />
                </Button>
              </li>
            ))}
          </ul>
          )}
          {words.length > 0 && (
            <section aria-labelledby="skill-page-results" className="space-y-2">
              <h2 id="skill-page-results" className="text-sm font-medium text-muted-foreground" role="status">
                {pageMatches.length} {pageMatches.length === 1 ? "page matches" : "pages match"} &ldquo;{query.trim()}&rdquo;
              </h2>
              {pageMatches.length > 0 && (
                <ul className="space-y-2">
                  {pageMatches.map((entry) => {
                    const on = keys.includes(entry.key);
                    return (
                      <li key={entry.key} className="flex items-center gap-3 rounded-xl border border-border bg-card p-3">
                        <entry.icon className="size-5 shrink-0 text-muted-foreground" aria-hidden="true" />
                        <div className="min-w-0 flex-1">
                          <Link href={entry.href} onClick={(event) => openApp(event, entry.href)} className="block truncate font-medium outline-none hover:text-primary hover:underline focus-visible:ring-2 focus-visible:ring-ring">
                            {entry.title}
                          </Link>
                          <p className="line-clamp-1 text-xs text-muted-foreground">{entry.description}</p>
                        </div>
                        <AreaLabel label={entry.label} />
                        <Button type="button" variant={on ? "secondary" : "outline"} className="h-11 shrink-0 sm:h-9" aria-pressed={on} aria-label={`${on ? "Remove" : "Add"} ${entry.title} ${on ? "from" : "to"} ${active.name}`} disabled={pending} onClick={() => toggle(entry.key, !on)}>
                          {on ? "Added" : <><Plus className="size-4" aria-hidden="true" /> Add</>}
                        </Button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>
          )}
          {missing.length > 0 && (
            <p className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
              {missing.length} saved {missing.length === 1 ? "item is" : "items are"} no longer available.
              <Button variant="outline" className="h-11 sm:h-9" disabled={pending} onClick={() => missing.forEach((key) => toggle(key, false))}>Remove</Button>
            </p>
          )}
          {agents === null && <p role="alert" className="text-sm text-destructive">Your agents could not be loaded. They are still saved. Reload to try again.</p>}
        </>
      )}

      {active && (
        <AddItemsDialog tab={picker} onTabChange={setPicker} skillName={active.name} apps={apps} agents={agentEntries} agentsFailed={agents === null} added={keys} onToggle={toggle} onAddAll={addAll} onRemoveAll={removeAll} />
      )}
      {active && (
        <AppManagerDialog open={managing} onOpenChange={setManaging} subjectId={active.id} skillName={active.name} byKey={byKey}
          onBoard={[...BOXES.filter((box) => !hidden.includes(box)).map((box) => BOX_TITLES[box]), ...cards.map((card) => card.title)]}
          added={keys}
          onToggle={toggle}
        />
      )}
      {active && (
        <Dialog open={packs} onOpenChange={setPacks}>
          <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-2xl">
            <DialogHeader>
              <DialogTitle>Starter packs for {active.name}</DialogTitle>
              <DialogDescription>Adds to your board. Nothing you have is removed.</DialogDescription>
            </DialogHeader>
            {starterPacks}
          </DialogContent>
        </Dialog>
      )}
      <MasterSubjectFormDialog
        open={creating}
        onOpenChange={setCreating}
        onSaved={(subject) => {
          notifyMasterSubjectChanged();
          choose(subject.id);
        }}
      />
    </section>
  );
}
