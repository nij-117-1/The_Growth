"use client";

import Link from "next/link";
import { useEffect, useRef, useState, useTransition } from "react";
import { Button, buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { addMoneyPathAction } from "../actions";
import { QUESTIONS, walkCheck } from "../lib/check";

// Adopted design (design-lab, 2026-12-30). Differs on purpose: one question at a time with Yes, No and
// Not sure buttons instead of eight ticked boxes; the walk stops at the first no, so most people answer
// two or three questions; the result card names the first step, says why, and links to the money page
// where to act on it; "Change last answer" and "Start again" sit beside it; nothing is sent to a model.

export function StartCheck() {
  // answers[i] is true for yes, false for no or not sure. Asked in order, so the length is the count so far.
  const [answers, setAnswers] = useState<boolean[]>([]);
  const [pathNote, setPathNote] = useState<"" | "added" | string>("");
  const [pending, startTransition] = useTransition();
  const questionRef = useRef<HTMLParagraphElement>(null);
  const resultRef = useRef<HTMLHeadingElement>(null);
  const moveFocus = useRef(false);

  const state = walkCheck(answers);

  // Move focus to the new question or result after a button press, so a screen reader announces it.
  // Not on first paint, so the page does not jump.
  const done = state.done;
  useEffect(() => {
    if (!moveFocus.current) return;
    moveFocus.current = false;
    (done ? resultRef.current : questionRef.current)?.focus();
  }, [done, answers.length]);

  const answer = (value: boolean) => {
    moveFocus.current = true;
    setAnswers((current) => [...current, value]);
  };
  const changeLast = () => {
    moveFocus.current = true;
    setAnswers((current) => current.slice(0, -1));
  };
  const restart = () => {
    moveFocus.current = true;
    setAnswers([]);
  };

  const addPath = () =>
    startTransition(async () => {
      const result = await addMoneyPathAction().catch(() => null);
      setPathNote(result?.ok ? "added" : (result?.error ?? "Could not reach the server. Try again."));
    });

  const asked = answers.length;
  const percent = Math.round((asked / QUESTIONS.length) * 100);

  return (
    <div className="space-y-4">
      <section aria-labelledby="start-heading" className="space-y-4 rounded-xl border bg-card p-4">
        <div className="space-y-1">
          <h2 id="start-heading" className="font-semibold">Where do I start?</h2>
          <p className="text-sm text-muted-foreground">
            {asked === 0
              ? "Answer one question at a time. No amounts, and nothing is saved. For example, a no to the first question gives Know where your money goes."
              : "No amounts, and nothing is saved. Stop at the first no to get your step."}
          </p>
        </div>

        <div className="space-y-1">
          <p className="text-xs text-muted-foreground">
            {state.done
              ? state.index === null
                ? `All ${QUESTIONS.length} questions answered`
                : `Stopped at question ${state.index + 1} of ${QUESTIONS.length}`
              : `Question ${state.index + 1} of ${QUESTIONS.length}`}
          </p>
          <div
            role="progressbar"
            aria-label="Questions answered"
            aria-valuemin={0}
            aria-valuemax={QUESTIONS.length}
            aria-valuenow={asked}
            aria-valuetext={`${asked} of ${QUESTIONS.length} answered`}
            className="h-2 overflow-hidden rounded-full bg-muted"
          >
            <div className="h-full bg-primary transition-[width] motion-reduce:transition-none" style={{ width: `${percent}%` }} />
          </div>
        </div>

        {!state.done && (
          <div className="space-y-3">
            <p ref={questionRef} tabIndex={-1} className="text-base font-medium outline-none">
              {QUESTIONS[state.index].text}
            </p>
            <div role="group" aria-label={`Answer for: ${QUESTIONS[state.index].text}`} className="flex flex-wrap gap-2">
              <Button type="button" onClick={() => answer(true)} className="min-w-24 flex-1 sm:flex-none">
                Yes
              </Button>
              <Button type="button" variant="outline" onClick={() => answer(false)} className="min-w-24 flex-1 sm:flex-none">
                No
              </Button>
              <Button type="button" variant="outline" onClick={() => answer(false)} className="min-w-24 flex-1 sm:flex-none">
                Not sure
              </Button>
            </div>
            <p className="text-xs text-muted-foreground">Not sure counts as no. You start one step earlier, to be safe.</p>
            {asked > 0 && (
              <Button type="button" variant="ghost" onClick={changeLast}>
                Back to the last question
              </Button>
            )}
          </div>
        )}

        {state.done && (
          <div className="space-y-3">
            <p className="text-sm text-muted-foreground">Your first step</p>
            <h3 ref={resultRef} tabIndex={-1} className="text-lg font-semibold outline-none">
              {state.ladder.title}
            </h3>
            <p className="text-sm">{state.ladder.why}</p>
            {state.index !== null && (
              <p className="text-xs text-muted-foreground">Because you answered no or not sure to: &ldquo;{QUESTIONS[state.index].text}&rdquo;</p>
            )}
            <div className="flex flex-wrap gap-2">
              <Link href={state.ladder.place.href} className={cn(buttonVariants({ variant: "default" }), "min-h-11 flex-1 sm:flex-none")}>
                {state.ladder.place.label}
              </Link>
              <Button type="button" variant="outline" onClick={changeLast}>
                Change last answer
              </Button>
              <Button type="button" variant="ghost" onClick={restart}>
                Start again
              </Button>
            </div>
          </div>
        )}
      </section>

      <section aria-labelledby="goal-heading" className="space-y-2 rounded-xl border bg-card p-4">
        <h2 id="goal-heading" className="font-semibold">Make it a goal</h2>
        <p className="text-sm text-muted-foreground">Adds a money path beside your other paths. The one you are working on stays selected.</p>
        {pathNote === "added" ? (
          <p role="status" className="text-sm">
            Your money path is ready.{" "}
            <Link href="/path/map" className="underline underline-offset-4">Open the path map</Link>
          </p>
        ) : (
          <Button type="button" variant="outline" disabled={pending} onClick={addPath}>
            {pending ? "Adding" : "Add a money path"}
          </Button>
        )}
        {pathNote && pathNote !== "added" && <p role="alert" className="text-sm text-destructive">{pathNote}</p>}
      </section>
    </div>
  );
}
