"use client";
// src/features/learning/topic-of-the-day/components/BroadTopicView.tsx
/**
 * The topics under one broader topic. Each card opens its own page. "Select" switches to selection
 * mode, where topics are picked and deleted together.
 */
import Link from "next/link";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { ArrowLeft, CalendarDays, Check, Trash2 } from "lucide-react";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { deleteTopicsAction } from "../actions";
import { countDone, findBroadTopic, topicsFor } from "../lib/library";
import { newestFirst } from "../lib/progress";
import { StudyLabel } from "./StudyLabel";
import type { TopicLibrary } from "../types";
import { useScopedLibrary } from "../hooks/useScopedLibrary";
import { LoadingState } from "@/features/common/components/states";
import { EmptyState } from "./EmptyState";

export function BroadTopicView({
  initialLibrary,
  broadId,
  today,
}: {
  initialLibrary: TopicLibrary;
  broadId: string;
  /** Today's date as YYYY-MM-DD, from the server. Topics dated today are marked as today's study item. */
  today: string;
}) {
  const { library, setLibrary, activeId, loaded } = useScopedLibrary(initialLibrary);
  const [selecting, setSelecting] = useState(false);
  const [selected, setSelected] = useState<string[]>([]);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [pending, startTransition] = useTransition();

  if (loaded && !activeId) {
    return <EmptyState title="No master subject chosen" hint="Choose a master subject on the Learn page." />;
  }

  const broad = findBroadTopic(library, broadId);
  const topics = broad ? newestFirst(topicsFor(library, broad.id)) : [];
  const allSelected = topics.length > 0 && selected.length === topics.length;

  function leaveSelection() {
    setSelecting(false);
    setSelected([]);
  }

  function toggle(topicId: string) {
    setSelected((prev) => (prev.includes(topicId) ? prev.filter((item) => item !== topicId) : [...prev, topicId]));
  }

  function deleteSelected() {
    const ids = selected;
    startTransition(async () => {
      const result = await deleteTopicsAction(ids);
      setConfirmOpen(false);
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      setLibrary(result.data);
      toast.success(`Deleted ${ids.length} ${ids.length === 1 ? "topic" : "topics"}.`);
      leaveSelection();
    });
  }

  // Until the subject state has loaded, a missing broader topic may just be an empty first render.
  if (!broad && !loaded) return <LoadingState label="Loading your broader topic…" />;

  if (!broad) {
    return (
      <div className="space-y-4">
        <EmptyState title="Broader topic not found" hint="It may have been deleted. Go back to the list." />
        <Link href="/learn/topic-of-the-day" className={cn(buttonVariants({ variant: "outline" }), "h-11 sm:h-11 md:h-8")}>
          <ArrowLeft className="size-4" />
          Back to broader topics
        </Link>
      </div>
    );
  }

  // Rendered in the header on desktop and in the bottom bar on phones. It holds no state.
  const primaryAction = selecting ? (
    <Button variant="destructive" className="h-11 max-md:w-full sm:h-11 md:h-8" disabled={selected.length === 0 || pending} onClick={() => setConfirmOpen(true)}>
      <Trash2 className="size-4" />
      {selected.length > 0 ? `Delete ${selected.length} selected` : "Delete selected"}
    </Button>
  ) : (
    <Link href={`/learn/topic-of-the-day/${broad.id}/new`} className={cn(buttonVariants(), "h-11 max-md:w-full sm:h-11 md:h-8")}>
      <CalendarDays className="size-4" />
      New topic
    </Link>
  );

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h1 className="text-xl font-semibold sm:text-2xl">{broad.name}</h1>
        <p className="text-sm text-muted-foreground">Focused topics inside this area. Each one comes with a small task you can mark done.</p>
        {topics.length > 0 ? (
          <p className="text-xs text-muted-foreground">
            {countDone(topics)} of {topics.length} done
          </p>
        ) : null}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link href="/learn/topic-of-the-day" className={cn(buttonVariants({ variant: "ghost" }), "h-11 sm:h-11 md:h-8")}>
          <ArrowLeft className="size-4" />
          All broader topics
        </Link>
        <div className="flex items-center gap-2">
          {topics.length > 0 ? (
            <Button
              variant="ghost"
              className="h-11 sm:h-11 md:h-8"
              onClick={selecting ? leaveSelection : () => setSelecting(true)}
              aria-label={selecting ? "Cancel selection" : "Select topics"}
            >
              {selecting ? "Cancel" : "Select"}
            </Button>
          ) : null}
          <div className="max-md:hidden md:contents">{primaryAction}</div>
        </div>
      </div>

      {selecting && topics.length > 0 ? (
        <div className="flex items-center justify-between">
          <Button
            variant="ghost"
            className="h-11 text-primary sm:h-11 md:h-8"
            onClick={() => setSelected(allSelected ? [] : topics.map((topic) => topic.id))}
          >
            {allSelected ? "Clear selection" : "Select all"}
          </Button>
          <p className="text-xs text-muted-foreground">
            {selected.length} of {topics.length} selected
          </p>
        </div>
      ) : null}

      {topics.length === 0 ? (
        <EmptyState
          title="No topics yet"
          hint="Get a focused topic for today inside this area, for example Cell division at Beginner level."
          action={
            <Link href={`/learn/topic-of-the-day/${broad.id}/new`} className={cn(buttonVariants(), "h-11 sm:h-11 md:h-8")}>
              <CalendarDays className="size-4" />
              New topic
            </Link>
          }
        />
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">
          {topics.map((topic) => {
            const title = topic.title || "Untitled topic";
            const isToday = topic.date === today;
            // The focus is shown only when it adds something to the title.
            const showFocus = topic.focus !== "" && topic.focus !== topic.title;
            const meta = [showFocus ? topic.focus : "", topic.date].filter(Boolean).join(" · ");
            const done = topic.doneAt !== undefined;
            const isSelected = selected.includes(topic.id);
            const body = (
              <>
                {selecting ? (
                  <span
                    className={cn(
                      "flex size-6 shrink-0 items-center justify-center rounded-full border",
                      isSelected ? "border-primary bg-primary text-primary-foreground" : "border-border",
                    )}
                  >
                    {isSelected ? <Check className="size-3.5" /> : null}
                  </span>
                ) : null}
                <span className="min-w-0 flex-1">
                  {isToday ? <StudyLabel done={topic.doneAt !== undefined} /> : null}
                  <span className={cn("line-clamp-2 block font-semibold", isToday && "mt-1")}>{title}</span>
                  {meta ? <span className="block truncate text-xs text-muted-foreground">{meta}</span> : null}
                  {done && !isToday ? (
                    <span className="mt-1 inline-flex items-center gap-1 text-xs font-medium text-success">
                      <Check className="size-3.5" aria-hidden="true" />
                      Done
                    </span>
                  ) : null}
                </span>
              </>
            );

            const common =
              "flex min-h-[4.5rem] w-full items-center gap-3 rounded-xl p-4 text-left outline-none focus-visible:ring-2 focus-visible:ring-ring";
            return (
              <Card
                key={topic.id}
                className={cn("p-0", isSelected && "border-primary bg-muted")}
              >
                {selecting ? (
                  <button
                    type="button"
                    role="checkbox"
                    aria-checked={isSelected}
                    aria-label={title}
                    onClick={() => toggle(topic.id)}
                    className={common}
                  >
                    {body}
                  </button>
                ) : (
                  <Link href={`/learn/topic-of-the-day/${broad.id}/${topic.id}`} aria-label={`Open topic ${title}`} className={common}>
                    {body}
                  </Link>
                )}
              </Card>
            );
          })}
        </div>
      )}

      {topics.length > 0 ? (
        <div className="sticky bottom-0 z-10 -mx-1 border-t border-border/60 bg-background/95 px-1 pt-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] backdrop-blur md:hidden">
          {primaryAction}
        </div>
      ) : null}

      <AlertDialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete the selected topics?</AlertDialogTitle>
            <AlertDialogDescription>
              {selected.length} {selected.length === 1 ? "topic" : "topics"} will be removed. This cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="max-md:h-11">Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={deleteSelected} disabled={pending} className="bg-destructive text-destructive-foreground hover:bg-destructive/90 max-md:h-11">
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
