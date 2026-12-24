// src/features/learning/projects/components/SavedProjectsBrowser.tsx
/**
 * Saved projects with two views, a search box, sorting, and undo for deletes.
 * - Card (default): one project at a time, with previous and next buttons, a
 *   "go to" box, and arrow keys.
 * - List: names and status only, paged. Opening a name shows its details in a
 *   sheet: the latest comment at the top, then the full card.
 * Search matches title, description, key concepts, prerequisites, deliverables,
 * and comments, and applies to both views.
 */
"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type KeyboardEvent,
} from "react";
import Link from "next/link";
import {
  ChevronLeft,
  ChevronRight,
  Hammer,
  LayoutGrid,
  List as ListIcon,
  Search,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { EmptyResult } from "@/features/learning/explainer/components/EmptyResult";
import { cn } from "@/lib/utils";
import { ErrorNote } from "./ErrorNote";
import { SavedProjectCard, type Run } from "./SavedProjectCard";
import { restoreSavedProjectAction } from "../actions/saved";
import { PROJECT_STATUSES, PROJECT_STATUS_LABELS, type ProjectStatus, type SavedProject } from "../types";

type View = "card" | "list";
type SortKey = "newest" | "oldest" | "title" | "hours";
type StatusFilter = ProjectStatus | "all";

/** Each undo notice lasts this long, then goes away on its own. */
const UNDO_WINDOW_MS = 8000;
/** The last few deletes can be undone. An older delete drops off when a new one is added. */
const UNDO_LIMIT = 5;
export const LIST_PAGE_SIZE = 10;

const PHONE_QUERY = "(max-width: 767px)";
function subscribePhone(onChange: () => void) {
  const query = window.matchMedia(PHONE_QUERY);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}
const readPhone = () => window.matchMedia(PHONE_QUERY).matches;
const noSubscribe = () => () => {};

interface UndoEntry {
  id: number;
  project: SavedProject;
}

/** One "Deleted X. Undo" notice. It owns its own timer, so each delete expires separately. */
function UndoNotice({
  entry,
  busy,
  run,
  onDone,
  onExpire,
}: {
  entry: UndoEntry;
  busy: boolean;
  run: Run;
  onDone: (id: number) => void;
  onExpire: (id: number) => void;
}) {
  useEffect(() => {
    const timer = setTimeout(() => onExpire(entry.id), UNDO_WINDOW_MS);
    return () => clearTimeout(timer);
  }, [entry.id, onExpire]);

  return (
    <div role="status" className="flex flex-wrap items-center justify-between gap-2 rounded-lg border bg-muted/40 p-3 text-sm">
      <span className="min-w-0 break-words">Deleted &quot;{entry.project.title}&quot;.</span>
      <Button
        type="button"
        variant="outline"
        className="h-11 sm:h-11 md:h-8"
        disabled={busy}
        onClick={() => run(() => restoreSavedProjectAction(entry.project), () => onDone(entry.id))}
      >
        Undo
      </Button>
    </div>
  );
}

const SORT_OPTIONS: { value: SortKey; label: string }[] = [
  { value: "newest", label: "Newest first" },
  { value: "oldest", label: "Oldest first" },
  { value: "title", label: "Title A to Z" },
  { value: "hours", label: "Shortest first" },
];

/** Projects whose searchable text contains every word of the query. */
export function matchesQuery(project: SavedProject, query: string): boolean {
  const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  if (words.length === 0) return true;
  const haystack = [
    project.title,
    project.description,
    ...project.key_concepts,
    ...project.prerequisites,
    ...project.deliverables,
    ...project.comments.map((comment) => comment.text),
  ]
    .join(" ")
    .toLowerCase();
  return words.every((word) => haystack.includes(word));
}

export function sortProjects(list: SavedProject[], key: SortKey): SavedProject[] {
  const copy = [...list];
  switch (key) {
    case "oldest":
      return copy.sort((a, b) => a.createdAt.localeCompare(b.createdAt));
    case "title":
      return copy.sort((a, b) => a.title.localeCompare(b.title));
    case "hours":
      return copy.sort((a, b) => (a.estimated_hours ?? Infinity) - (b.estimated_hours ?? Infinity));
    default:
      return copy.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }
}

function formatWhen(iso: string): string {
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? "" : date.toLocaleString();
}

function ignoreArrowKeys(target: EventTarget): boolean {
  const tag = (target as HTMLElement).tagName;
  return tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT";
}

export function SavedProjectsBrowser({
  projects,
  run,
  busy,
  error,
}: {
  projects: SavedProject[];
  run: Run;
  busy: boolean;
  /** Shown inside the detail sheet, which covers the page's own error line. */
  error?: string | null;
}) {
  // Until the reader picks a view, phones get the scannable list and wider screens one card at a time.
  const [pickedView, setView] = useState<View | null>(null);
  const isPhone = useSyncExternalStore(subscribePhone, readPhone, () => false);
  const view: View = pickedView ?? (isPhone ? "list" : "card");
  // The server cannot know the width, so phones hide the default card view until it is replaced by the list.
  const hydrated = useSyncExternalStore(noSubscribe, () => true, () => false);
  const [query, setQuery] = useState("");
  const [sortKey, setSortKey] = useState<SortKey>("newest");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [cardIndex, setCardIndex] = useState(0);
  const [listPage, setListPage] = useState(1);
  const [openId, setOpenId] = useState<string | null>(null);
  // Newest first. Each delete keeps its own undo, so undoing one never picks the wrong project.
  const [undos, setUndos] = useState<UndoEntry[]>([]);
  const undoSeq = useRef(0);

  const pushUndo = useCallback((project: SavedProject) => {
    undoSeq.current += 1;
    const entry: UndoEntry = { id: undoSeq.current, project };
    setUndos((prev) => [entry, ...prev].slice(0, UNDO_LIMIT));
  }, []);

  const dropUndo = useCallback((id: number) => {
    setUndos((prev) => prev.filter((entry) => entry.id !== id));
  }, []);

  const visible = useMemo(
    () =>
      sortProjects(
        projects.filter(
          (project) =>
            (statusFilter === "all" || project.status === statusFilter) && matchesQuery(project, query),
        ),
        sortKey,
      ),
    [projects, query, sortKey, statusFilter],
  );

  const undoBar = undos.length > 0 && (
    <div className="space-y-2">
      {undos.map((entry) => (
        <UndoNotice
          key={entry.id}
          entry={entry}
          busy={busy}
          run={run}
          onDone={dropUndo}
          onExpire={dropUndo}
        />
      ))}
    </div>
  );

  if (projects.length === 0) {
    return (
      <div className="space-y-4">
        {undoBar}
        <EmptyResult
          icon={Hammer}
          title="No saved projects yet"
          description='Generate a project and press "Save project". For example, "Build a CLI expense tracker in Python" will appear here, where you can edit it and add notes.'
        />
        <div className="flex justify-center">
          <Button asChild className="h-11 sm:h-11 md:h-9">
            <Link href="/learning/projects?tool=generate">Generate a project</Link>
          </Button>
        </div>
      </div>
    );
  }

  // Search and sort narrow both views. Typing resets the paging to the first page.
  const searching = query.trim().length > 0;
  const pageCount = Math.max(1, Math.ceil(visible.length / LIST_PAGE_SIZE));
  const page = Math.min(listPage, pageCount);
  const pageStart = (page - 1) * LIST_PAGE_SIZE;
  const pageItems = visible.slice(pageStart, pageStart + LIST_PAGE_SIZE);

  // Clamp so a delete or a narrower search never points past the end.
  const current = Math.min(cardIndex, Math.max(visible.length - 1, 0));
  const cardProject = visible[current];

  const opened = projects.find((project) => project.id === openId) ?? null;
  const latestComment = opened?.comments[opened.comments.length - 1] ?? null;

  function resetPaging() {
    setListPage(1);
    setCardIndex(0);
  }

  function onCardKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (ignoreArrowKeys(event.target)) return;
    if (event.key === "ArrowLeft" && current > 0) {
      event.preventDefault();
      setCardIndex(current - 1);
    } else if (event.key === "ArrowRight" && current < visible.length - 1) {
      event.preventDefault();
      setCardIndex(current + 1);
    }
  }

  return (
    <div className="space-y-4">
      {undoBar}

      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div role="group" aria-label="View" className="inline-flex self-start rounded-lg border p-1 max-md:self-stretch max-md:*:flex-1 max-md:*:justify-center">
          {(
            [
              ["card", "One at a time", LayoutGrid],
              ["list", "List", ListIcon],
            ] as const
          ).map(([value, label, Icon]) => (
            <button
              key={value}
              type="button"
              aria-pressed={view === value}
              onClick={() => setView(value)}
              className={cn(
                "inline-flex min-h-11 items-center gap-2 rounded-md px-3 text-sm font-medium outline-none focus-visible:ring-2 focus-visible:ring-ring md:min-h-8",
                view === value ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-muted",
              )}
            >
              <Icon className="h-4 w-4" aria-hidden />
              {label}
            </button>
          ))}
        </div>
        <div className="flex flex-col gap-2 max-md:grid max-md:grid-cols-2 sm:flex-row sm:items-center">
          <div className="relative w-full max-md:col-span-2 max-md:w-full sm:w-64">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
            <Input
              type="search"
              aria-label="Search saved projects"
              placeholder="Search projects, notes, concepts"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                resetPaging();
              }}
              className="h-11 sm:h-11 pl-9 md:h-8"
            />
          </div>
          <label className="flex items-center gap-2 text-sm text-muted-foreground max-md:min-w-0 max-md:flex-col max-md:items-stretch max-md:gap-1">
            Status
            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value as StatusFilter);
                resetPaging();
              }}
              className="h-11 sm:h-11 w-full min-w-0 rounded-md border bg-background px-2 text-base text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring md:h-9 md:w-auto md:text-sm"
            >
              <option value="all">All</option>
              {PROJECT_STATUSES.map((status) => (
                <option key={status} value={status}>
                  {PROJECT_STATUS_LABELS[status]}
                </option>
              ))}
            </select>
          </label>
          <label className="flex items-center gap-2 text-sm text-muted-foreground max-md:min-w-0 max-md:flex-col max-md:items-stretch max-md:gap-1">
            Sort by
            <select
              value={sortKey}
              onChange={(e) => {
                setSortKey(e.target.value as SortKey);
                resetPaging();
              }}
              className="h-11 sm:h-11 w-full min-w-0 rounded-md border bg-background px-2 text-base text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring md:h-9 md:w-auto md:text-sm"
            >
              {SORT_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </label>
        </div>
      </div>

      {visible.length === 0 ? (
        <p role="status" className="rounded-lg border border-dashed p-6 text-center text-sm text-muted-foreground">
          {searching
            ? `No projects match "${query.trim()}"${statusFilter === "all" ? "" : " with this status"}. Try another word.`
            : "No projects have this status. Choose All to see every project."}
        </p>
      ) : view === "card" ? (
        <div
          className={cn(
            "space-y-3 max-md:flex max-md:flex-col max-md:gap-3 max-md:space-y-0",
            !hydrated && pickedView === null && "max-md:invisible",
          )}
        >
          <nav
            aria-label="Project navigation"
            className="flex flex-wrap items-center justify-between gap-2 max-md:sticky max-md:bottom-0 max-md:z-10 max-md:order-last max-md:flex-nowrap max-md:border-t max-md:border-border max-md:bg-background/95 max-md:pt-2 max-md:pb-[max(0.5rem,env(safe-area-inset-bottom))] max-md:backdrop-blur"
          >
            <Button
              type="button"
              variant="outline"
              className="h-11 sm:h-11 gap-1 max-md:min-w-11 md:h-8"
              disabled={current === 0}
              onClick={() => setCardIndex(current - 1)}
            >
              <ChevronLeft className="h-4 w-4" aria-hidden />
              <span className="max-md:sr-only">Previous</span>
            </Button>
            <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground max-md:min-w-0 max-md:justify-center">
              <p aria-live="polite">
                Project {current + 1} of {visible.length}
                {searching ? " (matching)" : ""}
              </p>
              {visible.length > 1 && (
                <label className="flex items-center gap-1">
                  Go to
                  <Input
                    type="number"
                    inputMode="numeric"
                    min={1}
                    max={visible.length}
                    aria-label="Go to project number"
                    value={current + 1}
                    onChange={(e) => {
                      const next = Number(e.target.value);
                      if (Number.isInteger(next) && next >= 1 && next <= visible.length) setCardIndex(next - 1);
                    }}
                    className="h-11 sm:h-11 w-20 max-md:w-16 md:h-8"
                  />
                </label>
              )}
            </div>
            <Button
              type="button"
              variant="outline"
              className="h-11 sm:h-11 gap-1 max-md:min-w-11 md:h-8"
              disabled={current >= visible.length - 1}
              onClick={() => setCardIndex(current + 1)}
            >
              <span className="max-md:sr-only">Next</span>
              <ChevronRight className="h-4 w-4" aria-hidden />
            </Button>
          </nav>
          <div role="group" aria-label="Project card. Use the left and right arrow keys to move." onKeyDown={onCardKeyDown}>
            <SavedProjectCard
              key={cardProject.id}
              project={cardProject}
              index={current}
              run={run}
              busy={busy}
              onDeleted={pushUndo}
            />
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          <ul aria-label="Saved projects" className="divide-y overflow-hidden rounded-lg border">
            {pageItems.map((project) => (
              <li key={project.id}>
                <button
                  type="button"
                  onClick={() => setOpenId(project.id)}
                  className="flex min-h-11 w-full items-center justify-between gap-3 px-4 py-3 text-left text-sm font-medium outline-none hover:bg-muted/50 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
                  aria-haspopup="dialog"
                >
                  <span className="min-w-0 break-words">{project.title}</span>
                  <span className="shrink-0 text-xs font-normal text-muted-foreground">
                    {PROJECT_STATUS_LABELS[project.status]}
                  </span>
                </button>
              </li>
            ))}
          </ul>
          <nav aria-label="Project pages" className="flex items-center justify-between gap-2">
            <Button
              type="button"
              variant="outline"
              className="h-11 sm:h-11 gap-1 max-md:min-w-11 md:h-8"
              disabled={page <= 1}
              onClick={() => setListPage(page - 1)}
            >
              <ChevronLeft className="h-4 w-4" aria-hidden />
              Previous
            </Button>
            <p className="text-sm text-muted-foreground" aria-live="polite">
              Page {page} of {pageCount} · {visible.length} project{visible.length === 1 ? "" : "s"}
            </p>
            <Button
              type="button"
              variant="outline"
              className="h-11 sm:h-11 gap-1 max-md:min-w-11 md:h-8"
              disabled={page >= pageCount}
              onClick={() => setListPage(page + 1)}
            >
              Next
              <ChevronRight className="h-4 w-4" aria-hidden />
            </Button>
          </nav>
        </div>
      )}

      <Sheet open={opened !== null} onOpenChange={(next) => !next && setOpenId(null)}>
        <SheetContent
          side="right"
          className="w-full overflow-y-auto max-md:data-[side=right]:w-full max-md:data-[side=right]:max-w-none max-md:[&>[data-slot=sheet-close]]:size-11 sm:max-w-xl"
        >
          {opened && (
            <>
              <SheetHeader className="max-md:pr-14">
                <SheetTitle className="break-words pr-8">{opened.title}</SheetTitle>
                <SheetDescription>
                  {opened.comments.length === 0
                    ? "No comments yet"
                    : `${opened.comments.length} comment${opened.comments.length === 1 ? "" : "s"}`}
                </SheetDescription>
              </SheetHeader>
              <div className="space-y-4 px-4 pb-6 max-md:pb-[max(1.5rem,env(safe-area-inset-bottom))]">
                <ErrorNote error={error ?? null} />
                <section aria-label="Latest comment" className="rounded-lg border bg-muted/40 p-3">
                  <h3 className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Last comment</h3>
                  {latestComment ? (
                    <>
                      <p className="mt-1 whitespace-pre-wrap break-words text-sm">{latestComment.text}</p>
                      <p className="mt-1 text-xs text-muted-foreground">{formatWhen(latestComment.createdAt)}</p>
                    </>
                  ) : (
                    <p className="mt-1 text-sm text-muted-foreground">No comments yet. Add one below.</p>
                  )}
                </section>
                <SavedProjectCard
                  key={opened.id}
                  project={opened}
                  index={visible.indexOf(opened)}
                  run={run}
                  busy={busy}
                  onDeleted={pushUndo}
                />
              </div>
            </>
          )}
        </SheetContent>
      </Sheet>
    </div>
  );
}
