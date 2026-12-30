"use client";
/** Parts of a question: the thing to remember, typed recall, and the marks for the set so far. */
import { useEffect, useState } from "react";
import { Check, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { checkDigits, cleanDigits } from "../lib/focus";
import type { Question } from "../lib/types";
import { FigureView } from "./FigureView";

export const focusOnMount = (node: HTMLElement | null) => node?.focus();

/** Shows the thing to remember, then hides it. */
export function Study({ study, untimed, onDone }: { study: NonNullable<Question["study"]>; untimed: boolean; onDone: () => void }) {
  useEffect(() => {
    if (untimed) return;
    const timer = window.setTimeout(onDone, study.ms);
    return () => window.clearTimeout(timer);
  }, [study, untimed, onDone]);
  return (
    <div className="space-y-4">
      <p ref={focusOnMount} tabIndex={-1} className="font-medium outline-none">
        Remember this{untimed ? "" : ` (hides after ${Math.round(study.ms / 1000)} seconds)`}.
      </p>
      <FigureView figure={study.figure} />
      <Button className="h-11 w-full sm:w-auto" onClick={onDone}>
        Hide and answer
      </Button>
    </div>
  );
}

/** Typed answer for digit memory. */
export function Recall({ expected, promptId, answered, onAnswer }: { expected: string; promptId: string; answered: boolean; onAnswer: (correct: boolean, typed: string, at: number) => void }) {
  const [value, setValue] = useState("");
  const empty = !cleanDigits(value);
  return (
    <form
      className="space-y-2"
      onSubmit={(event) => {
        event.preventDefault();
        if (!answered && !empty) onAnswer(checkDigits(value, expected), value, event.timeStamp);
      }}
    >
      <label htmlFor="think-digits" className="block text-sm font-medium">
        Your digits
      </label>
      <div className="flex flex-col gap-2 sm:flex-row">
        <input
          id="think-digits"
          ref={focusOnMount}
          type="text"
          inputMode="numeric"
          autoComplete="off"
          aria-describedby={promptId}
          value={value}
          readOnly={answered}
          maxLength={40}
          onChange={(event) => setValue(event.target.value)}
          className="h-11 w-full min-w-0 rounded-lg border-2 border-border bg-background px-3 font-mono text-lg tracking-widest outline-none focus-visible:ring-2 focus-visible:ring-ring sm:flex-1"
        />
        {!answered && (
          <Button type="submit" className="h-11" disabled={empty}>
            Check
          </Button>
        )}
      </div>
    </form>
  );
}

/** One mark per question: right, wrong, current or still to come. */
export function SetMarks({ length, current, results }: { length: number; current: number; results: readonly boolean[] }) {
  return (
    <div>
      <div aria-hidden="true" className="flex gap-1">
        {Array.from({ length }, (_, i) => (
          <span
            key={i}
            className={`flex h-6 min-w-0 flex-1 items-center justify-center rounded-sm border-2 ${
              results[i] === true ? "border-primary bg-primary text-primary-foreground" : results[i] === false ? "border-destructive text-destructive" : i === current ? "border-foreground" : "border-border"
            }`}
          >
            {results[i] === true && <Check className="size-4" />}
            {results[i] === false && <X className="size-4" />}
          </span>
        ))}
      </div>
      <p className="sr-only">
        {results.filter(Boolean).length} right out of {results.length} answered so far.
      </p>
    </div>
  );
}
