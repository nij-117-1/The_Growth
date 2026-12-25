/** One multiple-choice question, checked in the browser against the answer key. */
"use client";

import { Check, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface Props {
  question: string;
  options: string[];
  answer: string;
  picked: string | null;
  onPick: (option: string) => void;
}

export function ChoiceQuestion({ question, options, answer, picked, onPick }: Props) {
  return (
    <fieldset className="space-y-2">
      <legend className="mb-2 text-sm font-medium" dir="auto">{question}</legend>
      {options.map((option) => {
        const right = picked !== null && option === answer;
        const wrong = picked === option && option !== answer;
        return (
          <Button
            key={option}
            type="button"
            variant="outline"
            aria-pressed={picked === option}
            aria-disabled={picked !== null}
            onClick={() => picked === null && onPick(option)}
            className={cn(
              "h-auto min-h-11 w-full justify-start gap-2 whitespace-normal text-left md:min-h-10",
              right && "border-success",
              wrong && "border-destructive",
            )}
          >
            {right && <Check className="size-4 shrink-0 text-success" aria-hidden />}
            {wrong && <X className="size-4 shrink-0 text-destructive" aria-hidden />}
            <span dir="auto">{option}</span>
            {(right || wrong) && <span className="sr-only">{right ? "(correct answer)" : "(your answer, not correct)"}</span>}
          </Button>
        );
      })}
      {picked !== null && (
        <p role="status" className="text-sm font-medium">
          {picked === answer ? "Correct." : "Not quite. The correct answer is marked."}
        </p>
      )}
    </fieldset>
  );
}
