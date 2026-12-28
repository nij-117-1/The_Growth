"use client";

/**
 * The "By skill" board. Desktop: apps and goal on the left; Status and Motivation at the top of the right
 * column, then the coach and work boxes. Phone: Status, Motivation, Goal, then the apps list (collapsible).
 */
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useOptimistic, useState, useTransition, type MouseEvent, type ReactNode } from "react";
import { Bot, ChevronDown, Package, Plus, RefreshCw, Sparkles, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { setPrebuiltAgentAction } from "@/features/agent-builder/actions/prebuilt-actions";
import { CoachDialog } from "@/features/agent-builder/components/coach/coach-dialog";
import { coachId } from "@/features/agent-builder/lib/coach-id";
import { selectMasterSubject } from "@/features/master-subject/actions/master-subjects";
import { MasterSubjectFormDialog } from "@/features/master-subject/components/master-subject-form-dialog";
import { MAX_MASTER_SUBJECTS, notifyMasterSubjectChanged, type MasterSubjectsState } from "@/features/master-subject/types";
import type { SearchablePage } from "@/features/navigation/lib/nav-index";
import { useTasks } from "@/features/tools/tasks/hooks/useTasks";
import { applyStarterPack, setBoxShown, setWorkspaceItem, setWorkspaceItems, startSkillFocus } from "../actions";
import { BOXES, BOX_TITLES, skillProjectId, type Box } from "../lib/board";
import { boardOrder, buildAgents, buildApps, forSkillBoard, isRetiredKey, withReplacements, type CatalogEntry, type WorkspaceAgent } from "../lib/catalog";
import { setItems } from "../lib/items";
import { newSeed, pageOf, shuffleBySeed } from "../lib/shuffle";
import { AddItemsDialog, type PickerTab } from "./AddItemsDialog";
import { AppManagerDialog } from "./AppManagerDialog";
import { AreaLabel } from "./AreaLabel";
import { GoalPanel, type GoalView } from "./GoalPanel";
import { NotesBox, type SkillNote } from "./NotesBox";
import { SkillStatus, type SkillStatusData } from "./SkillStatus";
import { StarterPacks, type StarterAgent } from "./StarterPacks";
import { TasksBox } from "./TasksBox";

/** Apps per page on the board. A 3-column grid makes 4 rows of 12. */
const PAGE_SIZE = 12;

interface Props {
  /** Random per request, from the server, so the first paint and the hydrated page agree. */
  shuffleSeed: number;
  subjects: MasterSubjectsState;
  items: string[];
  hidden: Box[];
  notes: SkillNote[] | null;
  motivation: ReactNode;
  status: SkillStatusData;
  coach: { on: boolean; name: string; focus: string; topics: string[] };
  goal: GoalView;
  pages: SearchablePage[];
  agents: WorkspaceAgent[] | null;
  starterAgents: StarterAgent[];
}

const buttonBase = "inline-flex h-11 items-center justify-center gap-2 rounded-md px-4 text-sm font-medium outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50 sm:h-9";

export function SkillBoard({ shuffleSeed, subjects, items, hidden, notes, motivation, status, coach, goal, pages, agents, starterAgents }: Props) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [saved, applyOptimistic] = useOptimistic(items, (current: string[], change: { keys: string[]; on: boolean }) =>
    setItems(current, change.keys, change.on),
  );
  const [picker, setPicker] = useState<PickerTab | null>(null);
  const [creating, setCreating] = useState(false);
  const [managing, setManaging] = useState(false);
  const [packs, setPacks] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [appsOpen, setAppsOpen] = useState(true);
  const [coachMore, setCoachMore] = useState(false);
  const [editingCoach, setEditingCoach] = useState(false);
  const store = useTasks();
  const [filter, setFilter] = useState("All");
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  // The seed from the server is used until the person presses Shuffle.
  const [seedOverride, setSeedOverride] = useState<number | null>(null);
  const seed = seedOverride ?? shuffleSeed;

  const agentEntries = useMemo(() => buildAgents(agents ?? []), [agents]);
  const { apps: allApps, byKey, replaced } = useMemo(() => withReplacements(buildApps(pages), agentEntries), [pages, agentEntries]);
  const apps = useMemo(() => forSkillBoard(allApps), [allApps]);
  const keys = [...new Set(saved.filter((key) => !isRetiredKey(key)).map((key) => byKey.get(key)?.key ?? key))];

  const active = subjects.subjects.find((subject) => subject.id === subjects.activeId) ?? null;
  const cards = boardOrder(keys.map((key) => byKey.get(key)).filter((entry): entry is CatalogEntry => Boolean(entry)), allApps);
  const missing = keys.filter((key) => !byKey.has(key) && !(agents === null && key.startsWith("agent:")));
  const labels = [...new Set(cards.map((card) => card.label))];
  const current = labels.includes(filter) ? filter : "All";
  const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const matches = (entry: CatalogEntry) => words.every((word) => `${entry.title} ${entry.description} ${entry.label} ${entry.also ?? ""}`.toLowerCase().includes(word));
  const boardShown = cards.filter((card) => (current === "All" || card.label === current) && matches(card));
  // Random order for this seed, then split into pages. Every app is reachable by the pager.
  const ordered = shuffleBySeed(boardShown, seed);
  const view = pageOf(ordered, page, PAGE_SIZE);
  const pageMatches = words.length > 0 ? apps.filter(matches) : [];
  const skillTasks = active ? store.tasks.filter((task) => task.projectId === skillProjectId(active.id)) : [];
  const openTasks = skillTasks.filter((task) => !task.completed).length;

  function shuffleApps() {
    setSeedOverride(newSeed());
    setPage(1);
  }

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

  function removeAll(removed: string[]) {
    if (!active || removed.length === 0) return;
    const changed = withOldKeys(removed);
    startTransition(async () => {
      applyOptimistic({ keys: changed, on: false });
      const result = await setWorkspaceItems(active.id, changed, false);
      if (!result.ok) toast.error(result.error);
    });
  }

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

  function remove(entry: CatalogEntry) {
    toggle(entry.key, false);
    toast(`Removed ${entry.title}`, { action: { label: "Undo", onClick: () => toggle(entry.key, true) } });
  }

  function openApp(event: MouseEvent<HTMLAnchorElement>, href: string) {
    if (!active || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    startTransition(async () => {
      const result = await startSkillFocus(active.id);
      if (!result.ok) toast.error(result.error);
      router.push(href);
    });
  }

  function setCoach(next: boolean) {
    if (!active) return;
    startTransition(async () => {
      const result = await setPrebuiltAgentAction(coachId(active.id), next).catch(() => ({ ok: false as const, error: "Could not save your choice. Try again." }));
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      if (!next) toast(`Removed ${coach.name}. Its memory and chats are kept.`, { action: { label: "Undo", onClick: () => setCoach(true) } });
      router.refresh();
    });
  }

  if (!active) {
    return (
      <section aria-labelledby="skill-preview-heading" className="space-y-4">
        <h1 id="skill-preview-heading" className="text-2xl font-semibold">Choose a skill</h1>
        <div className="rounded-2xl border border-dashed border-border p-8 text-center text-sm text-muted-foreground">
          {subjects.subjects.length === 0 ? "Create your first skill, for example Spanish or Thai boxing." : "Pick a skill to open its board."}
        </div>
        {subjects.subjects.length === 0 && <Button className="h-11 sm:h-9" onClick={() => setCreating(true)}><Plus className="size-4" aria-hidden="true" /> New skill</Button>}
        <MasterSubjectFormDialog open={creating} onOpenChange={setCreating} onSaved={(subject) => { notifyMasterSubjectChanged(); choose(subject.id); }} />
      </section>
    );
  }

  return (
    <section aria-labelledby="skill-preview-heading" className="space-y-4">
      {/* Header: the skill and a way to switch it. One place for skill changes. */}
      <header className="flex flex-wrap items-end justify-between gap-3 border-b border-border pb-3">
        <div className="min-w-0">
          <p className="text-sm font-medium uppercase tracking-wide text-primary">Skill</p>
          <h1 id="skill-preview-heading" className="text-3xl font-bold leading-tight wrap-anywhere sm:text-4xl">{active.name}</h1>
        </div>
        <div className="flex items-center gap-2">
          <Select value={active.id} onValueChange={(id) => id !== active.id && choose(id)} disabled={pending}>
            <SelectTrigger aria-label="Switch skill" className="h-11 w-52 sm:h-9">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {subjects.subjects.map((subject) => (
                <SelectItem key={subject.id} value={subject.id}>{subject.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button variant="ghost" className="h-11 sm:h-9" disabled={subjects.subjects.length >= MAX_MASTER_SUBJECTS} onClick={() => setCreating(true)}>
            <Plus className="size-4" aria-hidden="true" /> New skill
          </Button>
        </div>
      </header>

      {/*
        Placement. Phone (one column): status, motivation, goal, apps, side panel.
        Desktop (three columns): goal and apps on the left; status and motivation at the top of the right column,
        then the side panel below them.
      */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="order-1 min-w-0 lg:order-none lg:col-start-3 lg:row-start-1">
          <SkillStatus data={status} openTasks={store.loaded ? openTasks : null} />
        </div>

        {!hidden.includes("motivation") && (
          <details open className="group order-2 rounded-2xl border border-border bg-card lg:order-none lg:col-start-3 lg:row-start-2">
            <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-3 rounded-2xl p-4 text-sm font-semibold outline-none focus-visible:ring-2 focus-visible:ring-ring [&::-webkit-details-marker]:hidden">
              Motivation
              <ChevronDown className="size-4 shrink-0 text-muted-foreground transition-transform group-open:rotate-180 motion-reduce:transition-none" aria-hidden="true" />
            </summary>
            <div className="px-4 pb-4">{motivation}</div>
          </details>
        )}

        <div className="order-3 min-w-0 lg:order-none lg:col-span-2 lg:col-start-1 lg:row-start-1">
          <GoalPanel key={`goal-${active.id}`} subjectId={active.id} goal={goal} hasCoach={coach.on} />
        </div>

        {/* Apps. On phones this list can be collapsed; on desktop it is always open. */}
        <section aria-labelledby="preview-apps-heading" className="order-4 min-w-0 space-y-3 lg:order-none lg:col-span-2 lg:col-start-1 lg:row-span-2 lg:row-start-2">
          <div className="flex items-center justify-between gap-2">
            <h2 id="preview-apps-heading" className="text-lg font-semibold">
              Apps <span className="font-normal text-muted-foreground tabular-nums">({cards.length})</span>
            </h2>
            <Button
              variant="outline"
              className="h-11 lg:hidden"
              aria-expanded={appsOpen}
              aria-controls="preview-apps-body"
              onClick={() => setAppsOpen((open) => !open)}
            >
              {appsOpen ? "Collapse" : "Expand"}
              <ChevronDown className={`size-4 transition-transform motion-reduce:transition-none ${appsOpen ? "rotate-180" : ""}`} aria-hidden="true" />
            </Button>
          </div>

          <div id="preview-apps-body" className={appsOpen ? "space-y-3" : "hidden space-y-3 lg:block"}>
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
              <Input
                type="search"
                value={query}
                onChange={(event) => { setQuery(event.target.value); setPage(1); }}
                placeholder="Search pages by title or description"
                aria-label="Search pages by title or description"
                className="h-11 flex-1 sm:h-9"
              />
              <Select value={current} onValueChange={(value) => { setFilter(value); setPage(1); }}>
                <SelectTrigger aria-label="Show category" className="h-11 w-full sm:h-9 sm:w-56">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {["All", ...labels].map((label) => (
                    <SelectItem key={label} value={label}>{label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {/* One add menu instead of four buttons. */}
              <div className="relative">
                <button
                  type="button"
                  aria-expanded={menuOpen}
                  aria-haspopup="menu"
                  onClick={() => setMenuOpen((open) => !open)}
                  className={`${buttonBase} w-full bg-primary text-primary-foreground hover:bg-primary/90 sm:w-auto`}
                >
                  <Plus className="size-4" aria-hidden="true" /> Add <ChevronDown className="size-4" aria-hidden="true" />
                </button>
                {menuOpen && (
                  <div role="menu" className="absolute right-0 z-10 mt-1 flex w-56 flex-col rounded-xl border border-border bg-card p-1 shadow-md">
                    {[
                      { label: "App", icon: Plus, run: () => setPicker("apps") },
                      { label: "Agent", icon: Bot, run: () => setPicker("agents") },
                      { label: "Starter pack", icon: Package, run: () => setPacks(true) },
                      { label: "Ask app manager", icon: Sparkles, run: () => setManaging(true) },
                    ].map((item) => (
                      <button
                        key={item.label}
                        type="button"
                        role="menuitem"
                        onClick={() => { setMenuOpen(false); item.run(); }}
                        className="flex h-11 items-center gap-2 rounded-lg px-3 text-left text-sm hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring sm:h-9"
                      >
                        <item.icon className="size-4 text-muted-foreground" aria-hidden="true" /> {item.label}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {boardShown.length === 0 ? (
              <p className="rounded-2xl border border-dashed border-border p-6 text-center text-sm text-muted-foreground">
                {keys.length === 0
                  ? `${active.name} has no apps or agents yet. Use Add, or start with a starter pack.`
                  : "Nothing matches this category or search. Choose All or clear the search."}
              </p>
            ) : (
              <>
                <nav aria-label="Apps pages" className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-3">
                    <p role="status" className="text-sm text-muted-foreground tabular-nums">
                      Showing {view.from}–{view.to} of {ordered.length} {ordered.length === 1 ? "app" : "apps"}
                    </p>
                    <Button variant="ghost" className="h-11 sm:h-9" disabled={pending} onClick={shuffleApps}>
                      <RefreshCw className="size-4" aria-hidden="true" /> Shuffle order
                    </Button>
                  </div>
                  {view.pages > 1 && (
                    <div className="flex items-center gap-2">
                      <Button variant="outline" className="h-11 sm:h-9" disabled={view.current <= 1} onClick={() => setPage(view.current - 1)}>Previous</Button>
                      <span className="text-sm tabular-nums">Page {view.current} of {view.pages}</span>
                      <Button variant="outline" className="h-11 sm:h-9" disabled={view.current >= view.pages} onClick={() => setPage(view.current + 1)}>Next</Button>
                    </div>
                  )}
                </nav>
                <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
                  {view.items.map((card) => (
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
              </>
            )}

            {words.length > 0 && (
              <section aria-labelledby="preview-page-results" className="space-y-2">
                <h3 id="preview-page-results" className="text-sm font-medium text-muted-foreground" role="status">
                  {pageMatches.length} {pageMatches.length === 1 ? "page matches" : "pages match"} &ldquo;{query.trim()}&rdquo;
                </h3>
                <ul className="space-y-2">
                  {pageMatches.map((entry) => {
                    const on = keys.includes(entry.key);
                    return (
                      <li key={entry.key} className="flex items-center gap-3 rounded-xl border border-border bg-card p-3">
                        <entry.icon className="size-5 shrink-0 text-muted-foreground" aria-hidden="true" />
                        <div className="min-w-0 flex-1">
                          <Link href={entry.href} onClick={(event) => openApp(event, entry.href)} className="block truncate font-medium outline-none hover:text-primary hover:underline focus-visible:ring-2 focus-visible:ring-ring">{entry.title}</Link>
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
              </section>
            )}

            {missing.length > 0 && (
              <p className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
                {missing.length} saved {missing.length === 1 ? "item is" : "items are"} no longer available.
                <Button variant="outline" className="h-11 sm:h-9" disabled={pending} onClick={() => missing.forEach((key) => toggle(key, false))}>Remove</Button>
              </p>
            )}
            {agents === null && <p role="alert" className="text-sm text-destructive">Your agents could not be loaded. They are still saved. Reload to try again.</p>}
          </div>
        </section>

        {/* Side panel: the coach, the work boxes and the counts. */}
        <aside className="order-5 min-w-0 space-y-4 lg:order-none lg:col-start-3 lg:row-start-3" aria-label="Skill side panel">
          <section aria-labelledby="preview-coach" className="space-y-2 rounded-2xl border border-border bg-card p-4">
            <h2 id="preview-coach" className="text-sm font-semibold">Coach</h2>
            {coach.on ? (
              <>
                <p className="truncate font-medium">{coach.name}</p>
                <p className="line-clamp-2 text-sm text-muted-foreground">{coach.focus ? `Focus: ${coach.focus}` : "Remembers you and asks before changing anything."}</p>
                <div className="flex flex-wrap gap-2">
                  <Button asChild className="h-11 sm:h-9">
                    <Link href={`/chat/agents?agent=${coachId(active.id)}`}>Chat</Link>
                  </Button>
                  <Button variant="ghost" className="h-11 sm:h-9" aria-expanded={coachMore} onClick={() => setCoachMore((open) => !open)}>
                    More <ChevronDown className="size-4" aria-hidden="true" />
                  </Button>
                </div>
                {coachMore && (
                  <div className="flex flex-col gap-1 border-t border-border pt-2 text-sm">
                    <Button variant="ghost" className="h-11 justify-start sm:h-9" onClick={() => setEditingCoach(true)}>Edit coach</Button>
                    <Button asChild variant="ghost" className="h-11 justify-start sm:h-9">
                      <Link href={`/agent-builder/memory?agent=${coachId(active.id)}`}>Memory</Link>
                    </Button>
                    <Button asChild variant="ghost" className="h-11 justify-start sm:h-9">
                      <Link href="/agent-builder/dashboard">Noticeboard</Link>
                    </Button>
                    <Button variant="ghost" className="h-11 justify-start text-muted-foreground sm:h-9" disabled={pending} onClick={() => setCoach(false)}>Remove coach</Button>
                  </div>
                )}
                {coach.topics.length > 0 && (
                  <ul aria-label={`Pinned by ${coach.name}`} className="space-y-1 border-t border-border pt-2 text-sm">
                    {coach.topics.map((topic, index) => (
                      <li key={`${index}-${topic}`} className="wrap-anywhere">{topic}</li>
                    ))}
                  </ul>
                )}
                <CoachDialog subjectId={active.id} open={editingCoach} onOpenChange={setEditingCoach} />
              </>
            ) : (
              <>
                <p className="text-sm text-muted-foreground">An AI coach for this skill. It uses your own AI model.</p>
                <Button className="h-11 sm:h-9" onClick={() => setEditingCoach(true)}><Plus className="size-4" aria-hidden="true" /> Add coach</Button>
                <CoachDialog subjectId={active.id} open={editingCoach} onOpenChange={setEditingCoach} />
              </>
            )}
          </section>

          {!hidden.includes("tasks") && (
            <section aria-labelledby="preview-tasks" className="relative space-y-2 rounded-2xl border border-border bg-card p-4">
              <h2 id="preview-tasks" className="pr-10 text-sm font-semibold">
                Tasks <span className="font-normal text-muted-foreground tabular-nums">{store.loaded ? `· ${openTasks} open` : ""}</span>
              </h2>
              <TasksBox store={store} subjectId={active.id} skillName={active.name} />
              <Button variant="ghost" size="icon" className="absolute right-1.5 top-1.5 size-11 text-muted-foreground" aria-label={`Remove the Tasks box from ${active.name}`} disabled={pending} onClick={() => removeBox("tasks")}>
                <X className="size-4" aria-hidden="true" />
              </Button>
            </section>
          )}

          {!hidden.includes("notes") && (
            <section aria-labelledby="preview-notes" className="relative space-y-2 rounded-2xl border border-border bg-card p-4">
              <h2 id="preview-notes" className="pr-10 text-sm font-semibold">
                Notes <span className="font-normal text-muted-foreground tabular-nums">{notes === null ? "" : `· ${notes.length}`}</span>
              </h2>
              <NotesBox subjectId={active.id} skillName={active.name} notes={notes} />
              <Button variant="ghost" size="icon" className="absolute right-1.5 top-1.5 size-11 text-muted-foreground" aria-label={`Remove the Notes box from ${active.name}`} disabled={pending} onClick={() => removeBox("notes")}>
                <X className="size-4" aria-hidden="true" />
              </Button>
            </section>
          )}

          {hidden.length > 0 && (
            <p className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
              Removed:
              {hidden.map((box) => (
                <Button key={box} variant="ghost" className="h-11 sm:h-9" disabled={pending} onClick={() => showBox(box, true)}>
                  <Plus className="size-4" aria-hidden="true" /> {BOX_TITLES[box]}
                </Button>
              ))}
            </p>
          )}
        </aside>
      </div>

      <AddItemsDialog tab={picker} onTabChange={setPicker} skillName={active.name} apps={apps} agents={agentEntries} agentsFailed={agents === null} added={keys} onToggle={toggle} onAddAll={addAll} onRemoveAll={removeAll} />
      <AppManagerDialog open={managing} onOpenChange={setManaging} subjectId={active.id} skillName={active.name} byKey={byKey}
        onBoard={[...BOXES.filter((box) => !hidden.includes(box)).map((box) => BOX_TITLES[box]), ...cards.map((card) => card.title)]}
        added={keys}
        onToggle={toggle}
      />
      <Dialog open={packs} onOpenChange={setPacks}>
        <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>Starter packs for {active.name}</DialogTitle>
            <DialogDescription>Adds to your board. Nothing you have is removed.</DialogDescription>
          </DialogHeader>
          <StarterPacks skill={active} coach={{ id: coachId(active.id), name: coach.name, description: `Your personal coach for ${active.name}.` }} agents={starterAgents} byKey={byKey} added={keys} pending={pending} onApply={applyPack} />
        </DialogContent>
      </Dialog>
      <MasterSubjectFormDialog open={creating} onOpenChange={setCreating} onSaved={(subject) => { notifyMasterSubjectChanged(); choose(subject.id); }} />
    </section>
  );
}
