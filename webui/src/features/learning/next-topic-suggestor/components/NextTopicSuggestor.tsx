"use client";
// src/features/learning/next-topic-suggestor/components/NextTopicSuggestor.tsx
/**
 * Next Topic Suggestor. The form comes first. Once topics are back, the checklist shows, with the
 * kept count, Copy, and Find more. The form and the last result stay in this browser.
 */
import { useState, useTransition, type FormEvent } from "react";
import { toast } from "sonner";
import { Check, Copy, Pencil, Route, RotateCcw, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { OptionalFields } from "@/features/learning/explainer/components/OptionalFields";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import { suggestNextTopicsAction } from "../actions";
import { useLocalDraft } from "../hooks/useLocalDraft";
import { DEFAULT_NEXT_TOPIC_DRAFT, normalizeNextTopicDraft, type NextTopicDraft } from "../lib/draft";
import { keptCount } from "../lib/kept";
import { mergeTopicBatch, toggleTopicKept } from "../lib/result";
import { LIMITS, NEXT_TOPIC_DRAFT_KEY, TOPIC_LEVELS } from "../options";
import type { NextTopicFormValues, TopicLevel } from "../types";

const NO_TOPICS = "No topic recommendations returned. Try again.";

export function NextTopicSuggestor() {
  const [draft, setDraft] = useLocalDraft<NextTopicDraft>(NEXT_TOPIC_DRAFT_KEY, DEFAULT_NEXT_TOPIC_DRAFT, normalizeNextTopicDraft);
  const { form, result } = draft;
  const topics = result?.recommendations ?? [];
  const [editing, setEditing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const showResult = topics.length > 0 && !editing;
  const notice = result && topics.length === 0 ? NO_TOPICS : null;
  const message = error ?? notice;
  const kept = keptCount(topics);

  function update<K extends keyof NextTopicFormValues>(key: K, value: NextTopicFormValues[K]) {
    setDraft((prev) => ({ ...prev, form: { ...prev.form, [key]: value } }));
  }

  function suggest() {
    setError(null);
    startTransition(async () => {
      const next = await suggestNextTopicsAction(form);
      if (!next.ok) {
        setError(next.error);
        return;
      }
      setDraft((prev) => ({ ...prev, result: mergeTopicBatch(prev.result, next.data) }));
      setEditing(false);
    });
  }

  function toggleKept(index: number) {
    setDraft((prev) => (prev.result ? { ...prev, result: toggleTopicKept(prev.result, index) } : prev));
  }

  function reset() {
    setDraft(DEFAULT_NEXT_TOPIC_DRAFT);
    setError(null);
    setEditing(false);
  }

  async function copy(text: string) {
    try {
      await navigator.clipboard.writeText(text);
      toast.success("Copied to clipboard.");
    } catch {
      toast.error("Could not copy. Select the text and copy it manually.");
    }
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    suggest();
  }

  const plain = topics.map((item) => (item.reason ? `${item.topicName}: ${item.reason}` : item.topicName)).join("\n");

  return (
    <div className="mx-auto w-full max-w-2xl space-y-6">
      <div className="flex items-center justify-end gap-1">
        {showResult ? (
          <Button variant="outline" size="icon" className="size-11 sm:size-8" aria-label="Edit form" onClick={() => setEditing(true)}>
            <Pencil className="size-4" />
          </Button>
        ) : null}
        <Button variant="ghost" size="icon" className="size-11 sm:size-8" aria-label="Reset form and results" onClick={reset}>
          <RotateCcw className="size-4" />
        </Button>
      </div>

      {showResult ? (
        <section className="space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="flex items-center gap-2 text-base font-semibold">
              <Route className="size-4 text-muted-foreground" />
              Suggested topics
            </h2>
            <Button variant="outline" size="sm" className="h-11 max-sm:size-11 max-sm:px-0 sm:h-7" onClick={() => copy(plain)}>
              <Copy className="size-4" />
              <span className="max-sm:sr-only">Copy topics</span>
            </Button>
          </div>

          {kept > 0 ? (
            <p className="flex items-center gap-1 text-xs text-muted-foreground">
              <Check className="size-3.5 text-primary" />
              {kept} kept
            </p>
          ) : null}

          <div className="overflow-hidden rounded-lg border bg-card">
            {topics.map((item, index) => (
              <button
                key={`${item.topicName}-${index}`}
                type="button"
                role="checkbox"
                aria-checked={item.kept}
                aria-label={`Keep ${item.topicName}`}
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
                  <span className="block font-semibold">{item.topicName}</span>
                  {item.reason !== "" ? <span className="block text-sm text-muted-foreground">{item.reason}</span> : null}
                </span>
              </button>
            ))}
          </div>

          <div className="sticky bottom-0 z-10 -mx-1 space-y-2 border-t border-border/60 bg-background/95 px-1 pb-[max(0.5rem,env(safe-area-inset-bottom))] pt-3 backdrop-blur">
            {error ? (
              <p role="alert" className="text-sm text-destructive">
                {error}
              </p>
            ) : null}
            <Button className="h-11 w-full sm:h-9" onClick={suggest} disabled={pending}>
              <Sparkles className="size-4" />
              {pending ? "Finding next topics…" : "Find more"}
            </Button>
          </div>
        </section>
      ) : (
        <form onSubmit={submit} className="space-y-6">
          <div className="space-y-4 rounded-lg border bg-card p-4">
            <div className="space-y-2">
              <Label htmlFor="nts-broad">Broader topic</Label>
              <Input
                className="h-11 sm:h-8"
                id="nts-broad"
                placeholder="e.g. Cybersecurity"
                value={form.broaderTopic}
                maxLength={LIMITS.broaderTopic}
                disabled={pending}
                onChange={(event) => update("broaderTopic", event.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="nts-interest">Specific interest (optional)</Label>
              <Input
                className="h-11 sm:h-8"
                id="nts-interest"
                placeholder="e.g. Web application security"
                value={form.specificInterest}
                maxLength={LIMITS.specificInterest}
                disabled={pending}
                onChange={(event) => update("specificInterest", event.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label>Topic level</Label>
              <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Topic level">
                {TOPIC_LEVELS.map((level) => (
                  <Button
                    key={level}
                    type="button"
                    role="radio"
                    aria-checked={form.topicLevel === level}
                    variant={form.topicLevel === level ? "default" : "outline"}
                    size="sm"
                    className="h-11 sm:h-7"
                    disabled={pending}
                    onClick={() => update("topicLevel", level as TopicLevel)}
                  >
                    {level}
                  </Button>
                ))}
              </div>
            </div>
          </div>

          <div className="space-y-4 rounded-lg border bg-card p-4">
            <div className="space-y-2">
              <Label htmlFor="nts-known">What you already know</Label>
              <Textarea
                id="nts-known"
                placeholder="e.g. Flask routing and SQL basics"
                value={form.learnedBefore}
                maxLength={LIMITS.learnedBefore}
                disabled={pending}
                rows={3}
                onChange={(event) => update("learnedBefore", event.target.value)}
              />
            </div>
            <OptionalFields>
              <div className="space-y-2">
                <Label htmlFor="nts-skip">Topics to skip (optional)</Label>
                <Textarea
                  id="nts-skip"
                  placeholder="One per line"
                  value={form.previousSuggestions}
                  maxLength={LIMITS.previousSuggestions}
                  disabled={pending}
                  rows={3}
                  onChange={(event) => update("previousSuggestions", event.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="nts-other">Other requests (optional)</Label>
                <Textarea
                  id="nts-other"
                  placeholder="Constraints or requests…"
                  value={form.customUserInput}
                  maxLength={LIMITS.customUserInput}
                  disabled={pending}
                  rows={3}
                  onChange={(event) => update("customUserInput", event.target.value)}
                />
              </div>
            </OptionalFields>
          </div>

          <div className="sticky bottom-0 z-10 -mx-1 space-y-2 border-t border-border/60 bg-background/95 px-1 pb-[max(0.5rem,env(safe-area-inset-bottom))] pt-3 backdrop-blur">
            {message ? (
              <p role="alert" className="text-sm text-destructive">
                {message}
              </p>
            ) : null}
            <Button type="submit" className="h-11 w-full sm:h-9" disabled={pending}>
              <Sparkles className="size-4" />
              {pending ? "Finding next topics…" : "Suggest next topics"}
            </Button>
          </div>
        </form>
      )}
    </div>
  );
}
