"use client";
// src/features/learning/topic-suggestions/components/TopicSuggestionsList.tsx
/** Topic Suggestions home: the saved topic list. Tick a topic to mark it done, or remove it. */
import Link from "next/link";
import { useEffect, useState, useTransition } from "react";
import { toast } from "sonner";
import { Check, ListChecks, Sparkles, Trash2 } from "lucide-react";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useMasterSubjects } from "@/features/master-subject/hooks/use-master-subjects";
import { cn } from "@/lib/utils";
import { loadTopicsAction, removeTopicAction, toggleTopicAction } from "../actions";
import type { SavedTopic } from "../types";

export function TopicSuggestionsList({ initialTopics }: { initialTopics: SavedTopic[] }) {
  const { activeId, loaded: subjectsLoaded } = useMasterSubjects();
  const [topics, setTopics] = useState<SavedTopic[]>(initialTopics);
  const [pendingRemove, setPendingRemove] = useState<SavedTopic | null>(null);
  const [pending, startTransition] = useTransition();
  const doneCount = topics.filter((topic) => topic.done).length;
  const noSubject = subjectsLoaded && activeId === null;

  useEffect(() => {
    if (!subjectsLoaded) return;
    let active = true;
    void loadTopicsAction().then((result) => {
      if (!active) return;
      if (result.ok) setTopics(result.data);
      else toast.error(result.error);
    });
    return () => {
      active = false;
    };
  }, [activeId, subjectsLoaded]);

  function toggle(id: string) {
    startTransition(async () => {
      const result = await toggleTopicAction(id);
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      setTopics(result.data);
    });
  }

  function confirmRemove() {
    const target = pendingRemove;
    if (!target) return;
    startTransition(async () => {
      const result = await removeTopicAction(target.id);
      setPendingRemove(null);
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      setTopics(result.data);
    });
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="flex items-center gap-2 text-base font-semibold">
          <ListChecks className="size-4 text-muted-foreground" />
          My topic list
        </h2>
        <div className="flex items-center gap-3">
          {!noSubject && topics.length > 0 ? (
            <p className="text-xs text-muted-foreground">
              {doneCount} of {topics.length} done
            </p>
          ) : null}
          <Link href="/learning/topic-suggestions/new" className={cn(buttonVariants(), "h-11 sm:h-8")}>
            <Sparkles className="size-4" />
            Suggest topics
          </Link>
        </div>
      </div>

      {noSubject ? (
        <Card className="items-center gap-2 p-8 text-center">
          <p className="text-sm text-muted-foreground">Choose a master subject on the Learning page.</p>
        </Card>
      ) : topics.length === 0 ? (
        <Card className="items-center gap-2 p-8 text-center">
          <ListChecks className="size-8 text-muted-foreground" />
          <p className="font-semibold">Your list is empty</p>
          <p className="text-sm text-muted-foreground">Suggest some topics to study next.</p>
          <Link href="/learning/topic-suggestions/new" className={cn(buttonVariants(), "mt-2 h-11 sm:h-8")}>
            <Sparkles className="size-4" />
            Suggest topics
          </Link>
        </Card>
      ) : (
        <div className="space-y-2">
          {topics.map((topic) => (
            <div key={topic.id} className="flex min-h-14 items-center overflow-hidden rounded-lg border bg-card">
              <button
                type="button"
                role="checkbox"
                aria-checked={topic.done}
                aria-label={`Mark topic ${topic.topicName} done`}
                disabled={pending}
                onClick={() => toggle(topic.id)}
                className="flex min-h-14 min-w-0 flex-1 items-center gap-3 px-4 py-3 text-left outline-none hover:bg-muted/60 focus-visible:ring-2 focus-visible:ring-ring"
              >
                <span
                  className={cn(
                    "flex size-5 shrink-0 items-center justify-center rounded border",
                    topic.done ? "border-primary bg-primary text-primary-foreground" : "border-border",
                  )}
                >
                  {topic.done ? <Check className="size-3.5" /> : null}
                </span>
                <span
                  className={cn(
                    "font-semibold sm:truncate",
                    topic.done && "text-muted-foreground line-through",
                  )}
                >
                  {topic.topicName}
                </span>
              </button>
              <Button
                variant="ghost"
                size="icon"
                className="mx-1 size-11 shrink-0 sm:size-8"
                aria-label={`Remove topic ${topic.topicName}`}
                disabled={pending}
                onClick={() => setPendingRemove(topic)}
              >
                <Trash2 className="size-4 text-muted-foreground" />
              </Button>
            </div>
          ))}
        </div>
      )}

      <AlertDialog open={pendingRemove !== null} onOpenChange={(open) => !open && setPendingRemove(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remove this topic?</AlertDialogTitle>
            <AlertDialogDescription>
              {pendingRemove ? `"${pendingRemove.topicName}" will be removed from your list.` : ""}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={confirmRemove} className="bg-destructive text-white hover:bg-destructive/90">
              Remove
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
