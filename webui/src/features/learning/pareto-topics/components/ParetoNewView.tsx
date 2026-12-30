"use client";
// src/features/learning/pareto-topics/components/ParetoNewView.tsx
// Adopted design (design-lab, 2026-12-30). Differs on purpose: the empty form opens with three worked
// examples to click (they fill the field and goal) and says what comes back, so a first visit is not a
// blank form; the form and its saved draft, the Generate button and the AI notice work as before.
/**
 * New topic list page. The fields are kept in this browser until the list is made. A list is saved
 * on the server only when the topics come back, and then the page opens that list.
 */
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useState, useTransition, type FormEvent } from "react";
import { ArrowLeft, RotateCcw, Sparkles } from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import { VoiceInput, VoiceTextarea } from "@/features/voice";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import { OptionalFields } from "@/features/learning/explainer/components/OptionalFields";
import { FormSection } from "@/components/ui/form-layout";
import { createParetoListAction } from "../actions";
import { useLocalDraft } from "../hooks/useLocalDraft";
import { PARETO_DEFAULTS, PARETO_DRAFT_KEY, PARETO_EXAMPLES, PARETO_LEVEL_PRESETS } from "../options";
import { toParetoForm } from "../lib/normalise";
import { FIELD_MAX, GOAL_MAX, INSTRUCTIONS_MAX, LEVEL_MAX } from "../lib/validate";
import type { ParetoFormValues } from "../types";

export function ParetoNewView({ initialField = "" }: { initialField?: string }) {
  const router = useRouter();
  // A field passed by another tool fills the form, over the saved draft.
  const normalizeDraft = useCallback(
    (raw: unknown) => {
      const saved = toParetoForm(raw, PARETO_DEFAULTS);
      return initialField ? { ...saved, field: initialField.slice(0, FIELD_MAX) } : saved;
    },
    [initialField],
  );
  const [form, setForm] = useLocalDraft<ParetoFormValues>(PARETO_DRAFT_KEY, PARETO_DEFAULTS, normalizeDraft);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function update<K extends keyof ParetoFormValues>(key: K, value: ParetoFormValues[K]) {
    setForm((prev) => ({ ...prev, [key]: value }));
    setError(null);
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    startTransition(async () => {
      const result = await createParetoListAction(form).catch(() => null);
      if (!result?.ok) {
        setError(result?.error ?? "Could not reach the server. Try again.");
        return;
      }
      setForm(PARETO_DEFAULTS);
      router.push(`/learn/pareto-topics/${result.data.id}`);
    });
  }

  return (
    <form onSubmit={submit} className="mx-auto w-full max-w-2xl space-y-6">
      <div className="flex items-center justify-between gap-3">
        <Link href="/learn/pareto-topics" className={cn(buttonVariants({ variant: "ghost" }), "h-11 sm:h-11 md:h-8")}>
          <ArrowLeft className="size-4" />
          All topic lists
        </Link>
        <Button
          type="button"
          variant="ghost"
          className="h-11 sm:h-11 md:h-8"
          aria-label="Reset form"
          disabled={pending}
          onClick={() => {
            setForm(PARETO_DEFAULTS);
            setError(null);
          }}
        >
          <RotateCcw className="size-4" />
          Reset
        </Button>
      </div>

      {form.field.trim() === "" ? (
        <div className="space-y-3 rounded-xl border border-dashed border-border bg-card p-4">
          <p className="text-sm font-medium">Try an example</p>
          <div role="group" aria-label="Examples" className="flex flex-wrap gap-2">
            {PARETO_EXAMPLES.map((example) => (
              <Button
                key={example.field}
                type="button"
                variant="outline"
                size="sm"
                disabled={pending}
                onClick={() => {
                  update("field", example.field);
                  update("goal", example.goal);
                }}
              >
                {example.field}
              </Button>
            ))}
          </div>
          <p className="text-xs text-muted-foreground">
            You get a short list of core topics. Each has why it matters, key ideas, a rough share of the work, and the areas that can wait.
          </p>
        </div>
      ) : null}

      <FormSection title="Your field" description="New to it, or short on time? Start with the parts used most.">
        <div className="space-y-2">
          <Label htmlFor="pt-field">Field or subject</Label>
          <VoiceInput
            id="pt-field"
            className="h-11 sm:h-11 scroll-mb-40 md:h-8"
            placeholder="e.g. Data analysis"
            value={form.field}
            maxLength={FIELD_MAX}
            required
            disabled={pending}
            onChange={(event) => update("field", event.target.value)}
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="pt-level">Level to achieve</Label>
          <VoiceInput
            id="pt-level"
            className="h-11 sm:h-11 scroll-mb-40 md:h-8"
            list="pt-level-presets"
            placeholder="Choose a preset or type your own"
            value={form.level}
            maxLength={LEVEL_MAX}
            required
            disabled={pending}
            onChange={(event) => update("level", event.target.value)}
          />
          <datalist id="pt-level-presets">
            {PARETO_LEVEL_PRESETS.map((level) => (
              <option key={level} value={level} />
            ))}
          </datalist>
        </div>
      </FormSection>

      <OptionalFields>
        <div className="space-y-2">
          <Label htmlFor="pt-goal">Your goal</Label>
          <VoiceInput
            id="pt-goal"
            className="h-11 sm:h-11 scroll-mb-40 md:h-8"
            placeholder="e.g. Get a first job as an analyst"
            value={form.goal}
            maxLength={GOAL_MAX}
            required
            disabled={pending}
            onChange={(event) => update("goal", event.target.value)}
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="pt-instructions">Instructions (optional)</Label>
          <VoiceTextarea
            id="pt-instructions"
            className="scroll-mb-40"
            placeholder="e.g. Only free tools and courses"
            value={form.instructions}
            maxLength={INSTRUCTIONS_MAX}
            disabled={pending}
            rows={4}
            onChange={(event) => update("instructions", event.target.value)}
          />
        </div>
      </OptionalFields>

      <p className="text-xs text-muted-foreground">
        The field, goal, level and instructions are sent to the AI model in your settings to make the topics.
      </p>

      <div className="sticky bottom-0 z-10 -mx-1 space-y-2 border-t border-border/60 bg-background/95 px-1 pb-[max(0.5rem,env(safe-area-inset-bottom))] pt-3 backdrop-blur">
        {error ? (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        ) : null}
        <p role="status" className={pending ? "text-sm text-muted-foreground" : "sr-only"}>
          {pending ? "Generating topics. This can take a minute. Your fields are kept." : ""}
        </p>
        <Button type="submit" className="h-11 w-full sm:h-11 md:h-9" disabled={pending}>
          <Sparkles className="size-4" />
          {pending ? "Generating topics…" : "Generate topics"}
        </Button>
      </div>
    </form>
  );
}
