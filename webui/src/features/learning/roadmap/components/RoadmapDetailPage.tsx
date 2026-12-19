// src/features/learning/roadmap/components/RoadmapDetailPage.tsx
/**
 * Roadmap detail view. Holds the roadmap in local state and applies optimistic updates for every
 * edit, persisting each change through saveRoadmapAction. Two views share that state: the list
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
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { EmptyResult } from "@/features/learning/explainer/components/EmptyResult";
import Link from "next/link";
import { ArrowLeft, List, MapPinned, Network, ScrollText, Trash2 } from "lucide-react";
import type { Roadmap } from "../types";
import { deleteRoadmapAction, saveRoadmapAction } from "../actions/crud";
import { expandTopicAction } from "../actions/expand";
import { expandNodeAction } from "../actions/expand-node";
import { computeProgress, nextOpenTitle } from "../lib/progress";
import { mapAtPath, newSubtopic, removeAtPath, type NodeOps } from "../lib/tree";
import { ProgressBar } from "./ProgressBar";
import { AddPointForm } from "./AddPointForm";
import { MainPointItem } from "./MainPointItem";
import { RoadmapMindMap } from "./mindmap/RoadmapMindMap";
import { useMasterSubjects } from "@/features/master-subject/hooks/use-master-subjects";

interface RoadmapDetailPageProps {
  initialRoadmap: Roadmap;
}

type ViewMode = "list" | "map";
const VIEW_STORAGE_KEY = "roadmap-view";
const VIEW_EVENT = "roadmap-view-change";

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

export function RoadmapDetailPage({ initialRoadmap }: RoadmapDetailPageProps) {
  const router = useRouter();
  const [roadmap, setRoadmap] = useState<Roadmap>(initialRoadmap);
  const [expandedIds, setExpandedIds] = useState<Set<string>>(new Set());
  const [generatingId, setGeneratingId] = useState<string | null>(null);
  const [generatingKey, setGeneratingKey] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isSaving, startSave] = useTransition();
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [isDeleting, startDelete] = useTransition();
  const { activeId, loaded } = useMasterSubjects();
  const seenSubjectRef = useRef<string | null | undefined>(undefined);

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
      router.replace("/learning/roadmap");
    }
  }, [loaded, activeId, router]);

  const progress = useMemo(() => computeProgress(roadmap), [roadmap]);
  const nextTitle = useMemo(() => nextOpenTitle(roadmap), [roadmap]);

  const persist = (updater: (current: Roadmap) => Roadmap) => {
    const previous = roadmap;
    const next = updater(previous);
    next.updatedAt = new Date().toISOString();
    setRoadmap(next);
    setError(null);
    startSave(async () => {
      try {
        await saveRoadmapAction(next);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to save changes.");
        setRoadmap(previous);
      }
    });
  };

  // One set of operations for every depth. The list view and the mind map both use these.
  const ops: NodeOps = {
    toggle: (path) =>
      persist((current) => ({
        ...current,
        main_topics: mapAtPath(current.main_topics, path, (node) => ({ ...node, done: !node.done })),
      })),
    rename: (path, title) =>
      persist((current) => ({
        ...current,
        main_topics: mapAtPath(current.main_topics, path, (node) => ({ ...node, title })),
      })),
    remove: (path) =>
      persist((current) => ({
        ...current,
        main_topics: removeAtPath(current.main_topics, path),
      })),
    add: (parentPath, title) =>
      persist((current) => ({
        ...current,
        main_topics:
          parentPath.length === 0
            ? [...current.main_topics, newSubtopic(title)]
            : mapAtPath(current.main_topics, parentPath, (node) => ({
                ...node,
                subtopics: [...node.subtopics, newSubtopic(title)],
              })),
      })),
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
  const generateSubtopics = async (pointId: string) => {
    setError(null);
    setGeneratingId(pointId);
    try {
      const updatedPoint = await expandTopicAction(roadmap.id, pointId);
      setRoadmap((current) => ({
        ...current,
        main_topics: current.main_topics.map((point) => (point.id === pointId ? updatedPoint : point)),
      }));
      setExpandedIds((current) => new Set(current).add(pointId));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to generate subpoints.");
    } finally {
      setGeneratingId(null);
    }
  };

  /** Mind map: adds one level under the node at path, without touching anything else. */
  const expandNode = async (path: string[], count: number, focus: string) => {
    setError(null);
    const key = path.join("/");
    setGeneratingKey(key);
    try {
      const subtopics = await expandNodeAction(roadmap.id, path, count, focus);
      setRoadmap((current) => ({
        ...current,
        main_topics: mapAtPath(current.main_topics, path, (node) => ({ ...node, subtopics })),
      }));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to generate subpoints.");
    } finally {
      setGeneratingKey(null);
    }
  };

  const addMainPoint = (title: string) =>
    persist((current) => ({
      ...current,
      main_topics: [
        ...current.main_topics,
        { id: crypto.randomUUID(), title, done: false, subtopics: [] },
      ],
    }));

  const handleDeleteRoadmap = () => {
    startDelete(async () => {
      try {
        await deleteRoadmapAction(roadmap.id);
        router.push("/learning/roadmap");
        router.refresh();
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to delete the roadmap.");
        setConfirmDelete(false);
      }
    });
  };

  return (
    <div className="space-y-4 sm:space-y-5">
      <Link
        href="/learning/roadmap"
        className="inline-flex min-h-11 items-center gap-1.5 rounded text-sm text-muted-foreground outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring sm:min-h-8"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden />
        All roadmaps
      </Link>

      <Card>
        <CardContent className="space-y-4 p-4 sm:p-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="space-y-2">
              <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">{roadmap.subject}</h1>
              <div className="flex flex-wrap items-center gap-1.5">
                <Badge variant="secondary">{roadmap.start_level}</Badge>
                <span className="text-xs text-muted-foreground">→</span>
                <Badge variant="secondary">{roadmap.target_level}</Badge>
                <Badge variant="outline">{roadmap.mode}</Badge>
                {roadmap.persona_style && (
                  <Badge variant="outline">{roadmap.persona_style}</Badge>
                )}
              </div>
            </div>
            <Button
              variant="outline"
              size="sm"
              className="h-11 gap-2 sm:h-7"
              onClick={() => setConfirmDelete(true)}
            >
              <Trash2 className="h-4 w-4" />
              Delete roadmap
            </Button>
          </div>

          {roadmap.user_instructions && (
            <p className="rounded-lg bg-muted/50 px-3 py-2 text-sm text-muted-foreground">
              <span className="font-medium text-foreground">Instructions:</span>{" "}
              {roadmap.user_instructions}
            </p>
          )}

          {roadmap.persona && (
            <details className="group">
              <summary className="flex cursor-pointer items-center gap-2 text-sm font-medium text-muted-foreground hover:text-foreground">
                <ScrollText className="h-4 w-4" />
                How the AI was asked to write this roadmap
              </summary>
              <pre className="mt-2 whitespace-pre-wrap rounded-lg border border-border bg-muted/40 p-3 text-xs leading-relaxed text-muted-foreground">
                {roadmap.persona}
              </pre>
            </details>
          )}

          <div className="flex items-center gap-3">
            {isSaving && <span className="text-xs text-muted-foreground">Saving…</span>}
            {error && (
              <span role="alert" className="text-sm text-destructive">
                {error}
              </span>
            )}
          </div>
        </CardContent>
      </Card>

      <div className="sticky top-[var(--navbar-height,4rem)] z-20 rounded-lg border border-border bg-background/95 px-3 py-2 backdrop-blur supports-[backdrop-filter]:bg-background/80">
        <p className="mb-1 truncate text-xs font-medium">
          {roadmap.subject}
          {progress.total > 0 && (
            <span className="font-normal text-muted-foreground">
              {" · "}
              {nextTitle ? `Next: ${nextTitle}` : "All points done"}
            </span>
          )}
        </p>
        <ProgressBar done={progress.done} total={progress.total} percent={progress.percent} />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div role="group" aria-label="Roadmap view" className="inline-flex rounded-lg border border-border p-0.5">
          <Button
            type="button"
            variant={view === "list" ? "secondary" : "ghost"}
            size="sm"
            className="h-9 gap-2"
            aria-pressed={view === "list"}
            onClick={() => chooseView("list")}
          >
            <List className="h-4 w-4" /> List
          </Button>
          <Button
            type="button"
            variant={view === "map" ? "secondary" : "ghost"}
            size="sm"
            className="h-9 gap-2"
            aria-pressed={view === "map"}
            onClick={() => chooseView("map")}
          >
            <Network className="h-4 w-4" /> Mind map
          </Button>
        </div>
      </div>

      {view === "list" ? (
        <>
          <AddPointForm
            placeholder="Add a main point manually…"
            submitLabel="Add main point"
            disabled={isSaving}
            onSubmit={addMainPoint}
          />

          {roadmap.main_topics.length === 0 ? (
            <EmptyResult
              icon={MapPinned}
              title="No main points yet"
              description="Add a main point manually, or restart with AI-generated points from the create flow."
            />
          ) : (
            <ol className="space-y-2 sm:space-y-3">
              {roadmap.main_topics.map((point, index) => (
                <li key={point.id}>
                  <MainPointItem
                    point={point}
                    index={index}
                    expanded={expandedIds.has(point.id)}
                    generating={generatingId === point.id}
                    disabled={isSaving}
                    ops={ops}
                    onToggleExpand={() => toggleExpand(point.id)}
                    onGenerateSubtopics={() => generateSubtopics(point.id)}
                  />
                </li>
              ))}
            </ol>
          )}
        </>
      ) : roadmap.main_topics.length === 0 ? (
        <>
          <AddPointForm
            placeholder="Add a main point manually…"
            submitLabel="Add main point"
            disabled={isSaving}
            onSubmit={addMainPoint}
          />
          <EmptyResult
            icon={MapPinned}
            title="No main points yet"
            description="Add a main point to start the map."
          />
        </>
      ) : (
        <RoadmapMindMap
          subject={roadmap.subject}
          mainTopics={roadmap.main_topics}
          ops={ops}
          generatingKey={generatingKey}
          disabled={isSaving}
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
            <AlertDialogAction disabled={isDeleting} onClick={handleDeleteRoadmap}>
              {isDeleting ? "Deleting…" : "Delete"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
