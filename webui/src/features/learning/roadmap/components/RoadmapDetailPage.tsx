// src/features/learning/roadmap/components/RoadmapDetailPage.tsx
/**
 * Roadmap detail view. Holds the roadmap in local state and applies each edit at once. Add, toggle,
 * rename and delete each change only the node they name on the server (see actions/node-ops.ts),
 * and the server's returned roadmap replaces the shown one. Two views share that state: the list
 * (default) and the mind map. Both use the same node operations (see lib/tree.ts).
 */
"use client";

import { useEffect, useMemo, useRef, useState, useSyncExternalStore, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { EmptyState } from "@/features/common/components/states";
import Link from "next/link";
import { toast } from "sonner";
import { MarkdownContent } from "@/components/ui/markdown-content";
import { roadmapAsMarkdown } from "../lib/export";
import { ArrowLeft, Copy, List, MapPinned, MoreHorizontal, Network, ScrollText, Trash2 } from "lucide-react";
import type { Roadmap, RoadmapMainPoint, RoadmapSubtopic } from "../types";
import { deleteRoadmapAction, saveRoadmapAction } from "../actions/crud";
import { expandTopicAction } from "../actions/expand";
import { expandNodeAction } from "../actions/expand-node";
import {
  addNodeAction,
  removeNodeAction,
  renameNodeAction,
  toggleNodeAction,
} from "../actions/node-ops";
import { computeProgress, nextOpenNode, nextOpenPath } from "../lib/progress";
import { NextUpCard } from "./NextUpCard";
import {
  detachAtPath,
  insertAtPath,
  mapAtPath,
  markBranchDone,
  newSubtopic,
  nodeDomId,
  removeAtPath,
  type DetachedNode,
  type NodeOps,
} from "../lib/tree";
import { ProgressBar } from "./ProgressBar";
import { AddPointForm } from "./AddPointForm";
import { MainPointItem } from "./MainPointItem";
import { RoadmapMindMap } from "./mindmap/RoadmapMindMap";
import { useMasterSubjects } from "@/features/master-subject/hooks/use-master-subjects";

interface RoadmapDetailPageProps {
  initialRoadmap: Roadmap;
}

type ViewMode = "list" | "map";
/**
 * "op" is one node change. "save" is a whole-roadmap save (retry only). "gen" is an AI generation,
 * which the server writes itself and which the client merges into the shown roadmap.
 */
type WriteKind = "op" | "save" | "gen";
const VIEW_STORAGE_KEY = "roadmap-view";
const VIEW_EVENT = "roadmap-view-change";
/** How long a deleted point can be undone before the delete is saved. */
const UNDO_WINDOW_MS = 8000;
/** How long the Continue target stays highlighted. */
const FOCUS_HIGHLIGHT_MS = 2500;
const MISSING_NODE = "That point no longer exists. Refresh the page and try again.";

interface PendingRemoval {
  timer: ReturnType<typeof setTimeout>;
  detached: DetachedNode<RoadmapSubtopic | RoadmapMainPoint>;
  /** Path of the removed point. Used to send the removal, and to take it out again when a server copy comes back. */
  path: string[];
}

/** The view choice is per browser. Reads go through localStorage, so the server render uses the list. */
function readView(): ViewMode {
  return window.localStorage.getItem(VIEW_STORAGE_KEY) === "map" ? "map" : "list";
}

function subscribeView(onChange: () => void): () => void {
  window.addEventListener("storage", onChange);
  window.addEventListener(VIEW_EVENT, onChange);
  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener(VIEW_EVENT, onChange);
  };
}

// Adopted design (design-lab, 2026-12-30). Differs on purpose: an "Up next" card with the milestone and a Mark done button sits above the list, so the next step is one tap away; the sticky bar shows only the subject and progress.
export function RoadmapDetailPage({ initialRoadmap }: RoadmapDetailPageProps) {
  const router = useRouter();
  const roadmapId = initialRoadmap.id;
  const [roadmap, setRoadmap] = useState<Roadmap>(initialRoadmap);
  // The newest roadmap as shown. Read by handlers right after an edit, before React re-renders.
  const displayRef = useRef<Roadmap>(initialRoadmap);
  const [expandedIds, setExpandedIds] = useState<Set<string>>(new Set());
  const [generatingId, setGeneratingId] = useState<string | null>(null);
  const [generatingKey, setGeneratingKey] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saveFailed, setSaveFailed] = useState(false);
  // Every server write waits in one queue, so the writes run in the order the user made them.
  const chainRef = useRef<Promise<void>>(Promise.resolve());
  /** Jobs in the queue, generations included. Zero means nothing is waiting, so the server copy can be shown. */
  const queuedRef = useRef(0);
  /** Queued saves and changes only. Drives the "Saving…" state and disables the controls. */
  const writesRef = useRef(0);
  const [writes, setWrites] = useState(0);
  const isSaving = writes > 0;
  /** Set while a change is shown but not saved. The server copy is ignored until a retry saves it. */
  const saveFailedRef = useRef(false);
  const [isDeleting, startDelete] = useTransition();
  const [confirmDelete, setConfirmDelete] = useState(false);
  const { state: subjectState, activeId, loaded } = useMasterSubjects();
  const seenSubjectRef = useRef<string | null | undefined>(undefined);
  // A removal shown on screen but not yet saved. It is sent when the undo window ends, or sooner
  // if the user makes another edit or starts generating. Undo puts the point back and never sends it.
  const pendingRef = useRef<PendingRemoval | null>(null);
  const [undoNotice, setUndoNotice] = useState<{ label: string } | null>(null);
  const [focus, setFocus] = useState<{ id: string } | null>(null);

  const view = useSyncExternalStore(subscribeView, readView, () => "list" as ViewMode);

  const chooseView = (next: ViewMode) => {
    window.localStorage.setItem(VIEW_STORAGE_KEY, next);
    window.dispatchEvent(new Event(VIEW_EVENT));
  };

  // A roadmap from another master subject is out of scope after a switch, so go back to the list.
  useEffect(() => {
    if (!loaded) return;
    if (seenSubjectRef.current === undefined) {
      seenSubjectRef.current = activeId;
      return;
    }
    if (seenSubjectRef.current !== activeId) {
      seenSubjectRef.current = activeId;
      router.replace("/learn/roadmap");
    }
  }, [loaded, activeId, router]);

  // Leaving the page before the undo window ends still sends the removal.
  useEffect(() => {
    const pending = pendingRef;
    return () => {
      const current = pending.current;
      if (!current) return;
      clearTimeout(current.timer);
      pending.current = null;
      void removeNodeAction(roadmapId, current.path).catch(() => undefined);
    };
  }, [roadmapId]);

  // After "Continue": bring the target into view, move keyboard focus to its checkbox, and fade the highlight.
  useEffect(() => {
    if (!focus) return;
    const target = document.getElementById(nodeDomId(focus.id));
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    target?.scrollIntoView({ block: "center", behavior: reduceMotion ? "auto" : "smooth" });
    target?.querySelector<HTMLElement>('[role="checkbox"]')?.focus({ preventScroll: true });
    const timer = setTimeout(() => setFocus(null), FOCUS_HIGHLIGHT_MS);
    return () => clearTimeout(timer);
  }, [focus]);

  const progress = useMemo(() => computeProgress(roadmap), [roadmap]);
  const next = useMemo(() => nextOpenNode(roadmap), [roadmap]);
  // The master subject the roadmap was made under (or the active one, for older roadmaps).
  const masterSubjectName = useMemo(() => {
    const id = roadmap.masterSubjectId ?? activeId;
    return subjectState?.subjects.find((subject) => subject.id === id)?.name ?? null;
  }, [roadmap.masterSubjectId, activeId, subjectState]);

  /** Shows a roadmap and keeps the ref in step, so the next handler sees it at once. */
  const setDisplay = (next: Roadmap) => {
    displayRef.current = next;
    setRoadmap(next);
  };

  /**
   * Shows the server's copy. A removal still waiting for its undo window is taken out again, because
   * the server has not removed that point yet.
   */
  const applyServer = (server: Roadmap) => {
    const pending = pendingRef.current;
    setDisplay(
      pending ? { ...server, main_topics: removeAtPath(server.main_topics, pending.path) } : server,
    );
  };

  /**
   * Adds one job to the queue. A job's server copy replaces the shown roadmap only when it is the last
   * job and no change is unsaved. Otherwise the shown roadmap keeps the newer local changes until
   * the queue drains.
   */
  const enqueue = (kind: WriteKind, run: () => Promise<Roadmap | null>) => {
    queuedRef.current += 1;
    if (kind !== "gen") {
      writesRef.current += 1;
      setWrites(writesRef.current);
    }
    chainRef.current = chainRef.current.then(async () => {
      let saved: Roadmap | null = null;
      let failed = false;
      try {
        saved = await run();
      } catch {
        failed = true;
      }
      if (failed) {
        saveFailedRef.current = true;
        setSaveFailed(true);
      } else if (kind === "save") {
        saveFailedRef.current = false;
        setSaveFailed(false);
      }
      if (saved && queuedRef.current === 1 && !saveFailedRef.current) applyServer(saved);
      queuedRef.current -= 1;
      if (kind !== "gen") {
        writesRef.current -= 1;
        setWrites(writesRef.current);
      }
    });
  };

  /** Sends a removal that is still waiting for its undo window. The point is already off screen. */
  const commitPendingRemoval = () => {
    const pending = pendingRef.current;
    if (!pending) return;
    clearTimeout(pending.timer);
    pendingRef.current = null;
    setUndoNotice(null);
    enqueue("op", () => removeNodeAction(roadmapId, pending.path));
  };

  /** Forgets a waiting removal without sending it. Used when the point is restored or the roadmap is deleted. */
  const dropPendingRemoval = () => {
    const pending = pendingRef.current;
    if (!pending) return;
    clearTimeout(pending.timer);
    pendingRef.current = null;
    setUndoNotice(null);
  };

  /**
   * Shows one change at once, then sends its node action. Any removal still waiting is sent first,
   * so the server sees removals in the order they were made.
   */
  const commitOp = (change: (current: Roadmap) => Roadmap, send: () => Promise<Roadmap>) => {
    commitPendingRemoval();
    setDisplay({ ...change(displayRef.current), updatedAt: new Date().toISOString() });
    enqueue("op", send);
  };

  /** Retries the failed changes by saving the whole shown roadmap. Safe here: the button is off while saving. */
  const retrySave = () => {
    commitPendingRemoval();
    const snapshot = displayRef.current;
    enqueue("save", () => saveRoadmapAction(snapshot));
  };

  /**
   * Removes the point on screen now, and sends the removal after UNDO_WINDOW_MS unless it is undone
   * first. Confirm dialogs still come before this (see MainPointItem and SubtopicItem).
   */
  const scheduleRemoval = (path: string[]) => {
    commitPendingRemoval();
    const current = displayRef.current;
    const found = detachAtPath(current.main_topics, path);
    if (!found) {
      setError(MISSING_NODE);
      return;
    }
    setDisplay({ ...current, main_topics: found.nodes, updatedAt: new Date().toISOString() });
    const timer = setTimeout(() => {
      pendingRef.current = null;
      setUndoNotice(null);
      enqueue("op", () => removeNodeAction(roadmapId, path));
    }, UNDO_WINDOW_MS);
    pendingRef.current = { timer, detached: found.detached, path };
    setUndoNotice({ label: found.detached.node.title });
  };

  /** Puts the removed point back where it was. Nothing is sent, because the server copy never lost it. */
  const undoRemoval = () => {
    const pending = pendingRef.current;
    if (!pending) return;
    const current = displayRef.current;
    const topics = insertAtPath(current.main_topics, pending.detached);
    if (!topics) {
      // Its parent is gone, so it cannot go back. Keep the removal and send it.
      setError("That point could not be restored, so the removal was kept.");
      commitPendingRemoval();
      return;
    }
    dropPendingRemoval();
    setDisplay({ ...current, main_topics: topics });
  };

  /** Adds a point under parentPath, or a main point when parentPath is empty. */
  const addNode = (parentPath: string[], title: string) => {
    const node = newSubtopic(title);
    commitOp(
      (current) => ({
        ...current,
        main_topics:
          parentPath.length === 0
            ? [...current.main_topics, node]
            : mapAtPath(current.main_topics, parentPath, (parent) => ({
                ...parent,
                subtopics: [...parent.subtopics, node],
              })),
      }),
      () => addNodeAction(roadmapId, parentPath, { id: node.id, title: node.title }),
    );
  };

  // One set of operations for every depth. The list view and the mind map both use these.
  const ops: NodeOps = {
    toggle: (path) =>
      commitOp(
        (current) => ({
          ...current,
          main_topics: mapAtPath(current.main_topics, path, (node) => markBranchDone(node, !node.done)),
        }),
        () => toggleNodeAction(roadmapId, path),
      ),
    rename: (path, title) =>
      commitOp(
        (current) => ({
          ...current,
          main_topics: mapAtPath(current.main_topics, path, (node) => ({ ...node, title })),
        }),
        () => renameNodeAction(roadmapId, path, title),
      ),
    remove: (path) => scheduleRemoval(path),
    add: (parentPath, title) => addNode(parentPath, title),
  };

  const toggleExpand = (id: string) => {
    setExpandedIds((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  /** List view: the main point's existing "Generate subpoints" (replaces its children). */
  const generateSubtopics = (pointId: string) => {
    setError(null);
    commitPendingRemoval();
    setGeneratingId(pointId);
    enqueue("gen", async () => {
      try {
        const response = await expandTopicAction(roadmapId, pointId);
        if (!response.ok) {
          setError(response.error);
          return null;
        }
        const updatedPoint = response.data;
        // Take only the generated parts. The point's title and done state stay as the user has them now.
        const current = displayRef.current;
        setDisplay({
          ...current,
          main_topics: current.main_topics.map((point) =>
            point.id === pointId
              ? { ...point, milestone: updatedPoint.milestone, subtopics: updatedPoint.subtopics }
              : point,
          ),
        });
        setExpandedIds((expanded) => new Set(expanded).add(pointId));
      } catch {
        setError("Could not reach the server to generate subpoints. Try again.");
      } finally {
        setGeneratingId(null);
      }
      return null;
    });
  };

  /** Mind map: adds one level under the node at path, without touching anything else. `count` null = best fit. */
  const expandNode = (path: string[], count: number | null, focusText: string) => {
    setError(null);
    commitPendingRemoval();
    const key = path.join("/");
    setGeneratingKey(key);
    enqueue("gen", async () => {
      try {
        const response = await expandNodeAction(roadmapId, path, count, focusText);
        if (!response.ok) {
          setError(response.error);
          return null;
        }
        const subtopics = response.data;
        const current = displayRef.current;
        setDisplay({
          ...current,
          main_topics: mapAtPath(current.main_topics, path, (node) => ({ ...node, subtopics })),
        });
      } catch {
        setError("Could not reach the server to generate subpoints. Try again.");
      } finally {
        setGeneratingKey(null);
      }
      return null;
    });
  };

  const addMainPoint = (title: string) => addNode([], title);

  /** Jumps to the first point not yet done. In the mind map view, switches to the list first. */
  const continueNext = () => {
    const path = nextOpenPath(roadmap);
    if (!path) return;
    if (view === "map") chooseView("list");
    setExpandedIds((current) => new Set(current).add(path[0]));
    setFocus({ id: path[path.length - 1] });
  };

  const copyMarkdown = () => {
    navigator.clipboard
      .writeText(roadmapAsMarkdown(displayRef.current))
      .then(() => toast.success("Copied the roadmap"))
      .catch(() => toast.error("Could not copy. Check the browser's clipboard permission."));
  };

  const handleDeleteRoadmap = () => {
    dropPendingRemoval();
    startDelete(async () => {
      try {
        const response = await deleteRoadmapAction(roadmapId);
        if (!response.ok) {
          setError(response.error);
          setConfirmDelete(false);
          return;
        }
        router.push("/learn/roadmap");
        router.refresh();
      } catch {
        setError("Could not delete the roadmap. Try again.");
        setConfirmDelete(false);
      }
    });
  };

  // Shown in the header card on desktop and in the bottom bar on phones, where the card is off screen.
  const saveStatus = (
    <>
      {isSaving && (
        <span role="status" className="text-xs text-muted-foreground">
          Saving…
        </span>
      )}
      {saveFailed && (
        <div role="alert" className="flex flex-wrap items-center gap-2 text-sm text-destructive">
          <span>Your last change was not saved. It is still shown here.</span>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="h-11 sm:h-11 md:h-7"
            disabled={isSaving}
            onClick={retrySave}
          >
            Retry save
          </Button>
        </div>
      )}
      {error && (
        <span role="alert" className="text-sm text-destructive">
          {error}
        </span>
      )}
    </>
  );

  return (
    <div className="space-y-4 max-md:pb-32 sm:space-y-5">
      <Link
        href="/learn/roadmap"
        className="inline-flex min-h-11 items-center gap-1.5 rounded text-sm text-muted-foreground outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring md:min-h-8"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden />
        All roadmaps
      </Link>

      <Card>
        <CardContent className="space-y-4 p-4 sm:p-5">
          <div className="flex flex-wrap items-start justify-between gap-3 max-md:flex-nowrap">
            <div className="min-w-0 space-y-2 max-md:flex-1">
              <h1 className="text-2xl font-bold tracking-tight max-md:break-words max-md:text-xl sm:text-3xl">{roadmap.subject}</h1>
              <div className="flex flex-wrap items-center gap-1.5">
                <Badge variant="secondary">{roadmap.start_level}</Badge>
                <span className="text-xs text-muted-foreground">→</span>
                <Badge variant="secondary">{roadmap.target_level}</Badge>
                <Badge variant="outline">{roadmap.mode}</Badge>
                {roadmap.persona_style && (
                  <Badge variant="outline">{roadmap.persona_style}</Badge>
                )}
                {masterSubjectName && (
                  <Badge variant="outline" title="Master subject this roadmap belongs to">
                    Master subject: {masterSubjectName}
                  </Badge>
                )}
              </div>
            </div>
            <DropdownMenu modal={false}>
              <DropdownMenuTrigger asChild>
                <Button type="button" variant="ghost" size="icon-sm" className="size-11 md:hidden" aria-label="Roadmap actions">
                  <MoreHorizontal className="h-5 w-5" aria-hidden />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                <DropdownMenuItem className="min-h-11 gap-2" onSelect={copyMarkdown}>
                  <Copy className="h-4 w-4" aria-hidden />
                  Copy as Markdown
                </DropdownMenuItem>
                <DropdownMenuItem variant="destructive" className="min-h-11 gap-2" onSelect={() => setConfirmDelete(true)}>
                  <Trash2 className="h-4 w-4" aria-hidden />
                  Delete roadmap
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
            <div className="flex flex-wrap gap-2 max-md:hidden">
              <Button type="button" variant="outline" size="sm" className="h-11 sm:h-11 gap-2 md:h-7" onClick={copyMarkdown}>
                <Copy className="h-4 w-4" aria-hidden />
                Copy as Markdown
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="h-11 sm:h-11 gap-2 md:h-7"
                onClick={() => setConfirmDelete(true)}
              >
                <Trash2 className="h-4 w-4" aria-hidden />
                Delete roadmap
              </Button>
            </div>
          </div>

          {roadmap.user_instructions && (
            <p className="rounded-lg bg-muted/50 px-3 py-2 text-sm text-muted-foreground max-md:hidden">
              <span className="font-medium text-foreground">Instructions:</span>{" "}
              {roadmap.user_instructions}
            </p>
          )}

          {roadmap.user_instructions && (
            <details className="md:hidden">
              <summary className="flex min-h-11 cursor-pointer items-center text-sm font-medium text-muted-foreground">
                Your instructions
              </summary>
              <p className="break-words rounded-lg bg-muted/50 px-3 py-2 text-sm text-muted-foreground">
                {roadmap.user_instructions}
              </p>
            </details>
          )}

          {roadmap.persona && (
            <details className="group">
              <summary className="flex min-h-11 cursor-pointer items-center gap-2 text-sm font-medium text-muted-foreground hover:text-foreground md:min-h-0">
                <ScrollText className="h-4 w-4" />
                How the AI was asked to write this roadmap
              </summary>
              <div className="mt-2 rounded-lg border border-border bg-muted/40 p-3 text-sm text-muted-foreground">
                <MarkdownContent content={roadmap.persona} listen={false} />
              </div>
            </details>
          )}

          <div className="flex flex-wrap items-center gap-3 max-md:hidden">{saveStatus}</div>
        </CardContent>
      </Card>

      {/* The next step, with its milestone and the one action that moves the path forward. */}
      <NextUpCard
        next={next}
        total={progress.total}
        onMarkDone={next ? () => ops.toggle(next.path) : undefined}
        onShow={continueNext}
      />

      <div className="sticky top-[var(--navbar-height,4rem)] z-20 rounded-lg border border-border bg-background/95 px-3 py-2 backdrop-blur supports-[backdrop-filter]:bg-background/80">
        <p className="mb-1 truncate text-xs font-medium">{roadmap.subject}</p>
        <ProgressBar done={progress.done} total={progress.total} percent={progress.percent} />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div role="group" aria-label="Roadmap view" className="inline-flex rounded-lg border border-border p-0.5 max-md:w-full">
          <Button
            type="button"
            variant={view === "list" ? "secondary" : "ghost"}
            size="sm"
            className="h-11 sm:h-11 gap-2 max-md:flex-1 md:h-9"
            aria-pressed={view === "list"}
            onClick={() => chooseView("list")}
          >
            <List className="h-4 w-4" /> List
          </Button>
          <Button
            type="button"
            variant={view === "map" ? "secondary" : "ghost"}
            size="sm"
            className="h-11 sm:h-11 gap-2 max-md:flex-1 md:h-9"
            aria-pressed={view === "map"}
            onClick={() => chooseView("map")}
          >
            <Network className="h-4 w-4" /> Mind map
          </Button>
        </div>
        {/* Phones: a bottom bar for save problems and undo. It appears only when there is something to show. */}
        {(isSaving || saveFailed || undoNotice) && (
          <div className="md:flex max-md:fixed max-md:inset-x-0 max-md:bottom-0 max-md:z-30 max-md:space-y-2 max-md:border-t max-md:border-border max-md:bg-background max-md:px-4 max-md:pt-2 max-md:pb-[calc(0.5rem+env(safe-area-inset-bottom))]">
            <div className="flex max-h-[30dvh] flex-col gap-2 overflow-y-auto empty:hidden md:hidden">
              {saveStatus}
            </div>
            {undoNotice && (
              <div role="status" className="flex items-center justify-between gap-2 text-sm md:hidden">
                <span className="min-w-0 truncate">Removed &ldquo;{undoNotice.label}&rdquo;.</span>
                <Button type="button" variant="outline" className="h-11" onClick={undoRemoval}>
                  Undo
                </Button>
              </div>
            )}
          </div>
        )}
      </div>

      {undoNotice && (
        <div
          role="status"
          className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border bg-muted/50 px-3 py-2 text-sm max-md:hidden"
        >
          <span className="min-w-0 break-words">Removed &ldquo;{undoNotice.label}&rdquo;.</span>
          <Button type="button" variant="outline" size="sm" className="h-11 sm:h-11 md:h-7" onClick={undoRemoval}>
            Undo
          </Button>
        </div>
      )}

      {view === "list" ? (
        <div className="flex flex-col gap-4 sm:gap-5">
          <div className="max-md:order-last">
            <AddPointForm
              placeholder="Add a main point manually…"
              submitLabel="Add main point"
              onSubmit={addMainPoint}
            />
          </div>

          {roadmap.main_topics.length === 0 ? (
            <EmptyState icon={MapPinned} title="No main points yet">
              Add a main point above, for example <span className="font-medium text-foreground">“Design basics”</span>. Then
              open it to add subpoints, or let AI suggest them.
            </EmptyState>
          ) : (
            <ol className="space-y-2 sm:space-y-3">
              {roadmap.main_topics.map((point, index) => (
                <li key={point.id}>
                  <MainPointItem
                    point={point}
                    index={index}
                    expanded={expandedIds.has(point.id)}
                    generating={generatingId === point.id}
                    generateBlocked={generatingId !== null}
                    ops={ops}
                    highlightId={focus?.id ?? null}
                    onToggleExpand={() => toggleExpand(point.id)}
                    onGenerateSubtopics={() => generateSubtopics(point.id)}
                  />
                </li>
              ))}
            </ol>
          )}
        </div>
      ) : roadmap.main_topics.length === 0 ? (
        <>
          <AddPointForm
            placeholder="Add a main point manually…"
            submitLabel="Add main point"
            onSubmit={addMainPoint}
          />
          <EmptyState icon={MapPinned} title="No main points yet">
            Add a main point to start the map, for example <span className="font-medium text-foreground">“Design basics”</span>.
          </EmptyState>
        </>
      ) : (
        <RoadmapMindMap
          subject={roadmap.subject}
          masterSubject={masterSubjectName}
          mainTopics={roadmap.main_topics}
          ops={ops}
          generatingKey={generatingKey}
          disabled={false}
          error={error}
          onGenerate={expandNode}
        />
      )}

      <AlertDialog open={confirmDelete} onOpenChange={setConfirmDelete}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this roadmap?</AlertDialogTitle>
            <AlertDialogDescription>
              &ldquo;{roadmap.subject}&rdquo; and all of its main points and subpoints
              will be permanently removed.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isDeleting}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              disabled={isDeleting}
              onClick={handleDeleteRoadmap}
              className="bg-destructive text-white hover:bg-destructive/90"
            >
              {isDeleting ? "Deleting…" : "Delete"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
