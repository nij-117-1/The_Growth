"use client";
// src/features/learning/pareto-topics/components/ParetoListDetail.tsx
/**
 * One saved topic list. A checklist of the core topics with their key ideas behind a disclosure, a
 * coverage panel, the areas to leave for later, and Find more topics. Ticking a topic saves at once.
 */
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { toast } from "sonner";
import { Archive, ArrowLeft, Check, Circle, CircleCheck, Copy, Lightbulb, ListChecks, Percent, Trash2 } from "lucide-react";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { useMasterSubjects } from "@/features/master-subject/hooks/use-master-subjects";
import { cn } from "@/lib/utils";
import { deleteParetoListAction, findMoreParetoTopicsAction, toggleParetoTopicAction } from "../actions";
import { coverageOf } from "../lib/coverage";
import { keptCount } from "../lib/kept";
import { formSummary } from "../options";
import type { ParetoList, ParetoTopic } from "../types";

export function ParetoListDetail({ initialList }: { initialList: ParetoList }) {
  const router = useRouter();
  const { activeId, loaded: subjectsLoaded } = useMasterSubjects();
  const [list, setList] = useState<ParetoList>(initialList);
  const [error, setError] = useState<string | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [finding, startFind] = useTransition();
  const [toggling, startToggle] = useTransition();
  const [deleting, startDelete] = useTransition();
  const subjectRef = useRef<string | null | undefined>(undefined);
  const topics = list.result.topics;
  const kept = keptCount(topics);
  const coverage = coverageOf(topics);

  // This list belongs to the subject it was opened under. If the learner switches subjects, go back to the lists.
  useEffect(() => {
    if (!subjectsLoaded) return;
    if (subjectRef.current === undefined) {
      subjectRef.current = activeId;
      return;
    }
    if (subjectRef.current !== activeId) router.replace("/learning/pareto-topics");
  }, [activeId, subjectsLoaded, router]);

  function findMore() {
    setError(null);
    startFind(async () => {
      const result = await findMoreParetoTopicsAction(list.id);
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setList(result.data);
    });
  }

  function toggle(index: number) {
    setError(null);
    startToggle(async () => {
      const result = await toggleParetoTopicAction(list.id, index);
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setList(result.data);
    });
  }

  function remove() {
    startDelete(async () => {
      const result = await deleteParetoListAction(list.id);
      if (!result.ok) {
        setError(result.error);
        return;
      }
      toast.success("Topic list deleted.");
      router.push("/learning/pareto-topics");
    });
  }

  return (
    <div className="mx-auto w-full max-w-3xl space-y-6">
      <div className="flex items-center justify-between gap-3">
        <Link href="/learning/pareto-topics" className={cn(buttonVariants({ variant: "ghost" }), "h-11 sm:h-8")}>
          <ArrowLeft className="size-4" />
          All topic lists
        </Link>
        <Button
          variant="ghost"
          size="icon"
          className="size-11 sm:size-8"
          aria-label={`Delete ${list.form.field}`}
          disabled={deleting}
          onClick={() => setConfirmOpen(true)}
        >
          <Trash2 className="size-4 text-destructive" />
        </Button>
      </div>

      <div className="space-y-1">
        <h1 className="text-xl font-semibold sm:text-2xl">{list.form.field}</h1>
        <p className="text-sm text-muted-foreground">{formSummary(list.form)}</p>
      </div>

      {coverage !== null ? (
        <Card className="sticky top-[var(--navbar-height,4rem)] z-20 gap-1 bg-card/95 p-4 backdrop-blur">
          <p className="text-base font-semibold">About {coverage}% of the day-to-day work</p>
          <p className="text-xs text-muted-foreground">
            These topics are a rough estimate. They overlap, so treat the number as a guide.
          </p>
        </Card>
      ) : null}

      {kept > 0 ? (
        <p className="flex items-center gap-1 text-xs text-muted-foreground">
          <Check className="size-3.5 text-primary" />
          {kept} kept
        </p>
      ) : null}

      {topics.length === 0 ? (
        <Card className="items-center gap-2 p-8 text-center">
          <p className="font-semibold">No topics returned</p>
          <p className="text-sm text-muted-foreground">Make the field more specific, then try again.</p>
        </Card>
      ) : (
        <div className="space-y-3">
          {topics.map((topic, index) => (
            <TopicCard key={`${topic.title}-${index}`} topic={topic} disabled={toggling} onToggle={() => toggle(index)} />
          ))}
        </div>
      )}

      {list.result.skipForNow.length > 0 ? (
        <Collapsible>
          <Card className="p-4">
            <CollapsibleTrigger className="flex min-h-11 w-full items-center justify-between rounded text-left outline-none focus-visible:ring-2 focus-visible:ring-ring">
              <span className="flex items-center gap-2 font-semibold">
                <Archive className="size-4 text-muted-foreground" />
                Leave for later
              </span>
              <span className="text-xs text-muted-foreground">{list.result.skipForNow.length} areas can wait</span>
            </CollapsibleTrigger>
            <CollapsibleContent>
              <BulletList items={list.result.skipForNow} />
            </CollapsibleContent>
          </Card>
        </Collapsible>
      ) : null}

      {list.result.coachNote.trim() !== "" ? (
        <Card className="gap-3 border-sky-300/60 p-4">
          <h2 className="flex items-center gap-2 font-semibold">
            <Lightbulb className="size-4 text-sky-600" />
            Coach note
          </h2>
          <p className="text-base leading-relaxed">{list.result.coachNote.trim()}</p>
          <div className="flex justify-end">
            <CopyButton text={list.result.coachNote} label="Copy coach note" />
          </div>
        </Card>
      ) : null}

      {error ? (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      ) : null}

      <div className="sticky bottom-0 z-10 -mx-1 border-t border-border/60 bg-background/95 px-1 pb-[max(0.5rem,env(safe-area-inset-bottom))] pt-2 backdrop-blur sm:static sm:border-0 sm:bg-transparent sm:p-0 sm:backdrop-blur-none">
        <Button className="h-11 w-full sm:h-8" onClick={findMore} disabled={finding}>
          <ListChecks className="size-4" />
          {finding ? "Finding topics…" : "Find more topics"}
        </Button>
      </div>

      <AlertDialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this topic list?</AlertDialogTitle>
            <AlertDialogDescription>{`"${list.form.field}" and its topics will be removed.`}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={remove} className="bg-destructive text-white hover:bg-destructive/90">
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

function TopicCard({ topic, disabled, onToggle }: { topic: ParetoTopic; disabled: boolean; onToggle: () => void }) {
  const name = topic.title.trim() || "topic";
  const why = topic.why.trim();
  const copyText = [topic.title.trim(), why, ...topic.keyIdeas.map((item) => `- ${item}`)].filter(Boolean).join("\n");

  return (
    <Card className={cn("gap-3 p-4", topic.kept && "border-primary")}>
      <div className="flex items-start gap-3">
        <button
          type="button"
          role="checkbox"
          aria-checked={topic.kept}
          aria-label={`Keep ${name}`}
          disabled={disabled}
          onClick={onToggle}
          className="-m-2 flex size-11 shrink-0 items-center justify-center rounded-full outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          {topic.kept ? (
            <CircleCheck className="size-6 text-primary" />
          ) : (
            <Circle className="size-6 text-muted-foreground" />
          )}
        </button>
        <div className="min-w-0 flex-1 space-y-2">
          <h2 className="text-lg font-semibold">{topic.title}</h2>
          {topic.workShare !== null ? (
            <Badge variant="outline" className="gap-1">
              <Percent className="size-3" />
              About {topic.workShare}% of work
            </Badge>
          ) : null}
        </div>
      </div>

      {why !== "" ? <p className="text-base">{why}</p> : null}

      <div className="flex justify-end">
        <CopyButton text={copyText} label={`Copy ${name}`} />
      </div>

      {topic.keyIdeas.length > 0 ? (
        <Collapsible>
          <CollapsibleTrigger className="flex min-h-11 w-full items-center justify-between rounded text-left text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring">
            <span className="flex items-center gap-2 font-medium">
              <ListChecks className="size-4 text-muted-foreground" />
              Key ideas
            </span>
            <span className="text-xs text-muted-foreground">{topic.keyIdeas.length} things to learn</span>
          </CollapsibleTrigger>
          <CollapsibleContent>
            <BulletList items={topic.keyIdeas} />
          </CollapsibleContent>
        </Collapsible>
      ) : null}
    </Card>
  );
}

function BulletList({ items }: { items: string[] }) {
  return (
    <ul className="mt-3 space-y-2">
      {items.map((item, index) => (
        <li key={`${item}-${index}`} className="flex gap-2 text-sm">
          <Check className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
          <span>{item}</span>
        </li>
      ))}
    </ul>
  );
}

function CopyButton({ text, label }: { text: string; label: string }) {
  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      toast.success("Copied to clipboard.");
    } catch {
      toast.error("Could not copy. Select the text and copy it manually.");
    }
  }
  return (
    <Button variant="outline" size="sm" className="h-11 max-sm:size-11 max-sm:px-0 sm:h-7" aria-label={label} onClick={copy}>
      <Copy className="size-4" />
      <span className="max-sm:sr-only">Copy</span>
    </Button>
  );
}
