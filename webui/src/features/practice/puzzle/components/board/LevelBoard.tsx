/**
 * The start of a puzzle: an optional theme, then one tap on a level writes the puzzle.
 * The levels stand as a staircase, with the learner's record on each step.
 */
"use client";

import { AlertTriangle, Loader2, Shuffle } from "lucide-react";
import { useWatch, type UseFormReturn } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { InputField } from "@/features/learning/explainer/components/fields";
import { CustomSelectField } from "@/features/practice/components/fields/CustomSelectField";
import { Disclosure } from "@/features/practice/components/Disclosure";
import { cn } from "@/lib/utils";
import { cognitiveDomainOptions, puzzleTypeOptions } from "../../lib/options";
import { levelRecord } from "../../lib/progress";
import { difficultyLevels, RANDOM_CHOICE, type DifficultyLevel, type PuzzleFormValues, type PuzzleRound } from "../../types";

const LEVELS: Record<DifficultyLevel, { blurb: string; step: string }> = {
  novice: { blurb: "One idea to spot. A warm-up.", step: "lg:min-h-32" },
  intermediate: { blurb: "A few steps of reasoning.", step: "lg:min-h-40" },
  expert: { blurb: "Traps and longer chains.", step: "lg:min-h-48" },
  genius: { blurb: "Bring a pencil and patience.", step: "lg:min-h-56" },
};

interface LevelBoardProps {
  form: UseFormReturn<PuzzleFormValues>;
  rounds: readonly PuzzleRound[];
  suggested: DifficultyLevel;
  /** True while a puzzle is being written. */
  isPending: boolean;
  disabled: boolean;
  error: string | null;
  onStart: (level: DifficultyLevel | typeof RANDOM_CHOICE) => void;
}

export function LevelBoard({ form, rounds, suggested, isPending, disabled, error, onStart }: LevelBoardProps) {
  const [type, skill, level] = useWatch({ control: form.control, name: ["puzzle_type", "target_domain", "difficulty_level"] });
  const summary = [type, skill]
    .map((value, index) => (value === RANDOM_CHOICE ? `Any ${index === 0 ? "type" : "skill"}` : value || "Custom"))
    .join(" · ");
  const errors = form.formState.errors;

  return (
    <form
      noValidate
      className="space-y-4"
      onSubmit={(event) => {
        event.preventDefault();
        onStart(suggested);
      }}
    >
      <InputField
        label="Theme (optional)"
        htmlFor="puzzle_topic"
        className="h-11 text-base sm:h-11 lg:h-10"
        placeholder="e.g. Ancient Egypt, space travel"
        disabled={isPending}
        hint="Leave blank for a surprise."
        {...form.register("field_of_interest")}
        error={errors.field_of_interest?.message}
      />

      <fieldset disabled={disabled} className="space-y-2">
        <legend className="mb-2 text-base font-semibold">Pick a level to start</legend>
        <ul className="grid grid-cols-2 gap-2 lg:grid-cols-4 lg:items-end">
          {difficultyLevels.map((name, index) => {
            const record = levelRecord(rounds, name);
            const isSuggested = name === suggested;
            return (
              <li key={name}>
                <button
                  type="button"
                  onClick={() => onStart(name)}
                  className={cn(
                    "flex h-full w-full flex-col items-start justify-between gap-2 rounded-xl border p-3 sm:p-4 text-left outline-none transition-colors focus-visible:ring-3 focus-visible:ring-ring disabled:opacity-60 motion-reduce:transition-none",
                    LEVELS[name].step,
                    isSuggested ? "border-primary bg-primary/10 hover:bg-primary/20" : "border-border bg-card hover:border-primary/60 hover:bg-muted",
                  )}
                >
                  <span className="flex w-full flex-wrap items-center justify-between gap-1">
                    <span aria-hidden className="flex items-end gap-0.5">
                      {difficultyLevels.map((bar, barIndex) => (
                        <span
                          key={bar}
                          className={cn("w-1.5 rounded-sm", ["h-2", "h-3", "h-4", "h-5"][barIndex], barIndex <= index ? "bg-primary" : "bg-border")}
                        />
                      ))}
                    </span>
                    {isSuggested && (
                      <span className="rounded-full bg-primary px-2 py-0.5 text-xs font-medium text-primary-foreground">Suggested</span>
                    )}
                  </span>
                  <span>
                    <span className="block text-lg font-bold capitalize">{name}</span>
                    <span className="block text-sm text-muted-foreground">{LEVELS[name].blurb}</span>
                  </span>
                  <span className="text-xs text-muted-foreground">
                    {isPending && level === name ? (
                      <span className="flex items-center gap-1.5 text-foreground">
                        <Loader2 className="h-3.5 w-3.5 motion-safe:animate-spin" aria-hidden />
                        Writing…
                      </span>
                    ) : record.total > 0 ? (
                      `${record.solved} of ${record.total} solved`
                    ) : (
                      "Not tried yet"
                    )}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </fieldset>

      {error && (
        <p role="alert" className="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
          {error}
        </p>
      )}

      <div className="flex flex-col gap-2 sm:flex-row sm:items-start">
        <Button type="button" variant="outline" className="h-11 gap-2 sm:h-11 lg:h-9" disabled={disabled} onClick={() => onStart(RANDOM_CHOICE)}>
          <Shuffle className="h-4 w-4" aria-hidden />
          Surprise me with any level
        </Button>
        <Disclosure
          key={errors.puzzle_type || errors.target_domain ? "invalid" : "valid"}
          className="min-w-0 sm:flex-1"
          defaultOpen={Boolean(errors.puzzle_type || errors.target_domain)}
          title={
            <span>
              More options <span className="ml-1 text-xs font-normal capitalize text-muted-foreground">{summary}</span>
            </span>
          }
        >
          <div className="grid gap-3 sm:grid-cols-2">
            <CustomSelectField
              label="Puzzle Type"
              name="puzzle_type"
              htmlFor="puzzle_type"
              control={form.control}
              options={puzzleTypeOptions}
              disabled={isPending}
              customPlaceholder="e.g. Crossword, Nonogram, Riddle in rhyme"
              error={errors.puzzle_type?.message}
            />
            <CustomSelectField
              label="Thinking skill"
              name="target_domain"
              htmlFor="puzzle_domain"
              control={form.control}
              options={cognitiveDomainOptions}
              disabled={isPending}
              customPlaceholder="e.g. Memory, Pattern recognition"
              error={errors.target_domain?.message}
            />
          </div>
        </Disclosure>
      </div>

      <p className="text-xs text-muted-foreground">
        AI writes and checks each puzzle. Your theme, choices and answers are sent to your AI model.
      </p>
    </form>
  );
}
