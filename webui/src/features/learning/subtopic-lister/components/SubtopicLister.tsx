"use client";
// src/features/learning/subtopic-lister/components/SubtopicLister.tsx
/**
 * Subtopic Lister. The form comes first, with the topics finished in your roadmaps shown below it.
 * Once subtopics are back, they show as a checklist with Copy and Find more. Kept items stay when
 * more are found. The form and the last result stay in this browser.
 */
import { useCallback, useEffect, useRef, useState, useTransition, type FormEvent } from "react";
import { useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { BookOpen, Check, Copy, ListTree, Plus, RotateCcw, Sparkles, X } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ListenButton, VoiceInput, VoiceTextarea } from "@/features/voice";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { OptionalFields } from "@/features/learning/explainer/components/OptionalFields";
import { ExplainerPageShell } from "@/features/learning/explainer/components/ExplainerPageShell";
import { cn } from "@/lib/utils";
import { useMasterSubjects } from "@/features/master-subject/hooks/use-master-subjects";
import { keepTopicsAction } from "@/features/learning/topic-suggestions/actions";
import { TopicHandoffs } from "@/features/learning/topic-suggestions/components/TopicHandoffs";
import { describeAppend } from "@/features/learning/topic-suggestions/lib/topics";
import { listLearnedAction, suggestSubtopicsAction } from "../actions";
import { useLocalDraft } from "../hooks/useLocalDraft";
import { DEFAULT_SUBTOPIC_DRAFT, normalizeSubtopicDraft, type SubtopicDraft } from "../lib/draft";
import { keptCount } from "../lib/kept";
import type { LearnedTopic, SubtopicFormValues, SubtopicLevel } from "../types";
import { countNewSubtopics, mergeSubtopicBatch, toggleSubtopicKept } from "../lib/result";
import { CANCELLED, untilAborted } from "../lib/abort";
import { INSTRUCTIONS_MAX, isSubtopicLevel, SUBTOPIC_DRAFT_KEY, SUBTOPIC_LEVELS, TOPIC_MAX } from "../options";

const NO_NEW_MESSAGE = "No new subtopics for this topic. Try changing the topic or the roadmap items.";
const EMPTY_INPUT_HINT =
  'Type a topic, like "Machine learning", or tick off something in your roadmaps, to get suggestions.';

/** Stops waiting for the in-flight request. The server call itself is not aborted. */
function CancelButton({ onCancel }: { onCancel: () => void }) {
  return (
    <Button type="button" variant="outline" className="h-11 w-full sm:h-11 md:h-9 sm:w-auto" onClick={onCancel}>
      <X className="size-4" />
      Cancel
    </Button>
  );
}

export function SubtopicLister({ learned: initialLearned }: { learned: LearnedTopic[] }) {
  // A topic passed by another tool fills the field, over the saved draft.
  const incoming = (useSearchParams().get("topic") ?? "").slice(0, TOPIC_MAX);
  const restore = useCallback(
    (raw: unknown): SubtopicDraft => {
      const saved = normalizeSubtopicDraft(raw);
      return incoming ? { ...saved, form: { ...saved.form, topic: incoming } } : saved;
    },
    [incoming],
  );
  const [draft, setDraft] = useLocalDraft<SubtopicDraft>(SUBTOPIC_DRAFT_KEY, DEFAULT_SUBTOPIC_DRAFT, restore);
  const [adding, startAdd] = useTransition();
  const { form, result } = draft;
  const [learned, setLearned] = useState<LearnedTopic[]>(initialLearned);
  const { activeId, loaded } = useMasterSubjects();

  // Reload the finished topics when the master subject changes.
  useEffect(() => {
    if (!loaded) return;
    let cancelled = false;
    listLearnedAction()
      .then((topics) => {
        if (!cancelled) setLearned(topics);
      })
      .catch(() => {
        if (!cancelled) setLearned([]);
      });
    return () => {
      cancelled = true;
    };
  }, [loaded, activeId]);
  const subtopics = result?.subtopics ?? [];
  const [error, setError] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const controllerRef = useRef<AbortController | null>(null);
  const showResult = subtopics.length > 0;
  const kept = keptCount(subtopics);
  const hasTopic = draft.form.topic.trim() !== "";
  // A topic or at least one finished roadmap item is needed; otherwise there is nothing to build on.
  const canSuggest = hasTopic || learned.length > 0;

  function update<K extends keyof SubtopicFormValues>(key: K, value: SubtopicFormValues[K]) {
    setDraft((prev) => ({ ...prev, form: { ...prev.form, [key]: value } }));
  }

  function suggest() {
    if (!canSuggest) return;
    setError(null);
    setNotice(null);
    const controller = new AbortController();
    controllerRef.current = controller;
    const snapshot = { form, result };
    startTransition(async () => {
      const shown = (snapshot.result?.subtopics ?? []).map((item) => item.name).slice(0, 60);
      const next = await untilAborted(suggestSubtopicsAction(snapshot.form, shown), controller.signal).catch(() => ({
        ok: false as const,
        error: "Could not reach the server. Try again.",
      }));
      // Cancelled, or superseded by a newer run: drop this answer.
      if (controllerRef.current !== controller) return;
      controllerRef.current = null;
      if (next === CANCELLED) return;
      if (!next.ok) {
        setError(next.error);
        return;
      }
      if (countNewSubtopics(snapshot.result, next.data) === 0) {
        // Nothing new: keep the current result on screen exactly as it was.
        if (!snapshot.result || snapshot.result.subtopics.length === 0) {
          setError("No subtopics came back. Try a clearer topic.");
        } else {
          setNotice(NO_NEW_MESSAGE);
        }
        return;
      }
      setDraft((prev) => ({
        ...prev,
        result: mergeSubtopicBatch(prev.result, next.data),
        resultTopic: snapshot.form.topic.trim(),
      }));
    });
  }

  function cancel() {
    const controller = controllerRef.current;
    if (!controller) return;
    controllerRef.current = null;
    controller.abort();
    setNotice("Cancelled. Your current result is unchanged.");
  }

  function toggleKept(index: number) {
    setDraft((prev) => (prev.result ? { ...prev, result: toggleSubtopicKept(prev.result, index) } : prev));
  }

  function reset() {
    controllerRef.current?.abort();
    controllerRef.current = null;
    setDraft(DEFAULT_SUBTOPIC_DRAFT);
    setError(null);
    setNotice(null);
    setConfirmReset(false);
  }

  // Saves the ticked subtopics to the "What next?" list, so they are not only in this browser.
  function addToList() {
    const picks = subtopics.filter((item) => item.kept).map((item) => ({ topicName: item.name, reason: item.description }));
    setError(null);
    startAdd(async () => {
      const added = await keepTopicsAction(picks).catch(() => null);
      if (!added?.ok) {
        setError(added?.error ?? "Could not reach the server. Try again.");
        return;
      }
      toast.success(describeAppend(added.data.added, added.data.skipped));
    });
  }

  async function copy(text: string) {
    try {
      await navigator.clipboard.writeText(text);
      toast.success("Copied to clipboard.");
    } catch {
      // Shown inline as well as in the status line, so the failure is not only a toast.
      setNotice("Could not copy. Select the text and copy it manually.");
    }
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    suggest();
  }

  // When items are ticked, copy and read out only those; otherwise everything.
  const toCopy = kept > 0 ? subtopics.filter((item) => item.kept) : subtopics;
  const plain = toCopy
    .map((item) => {
      const description = item.description.trim();
      return description ? `${item.name}. ${description}` : item.name;
    })
    .join("\n");

  // Status line (cancel, no new items, copy failed). Shown on both the form and the result page.
  const noticeLine = notice ? (
    <p role="status" className="text-sm text-muted-foreground">
      {notice}
    </p>
  ) : null;

  const formPage = (
    <form onSubmit={submit} className="space-y-6">
      <Card className="gap-4 p-4">
        <div className="space-y-2">
          <Label htmlFor="sl-topic">Topic to break down (optional)</Label>
          <p id="sl-topic-hint" className="text-xs text-muted-foreground">
            Leave empty to continue from what you have finished in your roadmaps.
          </p>
          <VoiceInput
            className="h-11 sm:h-11 md:h-8"
            id="sl-topic"
            aria-describedby="sl-topic-hint"
            enterKeyHint="go"
            placeholder="e.g. Machine learning"
            value={form.topic}
            maxLength={TOPIC_MAX}
            disabled={pending}
            onChange={(event) => update("topic", event.target.value)}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="sl-level">Level</Label>
          <Select
            value={form.level}
            onValueChange={(value) => {
              if (isSubtopicLevel(value)) update("level", value as SubtopicLevel);
            }}
            disabled={pending}
          >
            <SelectTrigger id="sl-level" className="h-11 w-full sm:h-11 md:h-8">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {SUBTOPIC_LEVELS.map((level) => (
                <SelectItem key={level.value} value={level.value}>
                  {level.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <OptionalFields>
          <div className="space-y-2">
            <Label htmlFor="sl-known">What you know so far (optional)</Label>
            <VoiceTextarea
              id="sl-known"
              placeholder="e.g. I just finished loops. Or prefer examples over theory."
              value={form.instructions}
              maxLength={INSTRUCTIONS_MAX}
              disabled={pending}
              rows={3}
              onChange={(event) => update("instructions", event.target.value)}
            />
          </div>
        </OptionalFields>
      </Card>

      <Card className="gap-3 p-4">
        <h2 className="flex items-center gap-2 text-base font-semibold">
          <BookOpen className="size-4 text-muted-foreground" />
          Finished in your roadmaps
        </h2>
        {loaded && activeId === null ? (
          <p className="text-sm text-muted-foreground">Choose a master subject on the Learn page.</p>
        ) : learned.length === 0 ? (
          <p className="text-sm text-muted-foreground">Nothing is marked done yet. Tick items off in your roadmaps.</p>
        ) : (
          learned.map((topic) => (
            <div key={topic.subject} className="space-y-2">
              <p className="break-words font-semibold">{topic.subject}</p>
              <div className="flex flex-wrap gap-1.5">
                {topic.items.map((item, index) => (
                  <Badge
                    key={`${item}-${index}`}
                    variant="secondary"
                    className="h-auto max-w-full whitespace-normal break-words py-0.5 text-left"
                  >
                    {item}
                  </Badge>
                ))}
              </div>
            </div>
          ))
        )}
      </Card>

      {noticeLine}
      <p className="text-xs text-muted-foreground">
        Your topic, level, notes and finished items are sent to the AI model to suggest subtopics.
      </p>
      {!canSuggest && !pending ? (
        <p id="sl-empty-hint" className="text-sm text-muted-foreground">
          {EMPTY_INPUT_HINT}
        </p>
      ) : null}
      <div data-form-actions className="flex flex-col gap-2 sm:flex-row max-md:sticky max-md:bottom-0 max-md:z-10 max-md:-mx-1 max-md:border-t max-md:border-border/60 max-md:bg-background/95 max-md:px-1 max-md:pt-2 max-md:pb-[max(0.5rem,env(safe-area-inset-bottom))] max-md:backdrop-blur">
        {!showResult && error ? (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        ) : null}
        <Button
          type="submit"
          className="h-11 w-full sm:h-11 md:h-9"
          disabled={pending || !canSuggest}
          aria-describedby={!canSuggest ? "sl-empty-hint" : undefined}
        >
          <Sparkles className="size-4" />
          {pending ? "Finding subtopics…" : "Suggest subtopics"}
        </Button>
        {pending ? <CancelButton onCancel={cancel} /> : null}
      </div>
    </form>
  );

  // Above the list on desktop, in the bottom bar on phones, so it stays in reach while ticking.
  const keptRow = (
    <>
      <p className="flex items-center gap-1 text-xs text-muted-foreground">
        <Check className="size-3.5 text-primary" />
        {kept} kept
      </p>
      <Button variant="outline" className="h-11 sm:h-11 md:h-8" disabled={adding} onClick={addToList}>
        <Plus className="size-4" />
        {adding ? "Adding…" : "Add to my topic list"}
      </Button>
    </>
  );

  const resultPage = showResult ? (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="flex items-center gap-2 text-base font-semibold">
          <ListTree className="size-4 text-muted-foreground" />
          {draft.resultTopic ? `Subtopics of ${draft.resultTopic}` : "Next subtopics"}
        </h2>
        <div className="flex items-center gap-1">
          <ListenButton text={plain} label="subtopics" className="h-11 sm:h-11 md:h-8" />
          <Button variant="outline" size="sm" className="h-11 max-sm:size-11 max-sm:px-0 sm:h-11 md:h-7" onClick={() => copy(plain)}>
            <Copy className="size-4" />
            <span className="max-sm:sr-only">{kept > 0 ? "Copy kept" : "Copy all"}</span>
          </Button>
        </div>
      </div>

      {kept > 0 ? <div className="flex flex-wrap items-center justify-between gap-2 max-md:hidden">{keptRow}</div> : null}

      <div className="overflow-hidden rounded-lg border bg-card">
        {subtopics.map((item, index) => (
          <div key={`${item.name}-${index}`} className={cn(index > 0 && "border-t")}>
          <button
            type="button"
            role="checkbox"
            aria-checked={item.kept}
            aria-label={`Keep subtopic ${item.name}`}
            onClick={() => toggleKept(index)}
            className="flex min-h-14 w-full items-center gap-3 px-4 py-3 text-left outline-none hover:bg-muted/60 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
          >
            <span
              className={cn(
                "flex size-6 shrink-0 items-center justify-center rounded border",
                item.kept ? "border-primary bg-primary text-primary-foreground" : "border-border",
              )}
            >
              {item.kept ? <Check className="size-4" /> : null}
            </span>
            <span className="min-w-0 flex-1 space-y-1">
              <span className="block font-semibold break-words">{item.name}</span>
              {item.description.trim() !== "" ? (
                <span className="block text-sm break-words text-muted-foreground">{item.description.trim()}</span>
              ) : null}
            </span>
          </button>
          <div className="px-2 pb-1 sm:pl-11">
            <TopicHandoffs topic={item.name} targets={["breakDown", "daily"]} />
          </div>
          </div>
        ))}
      </div>

      <p className="text-xs text-muted-foreground">
        AI-generated. Ticked subtopics stay when you find more; unticked ones are replaced. Check before you rely on them.
      </p>
      {noticeLine}
      {error ? <p role="alert" className="text-sm text-destructive">{error}</p> : null}
      {!canSuggest && !pending ? <p className="text-sm text-muted-foreground">{EMPTY_INPUT_HINT}</p> : null}
      <div className="flex flex-col gap-2 md:flex-row max-md:sticky max-md:bottom-0 max-md:z-10 max-md:-mx-1 max-md:border-t max-md:border-border/60 max-md:bg-background/95 max-md:px-1 max-md:pt-2 max-md:pb-[max(0.5rem,env(safe-area-inset-bottom))] max-md:backdrop-blur">
        {kept > 0 ? <div className="flex items-center justify-between gap-2 md:hidden">{keptRow}</div> : null}
        <Button className="h-11 w-full sm:h-11 md:h-9" onClick={suggest} disabled={pending || !canSuggest}>
          <Sparkles className="size-4" />
          {pending ? "Finding subtopics…" : "Find more"}
        </Button>
        {pending ? <CancelButton onCancel={cancel} /> : null}
      </div>
    </section>
  ) : null;

  return (
    // Keyed so a topic handed in from the result page reopens the form (matters on phones).
    <ExplainerPageShell
      key={incoming}
      hideHeading
      title="Break down a topic"
      description="Turn one topic, or what you have finished, into the next pieces to study, in order."
      headerAction={
        <Button
          variant={confirmReset ? "destructive" : "ghost"}
          size={confirmReset ? "sm" : "icon"}
          className={confirmReset ? "h-11 sm:h-11 md:h-8" : "size-11 max-md:w-auto max-md:gap-1.5 max-md:px-3 md:size-8"}
          aria-label={confirmReset ? undefined : "Reset form and results"}
          onClick={() => (confirmReset ? reset() : setConfirmReset(true))}
          onBlur={() => setConfirmReset(false)}
          onKeyDown={(event) => {
            if (event.key === "Escape" && confirmReset) setConfirmReset(false);
          }}
        >
          <RotateCcw className="size-4" />
          {confirmReset ? "Reset form and results?" : <span className="md:hidden">Reset</span>}
        </Button>
      }
      busy={pending}
      busyLabel="Finding subtopics…"
      hasResult={showResult}
      form={formPage}
      result={resultPage}
    />
  );
}
