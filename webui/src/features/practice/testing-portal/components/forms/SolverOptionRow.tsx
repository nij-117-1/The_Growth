// src/features/practice/testing-portal/components/forms/SolverOptionRow.tsx
/**
 * One option of the MCQ solver: the letter button is the user's guess for that option, the field is
 * the option text. Putting the guess on the same row removes a separate guess section, so the
 * guess is one tap away on desktop and phone. After a solve, the row shows the correct option or
 * the user's wrong pick.
 */
"use client";

import type { UseFormRegisterReturn } from "react-hook-form";
import { Check, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { InputField } from "@/features/learning/explainer/components/fields";
import { OPTION_MARK_LABEL, type OptionMark } from "../../lib/option-marks";

interface SolverOptionRowProps {
  letter: string;
  register: UseFormRegisterReturn;
  error?: string;
  disabled: boolean;
  /** The user's guess is this letter. */
  picked: boolean;
  onPick: () => void;
  /** Set once a result exists: the correct option, or the user's wrong pick. */
  mark: OptionMark | null;
  /** Id of the line that explains the guess buttons. */
  guessHintId: string;
}

export function SolverOptionRow({ letter, register, error, disabled, picked, onPick, mark, guessHintId }: SolverOptionRowProps) {
  const fieldId = `solver_option_${letter.toLowerCase()}`;
  return (
    <div className="flex items-start gap-2">
      <Button
        type="button"
        variant={picked ? "default" : "outline"}
        aria-pressed={picked}
        aria-describedby={guessHintId}
        title={picked ? `Your guess is ${letter}. Press to clear.` : `Guess ${letter}`}
        disabled={disabled}
        className="mt-6 size-11 shrink-0 lg:mt-[1.4rem] lg:size-9"
        onClick={onPick}
      >
        {letter}
      </Button>
      <div className="min-w-0 flex-1">
        <InputField
          label={`Option ${letter}`}
          htmlFor={fieldId}
          disabled={disabled}
          voice={false}
          error={error}
          {...register}
        />
      </div>
      {mark && (
        <span
          className={
            mark === "correct"
              ? "mt-6 inline-flex size-8 shrink-0 items-center justify-center rounded-full bg-success/15 text-success lg:mt-[1.4rem]"
              : "mt-6 inline-flex size-8 shrink-0 items-center justify-center rounded-full bg-destructive/10 text-destructive lg:mt-[1.4rem]"
          }
        >
          {mark === "correct" ? <Check className="h-4 w-4" aria-hidden /> : <X className="h-4 w-4" aria-hidden />}
          <span className="sr-only">{OPTION_MARK_LABEL[mark]}</span>
        </span>
      )}
    </div>
  );
}
