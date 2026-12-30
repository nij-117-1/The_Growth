"use client";
// src/features/learning/topic-suggestions/components/TopicSuggestionsList.tsx
/**
 * Topic Suggestions home: the saved topic list. Tick a topic to mark it done, edit its reason,
 * or remove it. Sort and search only change how the list is shown.
 */
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { Check, ListChecks, Pencil, Search, Trash2 } from "lucide-react";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useMasterSubjects } from "@/features/master-subject/hooks/use-master-subjects";
import { cn } from "@/lib/utils";
import { clearDoneAction, editTopicReasonAction, loadTopicsAction, removeTopicAction, toggleTopicAction } from "../actions";
import { TOPIC_LIMITS } from "../options";
import { nextUp, topicProgress } from "../lib/next";
import type { ActionResult, SavedTopic } from "../types";
import { GenerateTopicsView } from "./GenerateTopicsView";
import { TopicHandoffs } from "./TopicHandoffs";
import { UpNextCard } from "./UpNextCard";

const NETWORK_ERROR = "Could not reach the server. Try again.";

type SortOrder = "newest" | "oldest" | "az";

const SORT_LABELS: Record<SortOrder, string> = {
  newest: "Newest first",
  oldest: "Oldest first",
  az: "A to Z",
};

/** Sorts a copy of the list. ISO dates sort as text. A topic with no date counts as oldest. */
function sortTopics(topics: SavedTopic[], order: SortOrder): SavedTopic[] {
  const copy = [...topics];
  if (order === "az") return copy.sort((a, b) => a.topicName.localeCompare(b.topicName));
  const direction = order === "newest" ? -1 : 1;
  return copy.sort((a, b) => direction * a.addedAt.localeCompare(b.addedAt));
}

export function TopicSuggestionsList({ initialTopics }: { initialTopics: SavedTopic[] }) {
  const { activeId, loaded: subjectsLoaded } = useMasterSubjects();
  const [topics, setTopics] = useState<SavedTopic[]>(initialTopics);
  const [sortOrder, setSortOrder] = useState<SortOrder>("newest");
  const [query, setQuery] = useState("");
  const [editing, setEditing] = useState<{ id: string; draft: string } | null>(null);
  const [pendingRemove, setPendingRemove] = useState<SavedTopic | null>(null);
  const [pendingClearDone, setPendingClearDone] = useState(false);
  const [clearing, setClearing] = useState(false);
  const [busyIds, setBusyIds] = useState<ReadonlySet<string>>(() => new Set());
  // Errors also show here, next to the list, because a toast can be missed.
  const [listError, setListError] = useState<string | null>(null);
  // Each change gets a number. Only the newest response is shown, so an older reply cannot overwrite a newer list.
  const latest = useRef(0);
  // The subject the list was last loaded for. The server rendered the first list, so it is not fetched again.
  const loadedFor = useRef<string | null | undefined>(undefined);

  const progress = topicProgress(topics);
  const doneCount = progress.done;
  const upNext = nextUp(topics);
  const noSubject = subjectsLoaded && activeId === null;

  const visible = useMemo(() => {
    const needle = query.trim().toLowerCase();
    const matching = needle ? topics.filter((topic) => topic.topicName.toLowerCase().includes(needle)) : topics;
    return sortTopics(matching, sortOrder);
  }, [topics, query, sortOrder]);

  useEffect(() => {
    if (!subjectsLoaded) return;
    if (loadedFor.current === undefined) {
      loadedFor.current = activeId;
      return;
    }
    if (loadedFor.current === activeId) return;
    loadedFor.current = activeId;
    let active = true;
    const seq = ++latest.current;
    void loadTopicsAction().then((result) => {
      if (!active || seq !== latest.current) return;
      if (result.ok) {
        setTopics(result.data);
        setListError(null);
      } else {
        toast.error(result.error);
        setListError(result.error);
      }
    });
    return () => {
      active = false;
    };
  }, [activeId, subjectsLoaded]);

  function setRowBusy(id: string, busy: boolean) {
    setBusyIds((prev) => {
      const next = new Set(prev);
      if (busy) next.add(id);
      else next.delete(id);
      return next;
    });
  }

  /** Runs one change for one row. Only that row is disabled while it runs. Returns true on success. */
  async function changeRow(id: string, run: () => Promise<ActionResult<SavedTopic[]>>): Promise<boolean> {
    setRowBusy(id, true);
    const seq = ++latest.current;
    try {
      const result = await run().catch((): ActionResult<SavedTopic[]> => ({ ok: false, error: NETWORK_ERROR }));
      if (!result.ok) {
        toast.error(result.error);
        setListError(result.error);
        return false;
      }
      setListError(null);
      if (seq === latest.current) setTopics(result.data);
      return true;
    } finally {
      setRowBusy(id, false);
    }
  }

  function toggle(id: string) {
    void changeRow(id, () => toggleTopicAction(id));
  }

  function startEdit(topic: SavedTopic) {
    setEditing({ id: topic.id, draft: topic.reason });
  }

  async function saveReason(topic: SavedTopic) {
    if (!editing || editing.id !== topic.id) return;
    const draft = editing.draft.trim();
    if (draft === topic.reason.trim()) {
      setEditing(null);
      return;
    }
    const ok = await changeRow(topic.id, () => editTopicReasonAction(topic.id, draft));
    if (ok) setEditing(null);
  }

  function confirmRemove() {
    const target = pendingRemove;
    setPendingRemove(null);
    if (!target) return;
    void changeRow(target.id, () => removeTopicAction(target.id));
  }

  async function confirmClearDone() {
    setPendingClearDone(false);
    setClearing(true);
    const seq = ++latest.current;
    try {
      const result = await clearDoneAction().catch((): ActionResult<SavedTopic[]> => ({ ok: false, error: NETWORK_ERROR }));
      if (!result.ok) {
        toast.error(result.error);
        setListError(result.error);
        return;
      }
      setListError(null);
      if (seq === latest.current) setTopics(result.data);
    } finally {
      setClearing(false);
    }
  }

  const listEmptyForQuery = visible.length === 0 && query.trim() !== "";

  return (
    <div className="space-y-6">
      {/* The next step leads when there is a list; the suggest form follows it. */}
      {noSubject || !upNext ? null : (
        <UpNextCard topic={upNext} remaining={progress.total - progress.done} busy={busyIds.has(upNext.id)} onDone={() => toggle(upNext.id)} />
      )}
      {noSubject ? null : (
        <GenerateTopicsView
          onAdded={(next) => {
            latest.current += 1;
            setTopics(next);
          }}
        />
      )}
      {listError ? (
        <p role="alert" className="text-sm text-destructive">
          {listError}
        </p>
      ) : null}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="flex items-center gap-2 text-base font-semibold">
          <ListChecks className="size-4 text-muted-foreground" />
          My topic list
        </h2>
        <div className="flex flex-wrap items-center gap-3">
          {!noSubject && topics.length > 0 ? (
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <span>
                {doneCount} of {topics.length} done
              </span>
              <span
                role="progressbar"
                aria-label="Topics done"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={progress.percent}
                aria-valuetext={`${doneCount} of ${topics.length} done`}
                className="h-2 w-24 overflow-hidden rounded-full bg-muted"
              >
                <span className="block h-full bg-primary transition-[width] motion-reduce:transition-none" style={{ width: `${progress.percent}%` }} />
              </span>
            </div>
          ) : null}
          {!noSubject && doneCount > 0 ? (
            <Button
              variant="outline"
              className="h-11 sm:h-11 md:h-8"
              disabled={clearing}
              onClick={() => setPendingClearDone(true)}
            >
              Clear done
            </Button>
          ) : null}
        </div>
      </div>

      {noSubject ? (
        <Card className="items-center gap-2 p-8 text-center">
          <p className="font-semibold">Pick a master subject first</p>
          <p className="text-sm text-muted-foreground">Each master subject keeps its own topic list. Choose one on the Learn page to start.</p>
          <Link href="/learn" className={cn(buttonVariants({ variant: "outline" }), "mt-2 h-11 sm:h-11 md:h-8")}>
            Go to Learning
          </Link>
        </Card>
      ) : topics.length === 0 ? (
        <Card className="items-center gap-2 p-8 text-center">
          <ListChecks className="size-8 text-muted-foreground" />
          <p className="font-semibold">Your list is empty</p>
          <p className="text-sm text-muted-foreground">
            Suggest topics above, then tap Add on the ones you want. For example, a subject like &quot;Cybersecurity&quot; can give &quot;Web application security&quot; and &quot;Phishing defence&quot;.
          </p>
        </Card>
      ) : (
        <div className="space-y-3">
          {upNext ? null : (
            <p role="status" className="rounded-lg border border-dashed p-4 text-center text-sm text-muted-foreground">
              Every topic is ticked. Clear done to tidy the list, or suggest more above.
            </p>
          )}
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <div className="relative min-w-0 flex-1">
              <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search topics"
                aria-label="Search topics"
                className="h-11 pl-9 sm:h-11 md:h-8"
              />
            </div>
            <label className="flex items-center gap-2 text-xs text-muted-foreground max-md:text-sm">
              Sort
              <select
                value={sortOrder}
                onChange={(event) => setSortOrder(event.target.value as SortOrder)}
                className="h-11 sm:h-11 rounded-md border border-input bg-background px-2 text-sm text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring max-md:flex-1 max-md:text-base md:h-8"
              >
                {(Object.keys(SORT_LABELS) as SortOrder[]).map((order) => (
                  <option key={order} value={order}>
                    {SORT_LABELS[order]}
                  </option>
                ))}
              </select>
            </label>
          </div>

          {listEmptyForQuery ? (
            <p className="py-6 text-center text-sm text-muted-foreground" role="status">
              No topics match &quot;{query.trim()}&quot;.
            </p>
          ) : null}

          <div className="space-y-2">
            {visible.map((topic) => {
              const busy = busyIds.has(topic.id);
              if (editing?.id === topic.id) {
                const unchanged = editing.draft.trim() === topic.reason.trim();
                return (
                  <div key={topic.id} className="space-y-3 rounded-lg border bg-card p-4">
                    <p className="font-semibold">{topic.topicName}</p>
                    <Textarea
                      value={editing.draft}
                      maxLength={TOPIC_LIMITS.reason}
                      onChange={(event) => setEditing({ id: topic.id, draft: event.target.value })}
                      aria-label={`Reason for ${topic.topicName}`}
                      placeholder="Why this topic?"
                      disabled={busy}
                      rows={3}
                    />
                    <div className="flex justify-end gap-2">
                      <Button variant="outline" className="h-11 sm:h-11 md:h-8" disabled={busy} onClick={() => setEditing(null)}>
                        Cancel
                      </Button>
                      <Button className="h-11 sm:h-11 md:h-8" disabled={busy || unchanged} onClick={() => void saveReason(topic)}>
                        {busy ? "Saving..." : "Save reason"}
                      </Button>
                    </div>
                  </div>
                );
              }
              return (
                <div key={topic.id} className="overflow-hidden rounded-lg border bg-card">
                  <div className="flex min-h-14 items-center">
                  <button
                    type="button"
                    role="checkbox"
                    aria-checked={topic.done}
                    aria-label={`Mark topic ${topic.topicName} done`}
                    disabled={busy}
                    onClick={() => toggle(topic.id)}
                    className="flex min-h-14 min-w-0 flex-1 items-center gap-3 px-4 py-3 text-left outline-none hover:bg-muted/60 focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-60"
                  >
                    <span
                      className={cn(
                        "flex size-5 shrink-0 items-center justify-center rounded border",
                        topic.done ? "border-primary bg-primary text-primary-foreground" : "border-border",
                      )}
                    >
                      {topic.done ? <Check className="size-3.5" /> : null}
                    </span>
                    <span className="min-w-0 flex-1 space-y-0.5">
                      <span
                        className={cn(
                          "line-clamp-2 block font-semibold",
                          topic.done && "text-muted-foreground line-through",
                        )}
                      >
                        {topic.topicName}
                      </span>
                      {topic.reason.trim() !== "" ? (
                        <span className="line-clamp-2 block text-xs text-muted-foreground">{topic.reason}</span>
                      ) : null}
                    </span>
                  </button>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="size-11 shrink-0 md:size-8"
                    aria-label={`Edit reason for ${topic.topicName}`}
                    disabled={busy}
                    onClick={() => startEdit(topic)}
                  >
                    <Pencil className="size-4 text-muted-foreground" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="mx-1 size-11 shrink-0 md:size-8"
                    aria-label={`Remove topic ${topic.topicName}`}
                    disabled={busy}
                    onClick={() => setPendingRemove(topic)}
                  >
                    <Trash2 className="size-4 text-muted-foreground" />
                  </Button>
                  </div>
                  {topic.done ? null : (
                    <div className="px-2 pb-1 sm:pl-10">
                      <TopicHandoffs topic={topic.topicName} />
                    </div>
                  )}
                </div>
              );
            })}
          </div>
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
            <AlertDialogCancel className="max-md:h-11">Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={confirmRemove} className="bg-destructive text-destructive-foreground hover:bg-destructive/90 max-md:h-11">
              Remove
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={pendingClearDone} onOpenChange={(open) => !open && setPendingClearDone(false)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Clear done topics?</AlertDialogTitle>
            <AlertDialogDescription>
              {`${doneCount} ticked ${doneCount === 1 ? "topic" : "topics"} will be removed from your list. Unticked topics stay.`}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="max-md:h-11">Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={() => void confirmClearDone()} className="bg-destructive text-destructive-foreground hover:bg-destructive/90 max-md:h-11">
              Clear done
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
