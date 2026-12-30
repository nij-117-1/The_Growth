/**
 * Work on a joke: one box, one button. The review scores the joke, rewrites it and predicts the
 * room. "Use this version" puts the rewrite back in the box for the next round. With no joke yet,
 * the user can have one drafted from a topic.
 */
"use client";

import { useEffect, useState } from "react";
import { useWatch } from "react-hook-form";
import { Laugh, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/features/common/components/states";
import { FormActions } from "@/features/learning/explainer/components/FormActions";
import { CustomSelectField, TextareaField } from "@/features/learning/explainer/components/fields";
import { usePersistedForm } from "@/features/learning/explainer/hooks/usePersistedForm";
import { useToolRequest } from "@/features/learning/explainer/hooks/useToolRequest";
import { Disclosure } from "@/features/practice/components/Disclosure";
import { useSessionScope } from "@/features/sessions/components/tool-sessions";
import { generateJokeAction, reviewJokeAction } from "../../actions";
import { unwrapAction } from "@/lib/action-result";
import {
  audienceOptions,
  improvementGoalOptions,
  jokeStyleOptions,
  jokeTopicOptions,
  venueTypeOptions,
} from "../../lib/options";
import { tracked } from "../../lib/work";
import { nextTrail, trailOf } from "../../lib/trail";
import {
  WorkshopFormSchema,
  type JokeHandoff,
  type JokeReview,
  type WorkshopFormValues,
  type WorkshopResult,
} from "../../types";
import { ModeLayout } from "../ModeLayout";
import { ReviewResult } from "../ReviewResult";

const STORAGE_KEY = "practice.joke-coach.workshop.v1";

/** Drafts of the earlier separate tools. Their joke text seeds the box once. They are not changed. */
const LEGACY_JOKE_KEYS = [
  ["practice.joke-coach.evaluate.v1", "joke"],
  ["practice.joke-coach.rewrite.v1", "original_joke"],
  ["practice.joke-coach.crowd.v1", "joke"],
  ["practice.joke-coach.classify.v1", "joke"],
] as const;

const EXAMPLE_JOKE = "Why do programmers prefer dark mode? Because light attracts bugs.";

const DEFAULTS: WorkshopFormValues = {
  joke: "",
  audience: "random",
  venue_type: "random",
  improvement_goal: "random",
  topic: "random",
  joke_style: "random",
};

const review = tracked(async (input: Parameters<typeof reviewJokeAction>[0]) => unwrapAction(await reviewJokeAction(input)));
const draftJoke = tracked(async (input: Parameters<typeof generateJokeAction>[0]) => unwrapAction(await generateJokeAction(input)));

function legacyJoke(read: (key: string) => string | null): string | null {
  for (const [key, field] of LEGACY_JOKE_KEYS) {
    try {
      const value: unknown = JSON.parse(read(key) ?? "null")?.form?.[field];
      // The old tools prefilled the example, so it is not the user's own text.
      if (typeof value === "string" && value.trim() && value !== EXAMPLE_JOKE) return value;
    } catch {
      // A damaged old draft is skipped.
    }
  }
  return null;
}

interface WorkshopModeProps {
  /** A saved joke sent from the Saved tab. */
  incoming?: JokeHandoff | null;
  onPractise: (joke: string) => void;
}

export function WorkshopMode({ incoming, onPractise }: WorkshopModeProps) {
  const persisted = usePersistedForm<WorkshopFormValues, WorkshopResult>({
    schema: WorkshopFormSchema,
    storageKey: STORAGE_KEY,
    defaults: DEFAULTS,
  });
  const { form, result } = persisted;
  const { setValue, setFocus, getValues } = form;
  const { storage } = useSessionScope();
  // The text a drafted or rewritten joke replaced, so it can be brought back.
  const [replaced, setReplaced] = useState<string | null>(null);

  // Both effects run after the draft is restored (the hook's effects come first).
  useEffect(() => {
    if (storage.getItem(STORAGE_KEY)) return;
    const old = legacyJoke((key) => storage.getItem(key));
    if (old) setValue("joke", old, { shouldDirty: true });
  }, [storage, setValue]);
  useEffect(() => {
    if (incoming) setValue("joke", incoming.joke, { shouldDirty: true });
  }, [incoming, setValue]);

  const putInBox = (text: string) => {
    const current = getValues("joke");
    setReplaced(current.trim() && current !== text ? current : null);
    setValue("joke", text, { shouldDirty: true, shouldValidate: true });
    setFocus("joke");
  };

  const tool = useToolRequest<WorkshopFormValues, JokeReview>({
    run: review,
    onSuccess: (data, input) => {
      setReplaced(null);
      persisted.setResult((previous) => ({
        joke: input.joke,
        review: data,
        previousScore: !previous
          ? null
          : previous.joke === input.joke
            ? previous.previousScore
            : previous.review.overall_score,
        history: nextTrail(trailOf(previous), input.joke, data.overall_score),
      }));
    },
  });
  const writer = useToolRequest({
    run: draftJoke,
    onSuccess: (data) => putInBox(data.joke),
  });

  const submit = form.handleSubmit(tool.execute);
  const writeJoke = () => {
    const { topic, joke_style, audience } = getValues();
    writer.execute({ topic, joke_style, audience });
  };

  const joke = useWatch({ control: form.control, name: "joke" }) ?? "";
  const errors = form.formState.errors;
  const busy = tool.isPending || writer.isPending;

  return (
    <ModeLayout
      status={persisted.status}
      onReset={persisted.resetDraft}
      onClear={persisted.clearDraft}
      disabled={busy}
      onCancel={() => {
        tool.cancel();
        writer.cancel();
      }}
      announce={
        writer.isPending
          ? "Writing a joke."
          : tool.isPending
            ? "Reading your joke."
            : result && tool.data
              ? "Review ready."
              : ""
      }
      resultVersion={tool.data}
      form={
        <form onSubmit={submit} className="space-y-4">
          <TextareaField
            label="Your joke"
            htmlFor="workshop_joke"
            className="md:max-lg:text-base"
            placeholder="Type or paste it the way you would say it."
            disabled={busy}
            {...form.register("joke")}
            error={errors.joke?.message}
          />
          <div className="flex flex-wrap items-center gap-2">
            {!joke.trim() && (
              <Button type="button" variant="outline" className="h-11 sm:h-11 lg:h-8" onClick={() => putInBox(EXAMPLE_JOKE)} disabled={busy}>
                Try an example
              </Button>
            )}
            {replaced !== null && (
              <Button
                type="button"
                variant="outline"
                className="h-11 sm:h-11 lg:h-8"
                disabled={busy}
                onClick={() => {
                  setValue("joke", replaced, { shouldDirty: true });
                  setReplaced(null);
                }}
              >
                Undo: bring back my text
              </Button>
            )}
          </div>

          <Disclosure title="No joke yet? Get one to start from">
            <div className="grid gap-3 sm:grid-cols-2">
              <CustomSelectField
                label="Topic"
                name="topic"
                htmlFor="workshop_topic"
                control={form.control}
                options={jokeTopicOptions}
                disabled={busy}
                error={errors.topic?.message}
                customPlaceholder="e.g. parking tickets"
              />
              <CustomSelectField
                label="Style"
                name="joke_style"
                htmlFor="workshop_style"
                control={form.control}
                options={jokeStyleOptions}
                disabled={busy}
                error={errors.joke_style?.message}
                customPlaceholder="e.g. knock-knock, roast"
              />
            </div>
            <Button type="button" variant="outline" className="h-11 gap-1.5 sm:h-11 lg:h-9" onClick={writeJoke} disabled={busy}>
              {writer.isPending && <Loader2 className="h-4 w-4 motion-safe:animate-spin" aria-hidden />}
              {writer.isPending ? "Writing a joke…" : "Write me a joke"}
            </Button>
            <p className="text-xs text-muted-foreground">
              The joke it writes is AI-generated. Read it and edit it before you use it as yours.
            </p>
            {writer.error && (
              <p role="alert" className="text-destructive">
                {writer.error}
              </p>
            )}
          </Disclosure>

          <Disclosure title="Who and where (optional)">
            <CustomSelectField
              label="Audience"
              name="audience"
              htmlFor="workshop_audience"
              control={form.control}
              options={audienceOptions}
              disabled={busy}
              error={errors.audience?.message}
              customPlaceholder="e.g. hospital staff, book club"
            />
            <CustomSelectField
              label="Venue"
              name="venue_type"
              htmlFor="workshop_venue"
              control={form.control}
              options={venueTypeOptions}
              disabled={busy}
              error={errors.venue_type?.message}
              customPlaceholder="e.g. team lunch, wedding toast"
            />
            <CustomSelectField
              label="Rewrite goal"
              name="improvement_goal"
              htmlFor="workshop_goal"
              control={form.control}
              options={improvementGoalOptions}
              disabled={busy}
              error={errors.improvement_goal?.message}
              customPlaceholder="e.g. punchier ending"
            />
          </Disclosure>

          <FormActions
            isPending={tool.isPending}
            disabled={writer.isPending}
            error={tool.error}
            submitLabel="Review my joke"
            submitPendingLabel="Reading your joke…"
          />
        </form>
      }
      result={
        result ? (
          <ReviewResult
            result={result}
            outdated={joke.trim() !== result.joke.trim()}
            busy={busy}
            onUseRewrite={() => putInBox(result.review.rewritten_joke)}
            onPractise={() => onPractise(result.review.rewritten_joke)}
            onRegenerate={() => void submit()}
          />
        ) : (
          <EmptyState icon={Laugh} title="Your review appears here">
            <ol className="mx-auto max-w-xs list-inside list-decimal space-y-1 text-left">
              <li>Type or paste your joke.</li>
              <li>Review it: a score, what to fix, and a stronger version.</li>
              <li>Use the stronger version and review again, or practice telling it.</li>
            </ol>
            <p className="mt-2 italic">Example: &ldquo;{EXAMPLE_JOKE}&rdquo;</p>
          </EmptyState>
        )
      }
    />
  );
}
