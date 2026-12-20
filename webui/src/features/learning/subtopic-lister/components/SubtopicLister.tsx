"use client";
// src/features/learning/subtopic-lister/components/SubtopicLister.tsx
/**
 * Subtopic Lister. The form comes first, with the topics finished in your roadmaps shown below it.
 * Once subtopics are back, they show as a checklist with Copy and Find more. Kept items stay when
 * more are found. The form and the last result stay in this browser.
 */
import { useEffect, useRef, useState, useTransition, type FormEvent } from "react";
import { toast } from "sonner";
import { BookOpen, Check, Copy, ListTree, RotateCcw, Sparkles, X } from "lucide-react";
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
    <Button type="button" variant="outline" className="h-11 w-full sm:h-9 sm:w-auto" onClick={onCancel}>
      <X className="size-4" />
      Cancel
    </Button>
  );
}

export function SubtopicLister({ learned: initialLearned }: { learned: LearnedTopic[] }) {
  const [draft, setDraft] = useLocalDraft<SubtopicDraft>(SUBTOPIC_DRAFT_KEY, DEFAULT_SUBTOPIC_DRAFT, normalizeSubtopicDraft);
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
      const next = await untilAborted(suggestSubtopicsAction(snapshot.form), controller.signal);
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
      setDraft((prev) => ({ ...prev, result: mergeSubtopicBatch(prev.result, next.data) }));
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
          <Label htmlFor="sl-topic">Topic you learned (optional)</Label>
          <p id="sl-topic-hint" className="text-xs text-muted-foreground">
            Leave empty to continue from what you have finished.
          </p>
          <VoiceInput
            className="h-11 sm:h-8"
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
            <SelectTrigger id="sl-level" className="h-11 w-full sm:h-8">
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
          <p className="text-sm text-muted-foreground">Choose a master subject on the Learning page.</p>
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

      {!showResult && error ? (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      ) : null}
      {noticeLine}
      <p className="text-xs text-muted-foreground">
        Your topic, level, notes and finished items are sent to the AI model to suggest subtopics.
      </p>
      {!canSuggest && !pending ? (
        <p id="sl-empty-hint" className="text-sm text-muted-foreground">
          {EMPTY_INPUT_HINT}
        </p>
      ) : null}
      <div className="flex flex-col gap-2 sm:flex-row">
        <Button
          type="submit"
          className="h-11 w-full sm:h-9"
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

  const resultPage = showResult ? (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="flex items-center gap-2 text-base font-semibold">
          <ListTree className="size-4 text-muted-foreground" />
          Next subtopics
        </h2>
        <div className="flex items-center gap-1">
          <ListenButton text={plain} label="subtopics" className="h-11 sm:h-8" />
          <Button variant="outline" size="sm" className="h-11 max-sm:size-11 max-sm:px-0 sm:h-7" onClick={() => copy(plain)}>
            <Copy className="size-4" />
            <span className="max-sm:sr-only">{kept > 0 ? "Copy kept" : "Copy all"}</span>
          </Button>
        </div>
      </div>

      {kept > 0 ? (
        <p className="flex items-center gap-1 text-xs text-muted-foreground">
          <Check className="size-3.5 text-primary" />
          {kept} kept
        </p>
      ) : null}

      <div className="overflow-hidden rounded-lg border bg-card">
        {subtopics.map((item, index) => (
          <button
            key={`${item.name}-${index}`}
            type="button"
            role="checkbox"
            aria-checked={item.kept}
            aria-label={`Keep subtopic ${item.name}`}
            onClick={() => toggleKept(index)}
            className={cn(
              "flex min-h-14 w-full items-center gap-3 px-4 py-3 text-left outline-none hover:bg-muted/60 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring",
              index > 0 && "border-t",
            )}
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
        ))}
      </div>

      <p className="text-xs text-muted-foreground">
        AI-generated. Ticked subtopics stay when you find more; unticked ones are replaced. Check before you rely on them.
      </p>
      {noticeLine}
      {error ? <p role="alert" className="text-sm text-destructive">{error}</p> : null}
      {!canSuggest && !pending ? <p className="text-sm text-muted-foreground">{EMPTY_INPUT_HINT}</p> : null}
      <div className="flex flex-col gap-2 sm:flex-row">
        <Button className="h-11 w-full sm:h-9" onClick={suggest} disabled={pending || !canSuggest}>
          <Sparkles className="size-4" />
          {pending ? "Finding subtopics…" : "Find more"}
        </Button>
        {pending ? <CancelButton onCancel={cancel} /> : null}
      </div>
    </section>
  ) : null;

  return (
    <ExplainerPageShell
      title="Subtopic Lister"
      description="Suggest your next subtopics from what you have learned."
      headerAction={
        <Button
          variant={confirmReset ? "destructive" : "ghost"}
          size={confirmReset ? "sm" : "icon"}
          className={confirmReset ? "h-11 sm:h-8" : "size-11 sm:size-8"}
          aria-label={confirmReset ? undefined : "Reset form and results"}
          onClick={() => (confirmReset ? reset() : setConfirmReset(true))}
          onBlur={() => setConfirmReset(false)}
          onKeyDown={(event) => {
            if (event.key === "Escape" && confirmReset) setConfirmReset(false);
          }}
        >
          <RotateCcw className="size-4" />
          {confirmReset ? "Reset form and results?" : null}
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
