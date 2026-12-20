"use client";
// src/features/learning/topic-suggestions/components/GenerateTopicsView.tsx
/**
 * Suggest page. The form comes first. Once suggestions are back, they show as a checklist, with
 * Find more and Keep N topics. Only the kept topics join the saved list. The form and the batch stay in this browser.
 */
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition, type FormEvent } from "react";
import { toast } from "sonner";
import { ArrowLeft, Check, Lightbulb, RotateCcw, Sparkles, X } from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import { ListenButton, VoiceInput, VoiceTextarea } from "@/features/voice";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ExplainerPageShell } from "@/features/learning/explainer/components/ExplainerPageShell";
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
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, startFind] = useTransition();
  const [adding, startKeep] = useTransition();
  const [confirmation, setConfirmation] = useState<"discard" | "reset" | null>(null);
  const reviewing = batch !== null;
  const kept = keptCount(batch ?? []);
  const hasEntries = [form.broaderTopic, form.specificInterest, form.learnedBefore, form.customUserInput].some((value) => value.trim() !== "");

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
  }

  function reset() {
    setDraft(DRAFT_DEFAULTS);
    setNotice(null);
    setError(null);
  }

  /** Ticked picks are only in this browser until kept, and typed entries are lost on reset, so both ask first. */
  function requestDiscard(target: "discard" | "reset") {
    if (kept > 0 || (target === "reset" && hasEntries)) {
      setConfirmation(target);
      return;
    }
    if (target === "discard") discardBatch();
    else reset();
  }

  function confirmDestructive() {
    if (confirmation === "discard") discardBatch();
    if (confirmation === "reset") reset();
    setConfirmation(null);
  }

  function submitSetup(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    generate();
  }

  const messages = [notice, error].filter((item): item is string => Boolean(item));

  const formPage = (
    <form onSubmit={submitSetup} className="space-y-6">
      <fieldset className="space-y-4">
        <legend className="text-sm font-semibold text-muted-foreground">Your goal</legend>
        <div className="space-y-2">
          <Label htmlFor="ts-broad">Broader topic</Label>
          <VoiceInput
            className="h-11 sm:h-8"
            id="ts-broad"
            placeholder="e.g. Cybersecurity"
            value={form.broaderTopic}
            maxLength={TOPIC_LIMITS.broaderTopic}
            enterKeyHint="next"
            required
            disabled={busy}
            onChange={(event) => update("broaderTopic", event.target.value)}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="ts-interest">Specific interest</Label>
          <VoiceInput
            className="h-11 sm:h-8"
            id="ts-interest"
            placeholder="e.g. Web application security"
            value={form.specificInterest}
            maxLength={TOPIC_LIMITS.specificInterest}
            enterKeyHint="next"
            required
            disabled={busy}
            onChange={(event) => update("specificInterest", event.target.value)}
          />
        </div>
      </fieldset>

      <fieldset className="space-y-4">
        <legend className="text-sm font-semibold text-muted-foreground">What you know</legend>
        <div className="space-y-2">
          <Label htmlFor="ts-known">Background knowledge</Label>
          <VoiceTextarea
            id="ts-known"
            placeholder="e.g. Flask routing and SQL basics"
            value={form.learnedBefore}
            maxLength={TOPIC_LIMITS.learnedBefore}
            required
            disabled={busy}
            rows={3}
            onChange={(event) => update("learnedBefore", event.target.value)}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="ts-level">Topic level</Label>
          <Select
            value={form.topicLevel}
            onValueChange={(value) => update("topicLevel", value as TopicLevel)}
            disabled={busy}
          >
            <SelectTrigger id="ts-level" className="h-11 w-full sm:h-8">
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
          <VoiceTextarea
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

      {!reviewing
        ? messages.map((message) => (
            <p key={message} role="alert" className="text-sm text-destructive">
              {message}
            </p>
          ))
        : null}

      <div className="space-y-3">
        <p className="text-xs text-muted-foreground">
          AI suggests topics from the goal, background, and custom input you enter here. Your saved list is not sent.
        </p>
        <Button type="submit" className="h-11 w-full sm:h-9" disabled={busy}>
          <Sparkles className="size-4" />
          {busy ? "Finding topics…" : "Suggest topics"}
        </Button>
      </div>
    </form>
  );

  const resultPage =
    batch !== null ? (
      <div className="space-y-6">
        <ReviewBody batch={batch} kept={kept} onToggle={toggleKept} onSetAll={setAllKept} />
        {messages.map((message) => (
          <p key={message} role="alert" className="text-sm text-destructive">
            {message}
          </p>
        ))}
        <div className="flex flex-col gap-3">
          <Button className="h-11 w-full sm:h-9" onClick={keepTopics} disabled={kept === 0 || adding || busy}>
            <Check className="size-4" />
            {adding ? "Keeping…" : `Keep ${kept} ${kept === 1 ? "topic" : "topics"}`}
          </Button>
          <Button variant="outline" className="h-11 w-full sm:h-9" onClick={generate} disabled={busy || adding}>
            <Sparkles className="size-4" />
            {busy ? "Finding topics…" : "Find more"}
          </Button>
        </div>
      </div>
    ) : null;

  return (
    <>
    <ExplainerPageShell
      title="Suggest topics"
      description="Describe what you want to learn. Keep the suggested topics you want, and they join your list."
      headerAction={
        <>
          <Link href="/learning/topic-suggestions" className={cn(buttonVariants({ variant: "ghost" }), "h-11 sm:h-8")}>
            <ArrowLeft className="size-4" />
            Back to my list
          </Link>
          {reviewing ? (
            <Button variant="outline" size="icon" className="size-11 sm:size-8" aria-label="Discard suggested topics" disabled={adding} onClick={() => requestDiscard("discard")}>
              <X className="size-4" />
            </Button>
          ) : null}
          <Button variant="ghost" size="icon" className="size-11 sm:size-8" aria-label="Reset form and results" onClick={() => requestDiscard("reset")}>
            <RotateCcw className="size-4" />
          </Button>
        </>
      }
      busy={busy}
      busyLabel="Finding topics…"
      hasResult={reviewing}
      form={formPage}
      result={resultPage}
    />
    <AlertDialog open={confirmation !== null} onOpenChange={(open) => !open && setConfirmation(null)}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{confirmation === "reset" ? "Reset the form and suggestions?" : "Discard these suggestions?"}</AlertDialogTitle>
          <AlertDialogDescription>
            {[
              confirmation === "reset" && hasEntries ? "Your entries will be cleared." : null,
              kept > 0 ? `${kept} ticked ${kept === 1 ? "topic" : "topics"} ${kept === 1 ? "has" : "have"} not been kept yet and will be lost.` : null,
            ]
              .filter(Boolean)
              .join(" ")}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <AlertDialogAction onClick={confirmDestructive} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
            {confirmation === "reset" ? "Reset" : "Discard"}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
    </>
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
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="flex items-center gap-2 text-base font-semibold">
          <Lightbulb className="size-4 text-muted-foreground" />
          Suggested topics
        </h2>
        <div className="flex items-center gap-1">
          <ListenButton
            text={batch.map((topic) => (topic.reason.trim() ? `${topic.topicName}: ${topic.reason}` : topic.topicName)).join("\n")}
            label="topics"
          />
          <Button variant="ghost" className="h-11 text-primary sm:h-8" onClick={() => onSetAll(!allKept)}>
            {allKept ? "Clear all" : "Select all"}
          </Button>
        </div>
      </div>

      <p className="text-xs text-muted-foreground">
        AI-generated from your entries. Check each topic before you keep it. Topics you do not tick are dropped on Find more.
      </p>
      <p role="status" className="flex items-center gap-1 text-xs text-muted-foreground">
        {kept > 0 ? (
          <>
            <Check className="size-3.5 text-primary" />
            {kept} kept
          </>
        ) : null}
      </p>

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
              "flex min-h-14 w-full items-center gap-3 rounded-lg border bg-card px-4 py-2 text-left outline-none hover:bg-muted/60 focus-visible:ring-2 focus-visible:ring-ring",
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
