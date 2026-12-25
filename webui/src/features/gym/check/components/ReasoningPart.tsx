"use client";
/** Part 4: a few fixed-level items from the Think generators, with no feedback between them. */
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { FigureView } from "@/features/gym/think/components/FigureView";
import type { Question } from "@/features/gym/think/lib/types";
import { reasoningItems, REASONING_ITEMS, type Tally } from "../lib/check";
import { focusOnMount, newSeed, PartHeading } from "./shared";

export function ReasoningPart({ onDone }: { onDone: (score: Tally | null) => void }) {
  const [items, setItems] = useState<Question[] | null>(null);
  const [index, setIndex] = useState(0);
  const [correct, setCorrect] = useState(0);

  if (!items) {
    return (
      <div className="space-y-4">
        <PartHeading>Part 4 of 4: Reasoning</PartHeading>
        <p>{REASONING_ITEMS} short puzzles, with no time limit. Pick one answer for each. If unsure, make your best guess.</p>
        <div className="flex flex-col gap-2 sm:flex-row">
          <Button className="h-11" onClick={() => setItems(reasoningItems(newSeed()))}>
            Start
          </Button>
          <Button variant="ghost" className="h-11" onClick={() => onDone(null)}>
            Skip this part
          </Button>
        </div>
      </div>
    );
  }

  const question = items[index];
  const choose = (choice: number) => {
    const total = correct + (choice === question.answer ? 1 : 0);
    if (index + 1 === items.length) return onDone({ correct: total, total: items.length });
    setCorrect(total);
    setIndex(index + 1);
  };

  return (
    <div key={index} className="space-y-4">
      <p className="text-sm text-muted-foreground">
        Puzzle {index + 1} of {items.length}
      </p>
      <h2 ref={focusOnMount} tabIndex={-1} className="font-semibold outline-none">
        {question.prompt}
      </h2>
      {question.figure && <FigureView figure={question.figure} />}
      <ul className="grid grid-cols-2 gap-3">
        {question.options.map((option, i) => (
          <li key={i} className="min-w-0">
            <button
              type="button"
              onClick={() => choose(i)}
              className="flex h-full min-h-14 w-full items-center justify-center rounded-lg border-2 border-border p-2 outline-none hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring"
            >
              {option.figure ? <FigureView figure={option.figure} /> : <span className="break-words">{option.text}</span>}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
