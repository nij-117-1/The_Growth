// src/features/learning/challenges/components/AnswerPanel.tsx
/** Where the learner writes an answer and gets it checked against the success criteria. */
"use client";

import { useId, type FormEvent } from "react";
import { CircleCheck, CircleX, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { MarkdownContent } from "@/components/ui/markdown-content";
import { Textarea } from "@/components/ui/textarea";
import type { ChallengeGiverState } from "../hooks/useChallengeGiver";
import { ANSWER_MAX } from "../lib/validate";
import type { Challenge } from "../types";

export function AnswerPanel({
  challenge,
  index,
  giver,
}: {
  challenge: Challenge;
  index: number;
  giver: ChallengeGiverState;
}) {
  const id = useId();
  const key = giver.idOf(challenge);
  const checking = giver.checkingId === key;
  const error = giver.checkError?.id === key ? giver.checkError.message : null;
  const { feedback } = challenge;
  const empty = challenge.answer.trim() === "";

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!empty && giver.checkingId === null) void giver.checkAnswer(challenge);
  }

  return (
    <form onSubmit={submit} className="space-y-2">
      <Label htmlFor={id}>Your answer</Label>
      <Textarea
        id={id}
        rows={4}
        maxLength={ANSWER_MAX}
        value={challenge.answer}
        placeholder="Write your solution, code or explanation here"
        aria-describedby={`${id}-hint`}
        aria-invalid={error ? true : undefined}
        onChange={(event) => giver.setAnswer(index, event.target.value)}
        onKeyDown={(event) => {
          if (event.key === "Enter" && (event.ctrlKey || event.metaKey)) {
            event.preventDefault();
            event.currentTarget.form?.requestSubmit();
          }
        }}
      />
      <div className="flex flex-wrap items-center gap-2">
        <Button type="submit" className="h-11 sm:h-11 md:h-8 max-md:w-full" disabled={empty || giver.checkingId !== null}>
          {checking ? <Loader2 className="motion-safe:animate-spin" /> : <CircleCheck />}
          {checking ? "Checking…" : feedback ? "Check again" : "Check my answer"}
        </Button>
        <p id={`${id}-hint`} className="min-w-0 flex-1 max-md:basis-full text-xs text-muted-foreground">
          Your answer is saved and sent to an AI model when you check it.
        </p>
      </div>
      {error ? (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      ) : null}
      <p role="status" className="sr-only">
        {checking ? "Checking your answer" : ""}
      </p>
      {feedback ? (
        <section aria-label="Answer check" className="space-y-3 rounded-md border bg-muted/30 p-3 text-sm">
          <p className="flex items-center gap-2 font-semibold">
            {feedback.passed ? (
              <CircleCheck className="size-4 text-primary" aria-hidden />
            ) : (
              <CircleX className="size-4 text-destructive" aria-hidden />
            )}
            {feedback.passed ? "Passed" : "Not there yet"}
          </p>
          {feedback.criteria.length > 0 ? (
            <ul className="space-y-2">
              {feedback.criteria.map((item, i) => (
                <li key={`${item.criterion}-${i}`} className="flex gap-2">
                  {item.met ? (
                    <CircleCheck className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden />
                  ) : (
                    <CircleX className="mt-0.5 size-4 shrink-0 text-destructive" aria-hidden />
                  )}
                  <div className="min-w-0">
                    <p className="font-medium">
                      <span className="sr-only">{item.met ? "Met: " : "Not met: "}</span>
                      {item.criterion}
                    </p>
                    <p className="text-muted-foreground">{item.comment}</p>
                  </div>
                </li>
              ))}
            </ul>
          ) : null}
          {feedback.summary ? <MarkdownContent content={feedback.summary} listen={false} /> : null}
          {feedback.nextStep ? (
            <div>
              <p className="font-semibold">Next step</p>
              <MarkdownContent content={feedback.nextStep} listen={false} />
            </div>
          ) : null}
          <p className="text-xs text-muted-foreground">
            AI check of what you wrote. It does not run code, and it can be wrong.
          </p>
        </section>
      ) : null}
    </form>
  );
}
