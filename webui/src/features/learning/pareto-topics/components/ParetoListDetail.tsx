"use client";
// src/features/learning/pareto-topics/components/ParetoListDetail.tsx
// Adopted design (design-lab, 2026-12-30). Differs on purpose: the headline is the share of the work
// the kept topics cover (not the whole list), with a bar that shows kept and unkept topics and a
// "Study daily" next step; one header row for Back, Edit and Delete instead of three rows.
/**
 * One saved topic list. A checklist of the core topics with their key ideas behind a disclosure, a
 * coverage panel, the areas to leave for later, Find more topics, and editing the details the list
 * was made from. Ticking a topic shows at once and is undone if the save fails.
 */
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { toast } from "sonner";
import { Archive, ArrowLeft, Check, Circle, CircleCheck, Copy, Lightbulb, ListChecks, Pencil, Percent, Trash2 } from "lucide-react";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { MarkdownContent } from "@/components/ui/markdown-content";
import { useMasterSubjects } from "@/features/master-subject/hooks/use-master-subjects";
import { cn } from "@/lib/utils";
import { deleteParetoListAction, findMoreParetoTopicsAction, saveParetoListDetailsAction, toggleParetoTopicAction } from "../actions";
import { coverageOf } from "../lib/coverage";
import { keptCount } from "../lib/kept";
import { formSummary } from "../options";
import type { ActionResult, ParetoFormValues, ParetoList, ParetoTopic } from "../types";
import { TopicHandoffs } from "@/features/learning/topic-suggestions/components/TopicHandoffs";
import { dailyHref } from "@/features/learning/topic-suggestions/lib/handoffs";
import { CoverageBar } from "./CoverageBar";
import { KeptExport } from "./KeptExport";
import { ParetoEditForm } from "./ParetoEditForm";

const NETWORK_ERROR = "Could not reach the server. Try again.";
const TICK_ERROR = "Could not save that tick. It has been undone.";

/** Returns the list with one topic's kept flag set. Used for the instant tick and its rollback. */
function withTopicKept(list: ParetoList, index: number, kept: boolean): ParetoList {
  return {
    ...list,
    result: {
      ...list.result,
      topics: list.result.topics.map((topic, i) => (i === index ? { ...topic, kept } : topic)),
    },
  };
}

export function ParetoListDetail({ initialList }: { initialList: ParetoList }) {
  const router = useRouter();
  const { activeId, loaded: subjectsLoaded } = useMasterSubjects();
  const [list, setList] = useState<ParetoList>(initialList);
  const [error, setError] = useState<string | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [editing, setEditing] = useState(false);
  const [finding, startFind] = useTransition();
  const [saving, startSave] = useTransition();
  const [deleting, startDelete] = useTransition();
  const pendingTicks = useRef(0);
  const editButtonRef = useRef<HTMLButtonElement>(null);
  const subjectRef = useRef<string | null | undefined>(undefined);
  const topics = list.result.topics;
  const kept = keptCount(topics);
  const coverage = coverageOf(topics);
  const keptCoverage = coverageOf(topics.filter((topic) => topic.kept));
  const firstKept = topics.find((topic) => topic.kept);

  // This list belongs to the subject it was opened under. If the learner switches subjects, go back to the lists.
  useEffect(() => {
    if (!subjectsLoaded) return;
    if (subjectRef.current === undefined) {
      subjectRef.current = activeId;
      return;
    }
    if (subjectRef.current !== activeId) router.replace("/learn/pareto-topics");
  }, [activeId, subjectsLoaded, router]);

  function findMore() {
    setError(null);
    const knownKeys = new Set(topics.map((topic) => topic.title.trim().toLowerCase()));
    startFind(async () => {
      const result = await findMoreParetoTopicsAction(list.id).catch((): ActionResult<ParetoList> => ({ ok: false, error: NETWORK_ERROR }));
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setList(result.data);
      const added = result.data.result.topics.filter((topic) => !knownKeys.has(topic.title.trim().toLowerCase())).length;
      if (added > 0) toast.success(`${added} new ${added === 1 ? "topic" : "topics"} added.`);
      else toast.message("No new topics this time. Try again, or make the field more specific.");
    });
  }

  function openEdit() {
    setError(null);
    setEditing(true);
  }

  // The Edit button is unmounted while editing, so move focus back to it once the form closes.
  function returnFocusToEdit() {
    requestAnimationFrame(() => editButtonRef.current?.focus());
  }

  function closeEdit() {
    setError(null);
    setEditing(false);
    returnFocusToEdit();
  }

  function saveDetails(values: ParetoFormValues, findNew: boolean) {
    setError(null);
    startSave(async () => {
      const result = await saveParetoListDetailsAction(list.id, values, findNew).catch((): ActionResult<ParetoList> => ({ ok: false, error: NETWORK_ERROR }));
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setList(result.data);
      setEditing(false);
      returnFocusToEdit();
      router.refresh(); // Updates the page title, which is set from the saved field.
      toast.success(findNew ? "Details saved. Unticked topics were replaced." : "Details saved.");
    });
  }

  // Ticks show at once. The server saves in the background; a failed save undoes only that tick.
  async function toggle(index: number) {
    const target = topics[index];
    if (!target) return;
    const nextKept = !target.kept;
    setError(null);
    setList((current) => withTopicKept(current, index, nextKept));
    pendingTicks.current += 1;
    const result = await toggleParetoTopicAction(list.id, index).catch((): ActionResult<ParetoList> => ({ ok: false, error: NETWORK_ERROR }));
    pendingTicks.current -= 1;
    if (!result.ok) {
      setList((current) => withTopicKept(current, index, !nextKept));
      setError(result.error);
      toast.error(TICK_ERROR);
      return;
    }
    // Take the server's copy only when no other tick is still saving, so a later tick is not hidden.
    if (pendingTicks.current === 0) setList(result.data);
  }

  function remove() {
    startDelete(async () => {
      const result = await deleteParetoListAction(list.id).catch(() => null);
      if (!result?.ok) {
        setError(result?.error ?? NETWORK_ERROR);
        return;
      }
      toast.success("Topic list deleted.");
      router.push("/learn/pareto-topics");
    });
  }

  return (
    <div className="mx-auto w-full max-w-3xl space-y-6">
      <div className="flex items-center justify-between gap-3">
        <Link href="/learn/pareto-topics" className={cn(buttonVariants({ variant: "ghost" }), "-ml-3 h-11 sm:h-11 md:h-8")}>
          <ArrowLeft className="size-4" />
          All topic lists
        </Link>
        <div className="flex items-center gap-1">
          {editing ? null : (
            <Button ref={editButtonRef} variant="outline" size="sm" className="h-11 sm:h-11 md:h-8" onClick={openEdit}>
              <Pencil className="size-4" />
              Edit details
            </Button>
          )}
          <Button
            variant="ghost"
            size="icon"
            className="size-11 md:size-8"
            aria-label={`Delete ${list.form.field}`}
            disabled={deleting}
            onClick={() => setConfirmOpen(true)}
          >
            <Trash2 className="size-4 text-destructive" />
          </Button>
        </div>
      </div>

      <div className="min-w-0 space-y-1">
        <h1 className="break-words text-xl font-semibold sm:text-2xl">{list.form.field}</h1>
        <p className="text-sm text-muted-foreground">{formSummary(list.form)}</p>
      </div>

      {editing ? (
        <ParetoEditForm
          initial={list.form}
          keptCount={kept}
          pending={saving}
          error={error}
          onCancel={closeEdit}
          onSave={saveDetails}
        />
      ) : null}

      {coverage !== null ? (
        <Card className="top-[var(--navbar-height,4rem)] z-20 gap-3 bg-card/95 p-4 backdrop-blur md:sticky">
          <div className="space-y-1">
            <p className="text-base font-semibold" aria-live="polite">
              {keptCoverage !== null
                ? `Kept topics cover about ${keptCoverage}% of the day-to-day work`
                : kept > 0
                  ? `${kept} kept ${kept === 1 ? "topic" : "topics"}`
                  : "Tick the topics you will learn to see how much of the work they cover"}
            </p>
            <p className="text-xs text-muted-foreground">
              All {topics.length} {topics.length === 1 ? "topic" : "topics"} together: about {coverage}%. These are rough estimates that overlap.
            </p>
          </div>
          <CoverageBar topics={topics} />
          {firstKept ? (
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border/60 pt-3">
              <p className="min-w-0 break-words text-sm">
                Next: <span className="font-medium">{firstKept.title}</span>
              </p>
              <Link
                href={dailyHref(firstKept.title)}
                aria-label={`Study daily: ${firstKept.title}`}
                className={cn(buttonVariants({ size: "sm" }), "h-11 sm:h-11 md:h-8")}
              >
                Study daily
              </Link>
            </div>
          ) : null}
        </Card>
      ) : null}

      {kept > 0 ? (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="flex items-center gap-1 text-xs text-muted-foreground">
            <Check className="size-3.5 text-primary" />
            {kept} kept
          </p>
          <KeptExport list={list} />
        </div>
      ) : null}

      {topics.length === 0 ? (
        <Card className="items-center gap-2 p-8 text-center">
          <p className="font-semibold">No topics returned</p>
          <p className="text-sm text-muted-foreground">Make the field more specific, then try again.</p>
        </Card>
      ) : (
        <div className="space-y-3">
          <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">AI-generated · check before you keep</p>
          {topics.map((topic, index) => (
            <TopicCard key={`${topic.title}-${index}`} topic={topic} disabled={editing} onToggle={() => void toggle(index)} />
          ))}
        </div>
      )}

      {list.result.skipForNow.length > 0 ? (
        <Collapsible>
          <Card className="p-4">
            <CollapsibleTrigger className="flex min-h-11 w-full scroll-mb-28 items-center justify-between rounded text-left outline-none focus-visible:ring-2 focus-visible:ring-ring md:scroll-mb-0">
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
        <Card className="gap-3 border-primary/40 p-4">
          <h2 className="flex items-center gap-2 font-semibold">
            <Lightbulb className="size-4 text-primary" />
            Coach note
          </h2>
          <div className="text-base leading-relaxed">
            <MarkdownContent content={list.result.coachNote.trim()} listen={false} />
          </div>
          <div className="flex justify-end">
            <CopyButton text={list.result.coachNote} label="Copy coach note" />
          </div>
        </Card>
      ) : null}

      {error && !editing ? (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      ) : null}

      <p className="text-xs text-muted-foreground">
        Find more sends this list&apos;s field, goal, level and instructions to the AI model in your settings.
      </p>
      <p role="status" className={finding ? "text-sm text-muted-foreground" : "sr-only"}>
        {finding ? "Finding more topics. This can take a minute." : ""}
      </p>

      <div className="sticky bottom-0 z-10 -mx-1 border-t border-border/60 bg-background/95 px-1 pb-[max(0.5rem,env(safe-area-inset-bottom))] pt-2 backdrop-blur md:static md:border-0 md:bg-transparent md:p-0 md:backdrop-blur-none">
        <Button className="h-11 w-full sm:h-11 md:h-8" onClick={findMore} disabled={finding || editing}>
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
            <AlertDialogCancel className="max-md:h-11">Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={remove} className="bg-destructive text-destructive-foreground hover:bg-destructive/90 max-md:h-11">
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
          className="-m-2 flex size-11 shrink-0 scroll-mb-28 items-center justify-center rounded-full outline-none focus-visible:ring-2 focus-visible:ring-ring md:scroll-mb-0"
        >
          {topic.kept ? (
            <CircleCheck className="size-6 text-primary" />
          ) : (
            <Circle className="size-6 text-muted-foreground" />
          )}
        </button>
        <div className="min-w-0 flex-1 space-y-2">
          <h2 className="break-words text-lg font-semibold">{topic.title}</h2>
          {topic.workShare !== null ? (
            <Badge variant="outline" className="gap-1">
              <Percent className="size-3" />
              About {topic.workShare}% of work
            </Badge>
          ) : null}
        </div>
      </div>

      {why !== "" ? (
        <div className="text-base">
          <MarkdownContent content={why} listen={false} />
        </div>
      ) : null}

      <div className="flex flex-wrap items-center justify-between gap-2">
        <TopicHandoffs topic={topic.title} targets={["breakDown", "daily"]} />
        <CopyButton text={copyText} label={`Copy ${name}`} />
      </div>

      {topic.keyIdeas.length > 0 ? (
        <Collapsible>
          <CollapsibleTrigger className="flex min-h-11 w-full scroll-mb-28 items-center justify-between rounded text-left text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring md:scroll-mb-0">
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
          <div className="min-w-0 flex-1">
            <MarkdownContent content={item} listen={false} />
          </div>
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
    <Button variant="outline" size="sm" className="h-11 sm:h-11 max-sm:size-11 max-sm:px-0 md:h-7" aria-label={label} onClick={copy}>
      <Copy className="size-4" />
      <span className="max-sm:sr-only">Copy</span>
    </Button>
  );
}
