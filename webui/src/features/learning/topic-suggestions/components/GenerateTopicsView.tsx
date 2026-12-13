"use client";
// src/features/learning/topic-suggestions/components/GenerateTopicsView.tsx
/**
 * Suggest page. Setup: the form. Review: the suggested topics as a checklist, with Find more and
 * Keep N topics. Only the kept topics join the saved list. The form and the batch stay in this browser.
 */
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition, type FormEvent } from "react";
import { toast } from "sonner";
import { ArrowLeft, Check, Lightbulb, Pencil, RotateCcw, Sparkles, X } from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import { OptionalFields } from "@/features/learning/explainer/components/OptionalFields";
import { keepTopicsAction, suggestTopicsAction } from "../actions";
import { useLocalDraft } from "../hooks/useLocalDraft";
import { TOPIC_DRAFT_KEY, TOPIC_FORM_DEFAULTS, TOPIC_LEVELS, TOPIC_LIMITS } from "../options";
import { normalizeDraft } from "../lib/normalize";
import { keptCount, mergeKept } from "../lib/kept";
import { describeAppend, pickTopics } from "../lib/topics";
import type { TopicCandidate, TopicFormValues, TopicLevel } from "../types";

type Draft = { form: TopicFormValues; batch: TopicCandidate[] | null };

const DRAFT_DEFAULTS: Draft = { form: TOPIC_FORM_DEFAULTS, batch: null };
const keyOf = (topic: TopicCandidate) => topic.topicName.trim().toLowerCase();

export function GenerateTopicsView() {
  const router = useRouter();
  const [draft, setDraft] = useLocalDraft<Draft>(TOPIC_DRAFT_KEY, DRAFT_DEFAULTS, normalizeDraft);
  const { form, batch } = draft;
  const [editing, setEditing] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, startFind] = useTransition();
  const [adding, startKeep] = useTransition();
  const reviewing = batch !== null && !editing;
  const kept = keptCount(batch ?? []);

  function update<K extends keyof TopicFormValues>(key: K, value: TopicFormValues[K]) {
    setDraft((prev) => ({ ...prev, form: { ...prev.form, [key]: value } }));
  }

  function setBatch(next: TopicCandidate[] | null) {
    setDraft((prev) => ({ ...prev, batch: next }));
  }

  function generate() {
    setNotice(null);
    setError(null);
    startFind(async () => {
      const result = await suggestTopicsAction(form);
      if (!result.ok) {
        setError(result.error);
        return;
      }
      if (result.data.length === 0) {
        setNotice("No topics came back. Try again.");
        return;
      }
      const fresh = result.data.map((topic) => ({ ...topic, kept: false }));
      setDraft((prev) => ({ ...prev, batch: mergeKept(prev.batch ?? [], fresh, keyOf) }));
      setEditing(false);
    });
  }

  function toggleKept(index: number) {
    setBatch((batch ?? []).map((topic, i) => (i === index ? { ...topic, kept: !topic.kept } : topic)));
  }

  function setAllKept(value: boolean) {
    setBatch((batch ?? []).map((topic) => ({ ...topic, kept: value })));
  }

  function keepTopics() {
    if (!batch) return;
    const picks = pickTopics(batch, batch.map((topic) => topic.kept));
    if (picks.length === 0) return;
    setNotice(null);
    startKeep(async () => {
      const result = await keepTopicsAction(picks);
      if (!result.ok) {
        setNotice(result.error);
        return;
      }
      setBatch(null);
      toast.success(describeAppend(result.data.added, result.data.skipped));
      router.push("/learning/topic-suggestions");
    });
  }

  function discardBatch() {
    setBatch(null);
    setNotice(null);
    setEditing(false);
  }

  function reset() {
    setDraft(DRAFT_DEFAULTS);
    setNotice(null);
    setError(null);
    setEditing(false);
  }

  function submitSetup(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    generate();
  }

  const messages = [notice, error].filter((item): item is string => Boolean(item));

  return (
    <div className="mx-auto w-full max-w-2xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Link href="/learning/topic-suggestions" className={cn(buttonVariants({ variant: "ghost" }), "h-11 sm:h-8")}>
          <ArrowLeft className="size-4" />
          Back to my list
        </Link>
        <div className="flex items-center gap-1">
          {reviewing ? (
            <Button variant="outline" size="icon" className="size-11 sm:size-8" aria-label="Edit form" onClick={() => setEditing(true)}>
              <Pencil className="size-4" />
            </Button>
          ) : null}
          {reviewing ? (
            <Button variant="outline" size="icon" className="size-11 sm:size-8" aria-label="Discard suggested topics" disabled={adding} onClick={discardBatch}>
              <X className="size-4" />
            </Button>
          ) : null}
          <Button variant="ghost" size="icon" className="size-11 sm:size-8" aria-label="Reset form and results" onClick={reset}>
            <RotateCcw className="size-4" />
          </Button>
        </div>
      </div>

      {reviewing && batch ? (
        <ReviewBody batch={batch} kept={kept} onToggle={toggleKept} onSetAll={setAllKept} />
      ) : (
        <form onSubmit={submitSetup} className="space-y-6">
          <fieldset className="space-y-4">
            <legend className="text-sm font-semibold text-muted-foreground">Your goal</legend>
            <div className="space-y-2">
              <Label htmlFor="ts-broad">Broader topic</Label>
              <Input
                className="h-11 sm:h-8"
                id="ts-broad"
                placeholder="e.g. Cybersecurity"
                value={form.broaderTopic}
                maxLength={TOPIC_LIMITS.broaderTopic}
                disabled={busy}
                onChange={(event) => update("broaderTopic", event.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="ts-interest">Specific interest</Label>
              <Input
                className="h-11 sm:h-8"
                id="ts-interest"
                placeholder="e.g. Web application security"
                value={form.specificInterest}
                maxLength={TOPIC_LIMITS.specificInterest}
                disabled={busy}
                onChange={(event) => update("specificInterest", event.target.value)}
              />
            </div>
          </fieldset>

          <fieldset className="space-y-4">
            <legend className="text-sm font-semibold text-muted-foreground">What you know</legend>
            <div className="space-y-2">
              <Label htmlFor="ts-known">Background knowledge</Label>
              <Textarea
                id="ts-known"
                placeholder="e.g. Flask routing and SQL basics"
                value={form.learnedBefore}
                maxLength={TOPIC_LIMITS.learnedBefore}
                disabled={busy}
                rows={3}
                onChange={(event) => update("learnedBefore", event.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label>Topic level</Label>
              <Select
                value={form.topicLevel}
                onValueChange={(value) => update("topicLevel", value as TopicLevel)}
                disabled={busy}
              >
                <SelectTrigger className="h-11 w-full sm:h-8">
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
          </fieldset>

          <OptionalFields>
            <div className="space-y-2">
              <Label htmlFor="ts-custom">Custom input (optional)</Label>
              <Textarea
                id="ts-custom"
                placeholder="e.g. Focus on hands-on prevention techniques"
                value={form.customUserInput}
                maxLength={TOPIC_LIMITS.customUserInput}
                disabled={busy}
                rows={3}
                onChange={(event) => update("customUserInput", event.target.value)}
              />
            </div>
          </OptionalFields>

          {messages.map((message) => (
            <p key={message} role="alert" className="text-sm text-destructive">
              {message}
            </p>
          ))}

          <div className="flex flex-col gap-3">
            <Button type="submit" className="h-11 sm:h-9" disabled={busy}>
              <Sparkles className="size-4" />
              {busy ? "Finding topics…" : "Suggest topics"}
            </Button>
            {batch ? (
              <Button type="button" variant="outline" className="h-11 sm:h-9" disabled={busy} onClick={() => setEditing(false)}>
                <ArrowLeft className="size-4" />
                Back to suggestions
              </Button>
            ) : null}
          </div>
        </form>
      )}

      {reviewing ? (
        <div className="space-y-3">
          {messages.map((message) => (
            <p key={message} role="alert" className="text-sm text-destructive">
              {message}
            </p>
          ))}
          <div className="flex flex-col gap-3">
            <Button className="h-11 sm:h-9" onClick={generate} disabled={busy || adding}>
              <Sparkles className="size-4" />
              {busy ? "Finding topics…" : "Find more"}
            </Button>
            <Button variant="outline" className="h-11 sm:h-9" onClick={keepTopics} disabled={kept === 0 || adding || busy}>
              <Check className="size-4" />
              {adding ? "Keeping…" : `Keep ${kept} ${kept === 1 ? "topic" : "topics"}`}
            </Button>
          </div>
        </div>
      ) : null}
    </div>
  );
}

function ReviewBody({
  batch,
  kept,
  onToggle,
  onSetAll,
}: {
  batch: TopicCandidate[];
  kept: number;
  onToggle: (index: number) => void;
  onSetAll: (value: boolean) => void;
}) {
  const allKept = kept === batch.length;

  return (
    <section className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="flex items-center gap-2 text-base font-semibold">
          <Lightbulb className="size-4 text-muted-foreground" />
          Suggested topics
        </h2>
        <Button variant="ghost" className="h-11 text-primary sm:h-8" onClick={() => onSetAll(!allKept)}>
          {allKept ? "Clear all" : "Select all"}
        </Button>
      </div>

      {kept > 0 ? (
        <p className="flex items-center gap-1 text-xs text-muted-foreground">
          <Check className="size-3.5 text-primary" />
          {kept} kept
        </p>
      ) : null}

      <div className="space-y-2">
        {batch.map((topic, index) => (
          <button
            key={`${topic.topicName}-${index}`}
            type="button"
            role="checkbox"
            aria-checked={topic.kept}
            aria-label={`Keep topic ${topic.topicName}`}
            onClick={() => onToggle(index)}
            className={cn(
              "flex min-h-14 w-full items-center gap-3 rounded-lg border bg-card px-4 py-2 text-left hover:bg-muted/60",
              topic.kept && "border-primary",
            )}
          >
            <span
              className={cn(
                "flex size-5 shrink-0 items-center justify-center rounded border",
                topic.kept ? "border-primary bg-primary text-primary-foreground" : "border-border",
              )}
            >
              {topic.kept ? <Check className="size-3.5" /> : null}
            </span>
            <span className="min-w-0 flex-1 space-y-0.5">
              <span className="line-clamp-2 block font-semibold">{topic.topicName}</span>
              {topic.reason.trim() !== "" ? (
                <span className="line-clamp-2 block text-xs text-muted-foreground">{topic.reason}</span>
              ) : null}
            </span>
          </button>
        ))}
      </div>
    </section>
  );
}
