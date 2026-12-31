"use client";
/** One question at a time: type, check, then the method (train mode after a hint or a miss). */
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import type { Concept } from "../lib/concept";
import { checkAnswer, current, nextQuestion, showHint, typeAnswer, type Round } from "../lib/round";

export function RoundPanel({ round, concept, onFinish, onStop }: { round: Round; concept: Concept | null; onFinish: (round: Round) => void; onStop: () => void }) {
  const [state, setState] = useState<Round>(round);
  // When the current question appeared. Set in an effect, so the clock is never read during render.
  const shownAt = useRef(0);
  const input = useRef<HTMLInputElement>(null);
  const q = current(state);
  const isSmart = state.mode === "smart";
  const total = state.questions.length;
  const number = state.index + 1;
  const last = state.index === total - 1;
  // Train mode shows the method after a hint or a miss. Test and smart rounds show it only at the end.
  const showMethod = state.checked !== null && state.mode === "train" && (state.hinted || state.checked === false);

  // Each new question: start the timer and focus the answer box. Refs only, no state change.
  useEffect(() => {
    shownAt.current = performance.now();
    input.current?.focus();
  }, [state.index]);

  const check = () => {
    if (state.checked !== null) return;
    const ms = performance.now() - shownAt.current;
    setState((s) => checkAnswer(s, ms));
  };

  const next = () => {
    const following = nextQuestion(state);
    if (following) setState(following);
    else onFinish(state);
  };

  return (
    <section aria-labelledby="round-title" className="space-y-4 rounded-lg border border-border bg-card p-6">
      <header className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="round-title" className="text-lg font-semibold">
          {isSmart || !concept ? "Smart test" : concept.title}
        </h2>
        <p className="text-sm text-muted-foreground" role="status">
          Question {number} of {total}
          {state.mode === "test" || isSmart ? " · no hints" : ""}
        </p>
      </header>

      <div className="rounded-md bg-muted/40 p-5">
        <p className="text-xl font-medium">{q.prompt}</p>
        {!isSmart && concept && <p className="mt-1 text-xs text-muted-foreground">Level {q.level}</p>}
      </div>

      {state.checked === null && (
        <form
          className="space-y-3"
          onSubmit={(e) => {
            e.preventDefault();
            check();
          }}
        >
          <label htmlFor="round-answer" className="block text-sm font-medium">
            Your answer
          </label>
          <input
            id="round-answer"
            ref={input}
            inputMode="decimal"
            autoComplete="off"
            value={state.typed}
            onChange={(e) => setState((s) => typeAnswer(s, e.target.value))}
            className="min-h-11 w-full max-w-xs rounded-md border border-input bg-background px-3 text-lg"
            placeholder="Type a number"
          />
          <div className="flex flex-wrap gap-2">
            <Button type="submit" className="min-h-11">
              Check
            </Button>
            {state.mode === "train" && !state.hinted && (
              <Button type="button" variant="outline" className="min-h-11" onClick={() => setState((s) => showHint(s))}>
                Show me the method first
              </Button>
            )}
            <Button type="button" variant="ghost" className="min-h-11" onClick={onStop}>
              Stop without saving
            </Button>
          </div>
          {state.mode === "train" && state.hinted && <p className="text-sm text-muted-foreground">Answers after a hint are practice: they are shown, but do not move your level.</p>}
        </form>
      )}

      {state.checked !== null && (
        <div className="space-y-3">
          <p role="status" className={`text-lg font-medium ${state.checked ? "" : "text-destructive"}`}>
            {state.checked ? "Right." : `Not quite. The answer is ${q.answerText}.`}
          </p>
          {showMethod && (
            <ol className="list-decimal space-y-1 rounded-md border border-border p-4 pl-8 text-sm">
              {q.steps.map((step, i) => (
                <li key={i}>{step}</li>
              ))}
            </ol>
          )}
          <Button className="min-h-11" onClick={next}>
            {last ? "See result" : "Next question"}
          </Button>
        </div>
      )}
    </section>
  );
}
