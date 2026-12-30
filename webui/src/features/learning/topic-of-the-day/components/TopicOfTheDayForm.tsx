"use client";
// src/features/learning/topic-of-the-day/components/TopicOfTheDayForm.tsx
/**
 * New topic form for one broader topic. The draft is kept in this browser until a topic is made.
 * A successful generate saves the topic on the server and returns to the broader topic's page.
 */
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { ArrowLeft, CalendarDays, RotateCcw } from "lucide-react";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { VoiceInput, VoiceTextarea } from "@/features/voice";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import { OptionalFields } from "@/features/learning/explainer/components/OptionalFields";
import { generateTopicOfTheDayAction } from "../actions";
import { LEVEL_PRESETS, TOPIC_OF_THE_DAY_DEFAULTS, TOPIC_OF_THE_DAY_FORM_KEY, TOPIC_OF_THE_DAY_LIMITS } from "../options";
import { normalizeTopicForm } from "../lib/draft";
import { findBroadTopic } from "../lib/library";
import type { TopicLibrary, TopicOfTheDayFormValues } from "../types";
import { useCancellableAction } from "../hooks/useCancellableAction";
import { useLocalDraft } from "../hooks/useLocalDraft";
import { useScopedLibrary } from "../hooks/useScopedLibrary";
import { LoadingState } from "@/features/common/components/states";
import { EmptyState } from "./EmptyState";

const CANCELLED_NOTICE =
  "Stopped waiting. The AI may still finish and save a topic under this broader topic. Nothing from it is shown here; check the broader topic's list, and delete it there if you do not want it.";

export function TopicOfTheDayForm({ initialLibrary, broadId }: { initialLibrary: TopicLibrary; broadId: string }) {
  const router = useRouter();
  const { library, activeId, loaded } = useScopedLibrary(initialLibrary);
  const broad = findBroadTopic(library, broadId);
  // One draft per broader topic, so a focus typed for Biology does not pre-fill Chemistry.
  const [form, setForm] = useLocalDraft<TopicOfTheDayFormValues>(
    `${TOPIC_OF_THE_DAY_FORM_KEY}.${broadId}`,
    TOPIC_OF_THE_DAY_DEFAULTS,
    normalizeTopicForm,
  );
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const { running: pending, run, cancel } = useCancellableAction();
  const [resetOpen, setResetOpen] = useState(false);

  if (loaded && !activeId) {
    return <EmptyState title="No master subject chosen" hint="Choose a master subject on the Learn page." />;
  }

  // Until the subject state has loaded, a missing broader topic may just be an empty first render.
  if (!broad && !loaded) return <LoadingState label="Loading the form…" />;

  if (!broad) {
    return (
      <div className="space-y-4">
        <EmptyState title="Broader topic not found" hint="Go back and choose a broader topic." />
        <Link href="/learn/topic-of-the-day" className={cn(buttonVariants({ variant: "outline" }), "h-11")}>
          <ArrowLeft className="size-4" />
          Back to broader topics
        </Link>
      </div>
    );
  }

  function update<K extends keyof TopicOfTheDayFormValues>(key: K, value: TopicOfTheDayFormValues[K]) {
    setForm((prev) => ({ ...prev, [key]: value }));
    setError(null);
    setNotice(null);
  }

  function reset() {
    setForm(TOPIC_OF_THE_DAY_DEFAULTS);
    setError(null);
    setNotice(null);
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setNotice(null);
    const outcome = await run(() => generateTopicOfTheDayAction(broadId, form)).catch(() => null);
    if (!outcome) {
      setError("Could not reach the server. Try again.");
      return;
    }
    if (outcome.status === "cancelled") {
      setNotice(CANCELLED_NOTICE);
      return;
    }
    const result = outcome.value;
    if (!result.ok) {
      setError(result.error);
      return;
    }
    toast.success("Topic of the day saved.");
    // Open the new topic itself, so the learner sees it is today's study item and can mark it done.
    router.push(`/learn/topic-of-the-day/${broadId}/${result.data.id}`);
  }

  return (
    <form onSubmit={submit} className="mx-auto w-full max-w-2xl space-y-6">
      <div className="space-y-1">
        <h1 className="text-xl font-semibold sm:text-2xl">New topic</h1>
        <p className="text-sm text-muted-foreground">Choose a focus and a level, and get one topic for today with a small task.</p>
      </div>

      <div className="flex items-center justify-between gap-3">
        <Link href={`/learn/topic-of-the-day/${broadId}`} className={cn(buttonVariants({ variant: "ghost" }), "h-11 sm:h-11 md:h-8")}>
          <ArrowLeft className="size-4" />
          Back
        </Link>
        <Button type="button" variant="ghost" className="h-11 sm:h-11 md:h-8" onClick={() => setResetOpen(true)} disabled={pending} aria-label="Reset topic form">
          <RotateCcw className="size-4" />
          Reset
        </Button>
      </div>

      <div className="space-y-2">
        <p className="text-sm font-medium">Broader topic</p>
        <Card className="px-4 py-3 text-sm">{broad.name}</Card>
      </div>

      <div className="space-y-2">
        <Label htmlFor="totd-level">Level</Label>
        <VoiceInput
          id="totd-level"
          className="h-11 scroll-mb-48 sm:h-11 md:h-8"
          list="totd-level-presets"
          placeholder="Choose a preset or type your own"
          value={form.level}
          maxLength={TOPIC_OF_THE_DAY_LIMITS.level}
          enterKeyHint="next"
          disabled={pending}
          onChange={(event) => update("level", event.target.value)}
        />
        <datalist id="totd-level-presets">
          {LEVEL_PRESETS.map((level) => (
            <option key={level} value={level} />
          ))}
        </datalist>
      </div>

      <OptionalFields>
        <div className="space-y-2">
          <Label htmlFor="totd-focus">Focus (optional)</Label>
          <VoiceInput
            id="totd-focus"
            className="h-11 scroll-mb-48 sm:h-11 md:h-8"
            placeholder="e.g. Cell division, Recursion, Budgeting for beginners"
            value={form.focus}
            maxLength={TOPIC_OF_THE_DAY_LIMITS.focus}
            enterKeyHint="next"
            disabled={pending}
            onChange={(event) => update("focus", event.target.value)}
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="totd-context">Context (optional)</Label>
          <VoiceInput
            id="totd-context"
            className="h-11 scroll-mb-48 sm:h-11 md:h-8"
            placeholder="e.g. I have a biology exam next week"
            value={form.context}
            maxLength={TOPIC_OF_THE_DAY_LIMITS.context}
            enterKeyHint="next"
            disabled={pending}
            onChange={(event) => update("context", event.target.value)}
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="totd-instructions">User instructions (optional)</Label>
          <VoiceTextarea
            id="totd-instructions"
            className="scroll-mb-48"
            placeholder="e.g. focus on everyday examples…"
            value={form.customInstructions}
            maxLength={TOPIC_OF_THE_DAY_LIMITS.customInstructions}
            disabled={pending}
            rows={4}
            onChange={(event) => update("customInstructions", event.target.value)}
          />
        </div>
      </OptionalFields>

      <p className="text-xs text-muted-foreground">
        AI-generated. Your broader topic, its earlier topic titles, level, focus, context, and instructions are sent to an AI model to write this topic.
      </p>

      <div className="sticky bottom-0 z-10 -mx-1 space-y-2 border-t border-border/60 bg-background/95 px-1 pb-[max(0.5rem,env(safe-area-inset-bottom))] pt-3 backdrop-blur">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p role="status" className="text-sm text-muted-foreground">
            {pending ? "Choosing today's topic. This can take a little while, and your inputs stay on screen." : notice}
          </p>
          {pending ? (
            <Button type="button" variant="outline" className="h-11 sm:h-11 md:h-8" onClick={cancel}>
              Cancel
            </Button>
          ) : null}
        </div>
        {error ? (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        ) : null}
        <Button type="submit" className="h-11 w-full sm:h-11 md:h-9" disabled={pending}>
          <CalendarDays className="size-4" />
          {pending ? "Choosing today's topic…" : "Get topic of the day"}
        </Button>
      </div>

      <AlertDialog open={resetOpen} onOpenChange={setResetOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Clear this topic form?</AlertDialogTitle>
            <AlertDialogDescription>
              {`The level, focus, context, and instructions you typed for "${broad.name}" will be cleared. Topics you already saved are not affected.`}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="max-md:h-11">Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={reset} className="bg-destructive text-destructive-foreground hover:bg-destructive/90 max-md:h-11">
              Clear form
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </form>
  );
}
