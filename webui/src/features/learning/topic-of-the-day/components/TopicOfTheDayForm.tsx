"use client";
// src/features/learning/topic-of-the-day/components/TopicOfTheDayForm.tsx
/**
 * New topic form for one broader topic. The draft is kept in this browser until a topic is made.
 * A successful generate saves the topic on the server and returns to the broader topic's page.
 */
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition, type FormEvent } from "react";
import { toast } from "sonner";
import { ArrowLeft, CalendarDays, RotateCcw } from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import { OptionalFields } from "@/features/learning/explainer/components/OptionalFields";
import { Textarea } from "@/components/ui/textarea";
import { generateTopicOfTheDayAction } from "../actions";
import { LEVEL_PRESETS, TOPIC_OF_THE_DAY_DEFAULTS, TOPIC_OF_THE_DAY_FORM_KEY, TOPIC_OF_THE_DAY_LIMITS } from "../options";
import { normalizeTopicForm } from "../lib/draft";
import { findBroadTopic } from "../lib/library";
import type { TopicLibrary, TopicOfTheDayFormValues } from "../types";
import { useLocalDraft } from "../hooks/useLocalDraft";
import { useScopedLibrary } from "../hooks/useScopedLibrary";
import { EmptyState } from "./EmptyState";

export function TopicOfTheDayForm({ initialLibrary, broadId }: { initialLibrary: TopicLibrary; broadId: string }) {
  const router = useRouter();
  const { library, activeId, loaded } = useScopedLibrary(initialLibrary);
  const broad = findBroadTopic(library, broadId);
  const [form, setForm] = useLocalDraft<TopicOfTheDayFormValues>(
    TOPIC_OF_THE_DAY_FORM_KEY,
    TOPIC_OF_THE_DAY_DEFAULTS,
    normalizeTopicForm,
  );
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  if (loaded && !activeId) {
    return <EmptyState title="No master subject chosen" hint="Choose a master subject on the Learning page." />;
  }

  if (!broad) {
    return (
      <div className="space-y-4">
        <EmptyState title="Broader topic not found" hint="Go back and choose a broader topic." />
        <Link href="/learning/topic-of-the-day" className={cn(buttonVariants({ variant: "outline" }), "h-11")}>
          <ArrowLeft className="size-4" />
          Back to broader topics
        </Link>
      </div>
    );
  }

  function update<K extends keyof TopicOfTheDayFormValues>(key: K, value: TopicOfTheDayFormValues[K]) {
    setForm((prev) => ({ ...prev, [key]: value }));
    setError(null);
  }

  function reset() {
    setForm(TOPIC_OF_THE_DAY_DEFAULTS);
    setError(null);
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    startTransition(async () => {
      const result = await generateTopicOfTheDayAction(broadId, form);
      if (!result.ok) {
        setError(result.error);
        return;
      }
      toast.success("Topic of the day saved.");
      router.push(`/learning/topic-of-the-day/${broadId}`);
    });
  }

  return (
    <form onSubmit={submit} className="mx-auto w-full max-w-2xl space-y-6">
      <div className="flex items-center justify-between gap-3">
        <Link href={`/learning/topic-of-the-day/${broadId}`} className={cn(buttonVariants({ variant: "ghost" }), "h-11 sm:h-8")}>
          <ArrowLeft className="size-4" />
          Back
        </Link>
        <Button type="button" variant="ghost" className="h-11 sm:h-8" onClick={reset} disabled={pending} aria-label="Reset topic form">
          <RotateCcw className="size-4" />
          Reset
        </Button>
      </div>

      <div className="space-y-2">
        <Label>Broader topic</Label>
        <Card className="px-4 py-3 text-sm">{broad.name}</Card>
      </div>

      <div className="space-y-2">
        <Label htmlFor="totd-level">Level</Label>
        <Input
          id="totd-level"
          className="h-11 sm:h-8"
          list="totd-level-presets"
          placeholder="Choose a preset or type your own"
          value={form.level}
          maxLength={TOPIC_OF_THE_DAY_LIMITS.level}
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
          <Input
            id="totd-focus"
            className="h-11 sm:h-8"
            placeholder="e.g. Cell division, Recursion, Budgeting for beginners"
            value={form.focus}
            maxLength={TOPIC_OF_THE_DAY_LIMITS.focus}
            disabled={pending}
            onChange={(event) => update("focus", event.target.value)}
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="totd-context">Context (optional)</Label>
          <Input
            id="totd-context"
            className="h-11 sm:h-8"
            placeholder="e.g. I have a biology exam next week"
            value={form.context}
            maxLength={TOPIC_OF_THE_DAY_LIMITS.context}
            disabled={pending}
            onChange={(event) => update("context", event.target.value)}
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="totd-instructions">User instructions (optional)</Label>
          <Textarea
            id="totd-instructions"
            placeholder="e.g. focus on everyday examples…"
            value={form.customInstructions}
            maxLength={TOPIC_OF_THE_DAY_LIMITS.customInstructions}
            disabled={pending}
            rows={4}
            onChange={(event) => update("customInstructions", event.target.value)}
          />
        </div>
      </OptionalFields>

      <div className="sticky bottom-0 z-10 -mx-1 space-y-2 border-t border-border/60 bg-background/95 px-1 pb-[max(0.5rem,env(safe-area-inset-bottom))] pt-3 backdrop-blur">
        {error ? (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        ) : null}
        <Button type="submit" className="h-11 w-full sm:h-9" disabled={pending}>
          <CalendarDays className="size-4" />
          {pending ? "Choosing today's topic…" : "Get topic of the day"}
        </Button>
      </div>
    </form>
  );
}
