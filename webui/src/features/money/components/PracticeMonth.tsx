"use client";
// Adopted design (design-lab, 2026-12-30). Differs on purpose: the month is a statement that prints one line per choice beside the decision, with the three balances in a strip above the decision on every width; each choice shows its money effect before it is picked; "Undo last choice" goes back one step; the finished month names its biggest spend, shows whether it was saved to the activity log (with retry), and links to My budget.

import Link from "next/link";
import { type ReactNode, useEffect, useRef, useState } from "react";
import { Receipt, Undo2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { FeaturePage } from "@/features/common/components/feature-page";
import { EmptyState, ErrorState, LoadingState } from "@/features/common/components/states";
import { finishPracticeAction } from "../actions";
import { biggestSpend, playMonth, priceLabel, START, statement, TURNS } from "../lib/practice";
import { MONEY_NOTE } from "../lib/topics";

const FAILED_SAVE = "This month could not be saved to your activity log. Your choices are still here, so try again.";

type SaveState = { phase: "idle" } | { phase: "saving" } | { phase: "saved" } | { phase: "failed"; message: string };

export function PracticeMonth({ header }: { header: ReactNode }) {
  const [picks, setPicks] = useState<number[]>([]);
  const [save, setSave] = useState<SaveState>({ phase: "idle" });
  const headingRef = useRef<HTMLHeadingElement>(null);
  const moved = useRef(false);
  // Counts each run of the save, so a late answer for an undone or restarted month is ignored.
  const run = useRef(0);

  const now = playMonth(picks);
  const turn = TURNS[picks.length];
  const lastNote = now.notes.at(-1);
  const lines = statement(picks);
  const spend = biggestSpend(picks);

  // Keyboard users lose their place when the buttons are replaced, so move focus to the new step heading.
  useEffect(() => {
    if (!moved.current) return;
    moved.current = false;
    headingRef.current?.focus();
  }, [picks.length]);

  async function record(finished: number[]) {
    const id = ++run.current;
    setSave({ phase: "saving" });
    const result = await finishPracticeAction(finished).catch(() => ({ ok: false as const, error: FAILED_SAVE }));
    if (id !== run.current) return;
    setSave(result.ok ? { phase: "saved" } : { phase: "failed", message: result.error });
  }

  function pick(index: number) {
    const next = [...picks, index];
    moved.current = true;
    setPicks(next);
    if (next.length === TURNS.length) void record(next);
  }

  function undo() {
    run.current++;
    moved.current = true;
    setPicks(picks.slice(0, -1));
    setSave({ phase: "idle" });
  }

  function playAgain() {
    run.current++;
    moved.current = true;
    setPicks([]);
    setSave({ phase: "idle" });
  }

  const balances = [
    ["To spend", now.cash],
    ["Savings", now.savings],
    ["Card debt", now.card],
  ] as const;

  const aside = (
    <section aria-labelledby="statement-title" className="space-y-3 rounded-xl border bg-card p-4 sm:p-5">
      <h2 id="statement-title" className="font-semibold">Month statement</h2>
      {lines.length === 0 ? (
        <EmptyState icon={Receipt} title="No choices yet">
          Each choice prints one line here, with the money left after it. For example: Pay day, put it into savings, 100 to savings, 600 to spend.
        </EmptyState>
      ) : (
        <ol className="divide-y text-sm">
          {lines.map((line, index) => (
            <li key={`${index}-${line.choice}`} className="grid grid-cols-[minmax(0,1fr)_auto] gap-x-3 gap-y-0.5 py-2">
              <span className="text-xs text-muted-foreground">{line.step}</span>
              <span className="text-xs tabular-nums text-muted-foreground">{line.change}</span>
              <span className="min-w-0 break-words">{line.choice}</span>
              <span className="font-semibold tabular-nums">{line.toSpend} to spend</span>
            </li>
          ))}
        </ol>
      )}
    </section>
  );

  return (
    <FeaturePage header={header} aside={aside} asideLabel="Month statement">
      <dl aria-label="Balances" className="grid grid-cols-3 gap-2 sm:gap-3">
        {balances.map(([label, value]) => (
          <div key={label} className="rounded-xl border bg-card p-3 sm:p-4">
            <dt className="text-xs text-muted-foreground">{label}</dt>
            <dd className="text-xl font-semibold tabular-nums sm:text-2xl">{value}</dd>
          </div>
        ))}
      </dl>
      <p className="-mt-2 text-xs text-muted-foreground">Invented person and amounts. Asha started with {START.savings} saved and {START.card} on a card.</p>

      <div className="space-y-4 rounded-xl border bg-card p-4 sm:p-5">
        <div className="flex min-w-0 items-center gap-3">
          <p className="text-xs text-muted-foreground">{turn ? `Step ${picks.length + 1} of ${TURNS.length}` : `Month over, ${TURNS.length} steps`}</p>
          <div className="flex gap-1" aria-hidden="true">
            {TURNS.map((_, index) => (
              <span key={index} className={`h-1.5 w-6 rounded-full ${index < picks.length ? "bg-primary" : index === picks.length ? "bg-primary/40" : "bg-muted"}`} />
            ))}
          </div>
        </div>

        {lastNote && <p role="status" className="rounded-lg bg-muted p-3 text-sm">{lastNote}</p>}

        {turn ? (
          <>
            <h2 ref={headingRef} tabIndex={-1} className="font-semibold outline-none">{turn.title}</h2>
            <p className="text-sm">{turn.story}</p>
            <ul className="grid gap-2" aria-label="Choices">
              {turn.choices.map((choice, index) => (
                <li key={choice.label}>
                  <Button type="button" variant="outline" className="h-auto min-h-11 w-full justify-between gap-3 py-2 text-left whitespace-normal" onClick={() => pick(index)}>
                    <span className="min-w-0 break-words">{choice.label}</span>
                    <span className="shrink-0 text-xs font-semibold tabular-nums text-muted-foreground">{priceLabel(choice)}</span>
                  </Button>
                </li>
              ))}
            </ul>
          </>
        ) : (
          <div className="space-y-3">
            <h2 ref={headingRef} tabIndex={-1} className="font-semibold outline-none">Month over</h2>
            <p className="text-sm">
              {now.borrowed > 0
                ? `The money ran out, so ${now.borrowed} went on the card. Try again and see which choice changes that most.`
                : `Asha reached the next pay day without borrowing, with ${now.cash} left over.`}
              {now.interest > 0 && ` The card charged ${now.interest} interest this month.`}
            </p>
            {spend && <p className="text-sm">Biggest spend: {spend.choice}, {spend.amount} ({spend.step}).</p>}

            {save.phase === "saving" && <LoadingState label="Saving this month to your activity log" />}
            {save.phase === "saved" && <p role="status" className="text-sm text-muted-foreground">Saved to today&apos;s activity log.</p>}
            {save.phase === "failed" && <ErrorState message={save.message} onRetry={() => void record(picks)} />}

            <div className="flex flex-wrap gap-2">
              <Button type="button" onClick={playAgain}>Play again</Button>
              <Button asChild variant="outline">
                <Link href="/personal/budget">Build this into My budget</Link>
              </Button>
            </div>
          </div>
        )}

        {picks.length > 0 && (
          <div>
            <Button type="button" variant="outline" onClick={undo}>
              <Undo2 aria-hidden="true" />
              Undo last choice
            </Button>
          </div>
        )}
      </div>

      <p className="text-xs text-muted-foreground">{MONEY_NOTE}</p>
    </FeaturePage>
  );
}
