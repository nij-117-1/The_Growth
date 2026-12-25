"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { finishPracticeAction } from "../actions";
import { playMonth, START, TURNS } from "../lib/practice";

export function PracticeMonth() {
  const [picks, setPicks] = useState<number[]>([]);
  const now = playMonth(picks);
  const turn = TURNS[picks.length];
  const lastNote = now.notes.at(-1);

  function pick(index: number) {
    const next = [...picks, index];
    setPicks(next);
    if (next.length === TURNS.length) void finishPracticeAction(next).catch(() => undefined);
  }

  return (
    <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
      <div className="space-y-3 rounded-xl border bg-card p-4" aria-live="polite">
        {lastNote && <p className="rounded-lg bg-muted p-3 text-sm">{lastNote}</p>}
        {turn ? (
          <>
            <p className="text-xs text-muted-foreground">Step {picks.length + 1} of {TURNS.length}</p>
            <h2 className="font-semibold">{turn.title}</h2>
            <p className="text-sm">{turn.story}</p>
            <div className="flex flex-col gap-2">
              {turn.choices.map((choice, index) => (
                <Button key={choice.label} type="button" variant="outline" className="h-auto min-h-11 justify-start py-2 text-left whitespace-normal" onClick={() => pick(index)}>
                  {choice.label}
                </Button>
              ))}
            </div>
          </>
        ) : (
          <>
            <h2 className="font-semibold">Month over</h2>
            <p className="text-sm">
              {now.borrowed > 0
                ? `The money ran out, so ${now.borrowed} went on the card. Try again and see which choice changes that most.`
                : `Asha reached the next pay day without borrowing, with ${now.cash} left over.`}
              {now.interest > 0 && ` The card charged ${now.interest} interest this month.`}
            </p>
            <Button type="button" className="min-h-11" onClick={() => setPicks([])}>Play again</Button>
          </>
        )}
      </div>
      <dl className="space-y-2 rounded-xl border bg-card p-4 text-sm">
        {[
          ["To spend", now.cash],
          ["Savings", now.savings],
          ["Card debt", now.card],
        ].map(([label, value]) => (
          <div key={label} className="flex justify-between gap-2">
            <dt className="text-muted-foreground">{label}</dt>
            <dd className="font-semibold tabular-nums">{value}</dd>
          </div>
        ))}
        <p className="text-xs text-muted-foreground">Invented person and amounts. Asha started with {START.savings} saved and {START.card} on a card.</p>
      </dl>
    </div>
  );
}
