// src/features/learning/roadmap/components/RoadmapListPage.tsx
/**
 * Client wrapper for the roadmap list: header with create button, the card
 * grid, and the delete confirmation flow.
 */
"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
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
import { EmptyState } from "@/features/common/components/states";
import { MapPinned, Search } from "lucide-react";
import { VoiceInput } from "@/features/voice";
import type { Roadmap } from "../types";
import { deleteRoadmapAction, listRoadmapsAction } from "../actions/crud";
import { pickNextUp } from "../lib/progress";
import { useMasterSubjects } from "@/features/master-subject/hooks/use-master-subjects";
import { RoadmapCard } from "./RoadmapCard";
import { CreateRoadmapForm } from "./CreateRoadmapForm";
import { NextUpCard } from "./NextUpCard";

interface RoadmapListPageProps {
  initialRoadmaps: Roadmap[];
}

// Adopted design (design-lab, 2026-12-30). Differs on purpose: the list leads with one "Up next" step across all roadmaps, cards drop the decorative icon tile to show more progress, and empty states give a real example instead of a bare line.
export function RoadmapListPage({ initialRoadmaps }: RoadmapListPageProps) {
  const [roadmaps, setRoadmaps] = useState<Roadmap[]>(initialRoadmaps);
  const [pendingDelete, setPendingDelete] = useState<Roadmap | null>(null);
  const [isDeleting, startDelete] = useTransition();
  const [query, setQuery] = useState("");
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const { activeId, loaded } = useMasterSubjects();

  // Reload the list when the master subject changes.
  useEffect(() => {
    if (!loaded) return;
    let cancelled = false;
    listRoadmapsAction()
      .then((list) => {
        if (!cancelled) {
          setRoadmaps(list);
          setLoadError(null);
        }
      })
      .catch(() => {
        if (!cancelled) setLoadError("Failed to load roadmaps. Refresh the page to try again.");
      });
    return () => {
      cancelled = true;
    };
  }, [loaded, activeId]);

  const visible = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return needle ? roadmaps.filter((roadmap) => roadmap.subject.toLowerCase().includes(needle)) : roadmaps;
  }, [roadmaps, query]);

  const nextUp = useMemo(() => pickNextUp(roadmaps), [roadmaps]);
  const noSubject = loaded && activeId === null;

  const handleConfirmDelete = () => {
    if (!pendingDelete) return;
    setDeleteError(null);
    startDelete(async () => {
      try {
        const response = await deleteRoadmapAction(pendingDelete.id);
        if (!response.ok) {
          setDeleteError(response.error);
          return;
        }
        setRoadmaps((current) => current.filter((roadmap) => roadmap.id !== pendingDelete.id));
      } catch {
        setDeleteError("Could not delete the roadmap. Try again.");
      } finally {
        setPendingDelete(null);
      }
    });
  };

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-1">
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Learning Roadmap</h1>
          <p className="max-w-2xl text-sm text-muted-foreground max-md:line-clamp-2 sm:text-base">
            Turn a goal into an ordered path from where you are to where you want
            to be, and always know the next step.
          </p>
        </div>
        {noSubject ? null : <CreateRoadmapForm />}
      </header>

      {nextUp && !noSubject && (
        <NextUpCard
          next={nextUp.next}
          roadmapSubject={nextUp.roadmap.subject}
          href={`/learn/roadmap/${nextUp.roadmap.id}`}
        />
      )}

      {(loadError ?? deleteError) && (
        <p role="alert" className="rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">
          {loadError ?? deleteError}
        </p>
      )}

      {roadmaps.length > 3 && (
        <div className="relative max-w-sm max-md:max-w-none">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <VoiceInput
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search roadmaps…"
            aria-label="Search roadmaps"
            className="h-11 sm:h-11 pl-9 md:h-8"
          />
        </div>
      )}

      {noSubject ? (
        <EmptyState icon={MapPinned} title="Choose a master subject on the Learn page.">
          Roadmaps belong to one master subject. Once one is active, your roadmaps show here.
        </EmptyState>
      ) : roadmaps.length === 0 ? (
        <EmptyState icon={MapPinned} title="No roadmaps yet">
          Turn a goal into an ordered path, for example <span className="font-medium text-foreground">“UI/UX Design”</span>{" "}
          from Beginner to Professional. Each main point gets a “done when”, so you always know the next step.
        </EmptyState>
      ) : visible.length === 0 ? (
        <p className="py-8 text-center text-sm text-muted-foreground">No roadmaps match “{query}”.</p>
      ) : (
        <div className="grid gap-4 max-md:gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {visible.map((roadmap) => (
            <RoadmapCard key={roadmap.id} roadmap={roadmap} onDelete={setPendingDelete} />
          ))}
        </div>
      )}

      <AlertDialog open={!!pendingDelete} onOpenChange={(open) => !open && setPendingDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this roadmap?</AlertDialogTitle>
            <AlertDialogDescription>
              &ldquo;{pendingDelete?.subject}&rdquo; and all of its main points and
              subpoints will be permanently removed.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isDeleting}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              disabled={isDeleting}
              onClick={handleConfirmDelete}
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
