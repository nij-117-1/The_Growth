/**
 * Setup for a simulation: why it exists, one worked example, and the few choices that matter.
 * Everything defaults to "Random", so one press starts a meeting.
 */
"use client";

import { useWatch, type UseFormReturn } from "react-hook-form";
import { AlertTriangle, ArrowLeft, Loader2, Play } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Disclosure } from "@/features/practice/components/Disclosure";
import { CustomSelectField } from "@/features/practice/components/fields/CustomSelectField";
import {
  difficultyHelp,
  difficultyOptions,
  industryOptions,
  learningFocusHelp,
  learningFocusOptions,
  narrativeArcOptions,
  roleOptions,
} from "../../lib/options";
import { RANDOM_CHOICE, type ScenarioFormValues } from "../../types";

/** Help under a select: the preset's explanation, or a note for custom text. */
function helpFor(map: Record<string, string>, value: string): string {
  return map[value] ?? "Your own wording. The model will follow it as written.";
}

interface SetupFormProps {
  form: UseFormReturn<ScenarioFormValues>;
  isPending: boolean;
  error: string | null;
  hasSimulation: boolean;
  onStart: (values: ScenarioFormValues) => void;
  onStop: () => void;
  onBack: () => void;
}

export function SetupForm({ form, isPending, error, hasSimulation, onStart, onStop, onBack }: SetupFormProps) {
  const { control } = form;
  const { errors } = form.formState;
  const [focus, difficulty, role, industry] = useWatch({
    control,
    name: ["learning_focus", "difficulty_level", "user_role", "industry_context"],
  });
  const hasMore = role !== RANDOM_CHOICE || industry !== RANDOM_CHOICE;
  const field = { control, disabled: isPending };

  return (
    <div className="mx-auto w-full max-w-2xl space-y-4">
      {hasSimulation && (
        <Button type="button" variant="ghost" className="h-11 max-lg:h-11! gap-2 px-2 lg:h-9" onClick={onBack} disabled={isPending}>
          <ArrowLeft className="h-4 w-4" aria-hidden />
          Back to your meeting
        </Button>
      )}

      <header className="space-y-1">
        <h1 className="text-xl font-bold tracking-tight sm:text-2xl">Executive EQ Simulator</h1>
        <p className="text-sm text-muted-foreground">
          Practise holding your position in senior meetings without burning the relationship: say what you mean
          through subtext, then see how it landed.
        </p>
      </header>

      <div className="space-y-2 rounded-lg border border-border bg-muted/40 p-3 text-sm">
        <p className="text-xs font-semibold text-muted-foreground">Example</p>
        <p>
          <span className="font-medium">They ask:</span> “Is the launch still on for Friday?”
        </p>
        <p>
          <span className="font-medium">Too blunt:</span> “No, we found a serious bug.”
        </p>
        <p>
          <span className="font-medium">With subtext:</span> “We won’t put our name on anything that isn’t ready.
          You’ll have a firm date from me tomorrow.”
        </p>
      </div>

      <Card className="max-lg:overflow-visible">
        <CardContent className="p-4 sm:p-5">
          <form onSubmit={form.handleSubmit(onStart)} className="space-y-4 max-lg:[&_input]:scroll-mb-20 max-lg:[&_textarea]:scroll-mb-20 max-lg:[&_[data-slot=select-trigger]]:h-11!" noValidate>
            <CustomSelectField
              {...field}
              label="What do you need to pull off?"
              name="narrative_arc"
              htmlFor="eq_arc"
              options={narrativeArcOptions}
              customPlaceholder="e.g. Tell my director the team is overloaded"
              error={errors.narrative_arc?.message}
            />
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <CustomSelectField
                {...field}
                label="Skill to practise"
                name="learning_focus"
                htmlFor="eq_focus"
                options={learningFocusOptions}
                customPlaceholder="e.g. Delivering bad news to a peer"
                hint={helpFor(learningFocusHelp, focus)}
                error={errors.learning_focus?.message}
              />
              <CustomSelectField
                {...field}
                label="Difficulty"
                name="difficulty_level"
                htmlFor="eq_difficulty"
                options={difficultyOptions}
                customPlaceholder="e.g. Friendly but skeptical"
                hint={helpFor(difficultyHelp, difficulty)}
                error={errors.difficulty_level?.message}
              />
            </div>
            <Disclosure
              title={hasMore ? "Your role and industry (set)" : "Your role and industry (optional)"}
              className="max-lg:[&>summary]:min-h-11"
            >
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <CustomSelectField
                  {...field}
                  label="Your role"
                  name="user_role"
                  htmlFor="eq_role"
                  options={roleOptions}
                  customPlaceholder="e.g. Head of Procurement"
                  error={errors.user_role?.message}
                />
                <CustomSelectField
                  {...field}
                  label="Industry"
                  name="industry_context"
                  htmlFor="eq_industry"
                  options={industryOptions}
                  customPlaceholder="e.g. Aerospace, Telecoms"
                  error={errors.industry_context?.message}
                />
              </div>
            </Disclosure>

            {error && (
              <p role="alert" className="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
                {error}
              </p>
            )}

            {/* Phones: the start button stays at the bottom of the screen while the choices are scrolled. */}
            <div className="max-lg:sticky max-lg:bottom-0 max-lg:z-10 max-lg:-mx-1 max-lg:bg-card max-lg:px-1 max-lg:pt-2 max-lg:pb-[max(0.5rem,env(safe-area-inset-bottom))]">
              <Button type="submit" size="lg" className="h-12 max-lg:h-12! w-full gap-2 text-base lg:h-10 lg:text-sm" disabled={isPending}>
                {isPending ? (
                  <Loader2 className="h-4 w-4 motion-safe:animate-spin" aria-hidden />
                ) : (
                  <Play className="h-4 w-4" aria-hidden />
                )}
                {isPending ? "Setting the scene…" : "Start the meeting"}
              </Button>
            </div>
            {isPending && (
              <Button type="button" variant="ghost" className="h-11 max-lg:h-11! w-full lg:h-9" onClick={onStop}>
                Stop waiting
              </Button>
            )}
            <p role="status" className="sr-only">
              {isPending ? "Setting the scene." : ""}
            </p>
            <p className="text-xs text-muted-foreground">
              The meeting and coaching are AI-generated. Your choices and replies are sent to the AI model, so leave out
              personal or confidential details.
            </p>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
