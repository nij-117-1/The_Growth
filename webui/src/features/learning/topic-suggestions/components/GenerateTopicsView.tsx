"use client";
// src/features/learning/topic-suggestions/components/GenerateTopicsView.tsx
/**
 * The suggest panel above the saved list. One field is enough; the rest sits under More options.
 * Each suggestion is added to the list with one tap. The form and the open suggestions stay in this browser.
 */
import { useRef, useState, useTransition, type FormEvent } from "react";
import { toast } from "sonner";
import { Plus, Sparkles, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { LoadingState } from "@/features/common/components/states";
import { VoiceInput, VoiceTextarea } from "@/features/voice";
import { OptionalFields } from "@/features/learning/explainer/components/OptionalFields";
import { keepTopicsAction, suggestTopicsAction } from "../actions";
import { useLocalDraft } from "../hooks/useLocalDraft";
import { EXAMPLE_SUBJECTS, TOPIC_DRAFT_KEY, TOPIC_FORM_DEFAULTS, TOPIC_LEVELS, TOPIC_LIMITS } from "../options";
import { normalizeDraft } from "../lib/normalize";
import { describeAppend, keyOf } from "../lib/topics";
import type { SavedTopic, TopicCandidate, TopicFormValues, TopicLevel, TopicRecommendation } from "../types";

type Draft = { form: TopicFormValues; batch: TopicCandidate[] | null };

const DRAFT_DEFAULTS: Draft = { form: TOPIC_FORM_DEFAULTS, batch: null };
const NETWORK_ERROR = "Could not reach the server. Try again.";

export function GenerateTopicsView({ onAdded }: { onAdded: (topics: SavedTopic[]) => void }) {
  const [draft, setDraft] = useLocalDraft<Draft>(TOPIC_DRAFT_KEY, DRAFT_DEFAULTS, normalizeDraft);
  const { form } = draft;
  const batch = draft.batch ?? [];
  const [error, setError] = useState<string | null>(null);
  const [busy, startFind] = useTransition();
  const [adding, startAdd] = useTransition();
  // Set by a search, so only fresh suggestions (not a restored draft) are scrolled to.
  const scrollToBatch = useRef(false);

  function revealBatch(node: HTMLElement | null) {
    if (!node || !scrollToBatch.current) return;
    scrollToBatch.current = false;
    if (window.matchMedia("(max-width: 767.98px)").matches) node.scrollIntoView({ block: "start" });
  }

  function update<K extends keyof TopicFormValues>(key: K, value: TopicFormValues[K]) {
    setError(null);
    setDraft((prev) => ({ ...prev, form: { ...prev.form, [key]: value } }));
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    startFind(async () => {
      const result = await suggestTopicsAction(form, batch.map((topic) => topic.topicName)).catch(() => null);
      if (!result?.ok) {
        setError(result?.error ?? NETWORK_ERROR);
        return;
      }
      if (result.data.length === 0) {
        setError("No new topics came back. Try a narrower interest.");
        return;
      }
      scrollToBatch.current = true;
      setDraft((prev) => ({ ...prev, batch: result.data.map((topic) => ({ ...topic, kept: false })) }));
    });
  }

  function add(picks: TopicRecommendation[]) {
    setError(null);
    startAdd(async () => {
      const result = await keepTopicsAction(picks.map(({ topicName, reason }) => ({ topicName, reason }))).catch(() => null);
      if (!result?.ok) {
        setError(result?.error ?? NETWORK_ERROR);
        return;
      }
      const done = new Set(picks.map((topic) => keyOf(topic.topicName)));
      setDraft((prev) => {
        const rest = (prev.batch ?? []).filter((topic) => !done.has(keyOf(topic.topicName)));
        return { ...prev, batch: rest.length > 0 ? rest : null };
      });
      onAdded(result.data.topics);
      toast.success(describeAppend(result.data.added, result.data.skipped));
    });
  }

  return (
    <Card className="gap-4 p-4">
      <form onSubmit={submit} className="space-y-3">
        <div className="space-y-2">
          <Label htmlFor="ts-broad">What do you want to get better at?</Label>
          <div className="flex flex-col gap-2 sm:flex-row">
            <div className="min-w-0 flex-1">
              <VoiceInput
                className="h-11 sm:h-11 md:h-8"
                id="ts-broad"
                placeholder="e.g. Cybersecurity"
                value={form.broaderTopic}
                maxLength={TOPIC_LIMITS.broaderTopic}
                enterKeyHint="go"
                required
                disabled={busy}
                onChange={(event) => update("broaderTopic", event.target.value)}
              />
            </div>
            <Button type="submit" className="h-11 sm:h-11 md:h-9" disabled={busy}>
              <Sparkles className="size-4" />
              {busy ? "Finding topics…" : "Suggest topics"}
            </Button>
          </div>
          {form.broaderTopic.trim() === "" && batch.length === 0 && !busy ? (
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <span className="text-xs text-muted-foreground">Try an example:</span>
              {EXAMPLE_SUBJECTS.map((example) => (
                <Button
                  key={example}
                  type="button"
                  variant="outline"
                  size="sm"
                  className="h-11 rounded-full px-3 text-xs sm:h-11 md:h-7"
                  onClick={() => update("broaderTopic", example)}
                >
                  {example}
                </Button>
              ))}
            </div>
          ) : null}
        </div>

        <OptionalFields label="More options (sharper suggestions)">
          <div className="space-y-2">
            <Label htmlFor="ts-interest">Specific interest (optional)</Label>
            <VoiceInput
              className="h-11 sm:h-11 md:h-8"
              id="ts-interest"
              placeholder="e.g. Web application security"
              value={form.specificInterest}
              maxLength={TOPIC_LIMITS.specificInterest}
              disabled={busy}
              onChange={(event) => update("specificInterest", event.target.value)}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="ts-known">What you already know (optional)</Label>
            <VoiceTextarea
              id="ts-known"
              placeholder="e.g. Flask routing and SQL basics"
              value={form.learnedBefore}
              maxLength={TOPIC_LIMITS.learnedBefore}
              disabled={busy}
              rows={2}
              onChange={(event) => update("learnedBefore", event.target.value)}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="ts-level">Level</Label>
            <Select value={form.topicLevel} onValueChange={(value) => update("topicLevel", value as TopicLevel)} disabled={busy}>
              <SelectTrigger id="ts-level" className="h-11 w-full sm:h-11 md:h-8">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {TOPIC_LEVELS.map((level) => (
                  <SelectItem key={level} value={level}>
                    {level}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="ts-custom">Anything else? (optional)</Label>
            <VoiceTextarea
              id="ts-custom"
              placeholder="e.g. Focus on hands-on prevention techniques"
              value={form.customUserInput}
              maxLength={TOPIC_LIMITS.customUserInput}
              disabled={busy}
              rows={2}
              onChange={(event) => update("customUserInput", event.target.value)}
            />
          </div>
        </OptionalFields>
        <p className="text-xs text-muted-foreground">
          Your entries and the topic names already on your list are sent to the AI model, so it does not repeat them.
        </p>
      </form>

      {error ? (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      ) : null}
      {busy ? (
        <LoadingState label="Finding topics. Your entries are with the AI model, so this can take a moment." />
      ) : (
        <p role="status" className="sr-only">
          {batch.length > 0 ? `${batch.length} suggestions ready` : ""}
        </p>
      )}

      {batch.length > 0 ? (
        <section ref={revealBatch} aria-labelledby="ts-suggested" className="space-y-2 border-t pt-3 max-md:scroll-mt-36">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 id="ts-suggested" className="text-sm font-semibold">
              Suggested (AI-generated)
            </h2>
            <div className="flex gap-1">
              {batch.length > 1 ? (
                <Button variant="outline" className="h-11 sm:h-11 md:h-8" disabled={adding} onClick={() => add(batch)}>
                  Add all
                </Button>
              ) : null}
              <Button
                variant="ghost"
                size="icon"
                className="size-11 md:size-8"
                aria-label="Dismiss suggestions"
                disabled={adding}
                onClick={() => setDraft((prev) => ({ ...prev, batch: null }))}
              >
                <X className="size-4" />
              </Button>
            </div>
          </div>
          <ul className="space-y-2">
            {batch.map((topic, index) => (
              <li key={`${topic.topicName}-${index}`} className="flex items-start gap-3 rounded-lg border p-3">
                <div className="min-w-0 flex-1 space-y-1">
                  <p className="break-words font-semibold">{topic.topicName}</p>
                  {topic.reason ? <p className="break-words text-sm text-muted-foreground">{topic.reason}</p> : null}
                </div>
                <Button
                  variant="outline"
                  className="h-11 shrink-0 sm:h-11 md:h-8"
                  aria-label={`Add ${topic.topicName} to my list`}
                  disabled={adding}
                  onClick={() => add([topic])}
                >
                  <Plus className="size-4" />
                  Add
                </Button>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </Card>
  );
}
