"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { addMoneyPathAction } from "../actions";
import { QUESTIONS, startLadder } from "../lib/check";

export function StartCheck() {
  const [answers, setAnswers] = useState<boolean[]>([]);
  const [shown, setShown] = useState(false);
  const [pathNote, setPathNote] = useState<"" | "added" | string>("");
  const [pending, startTransition] = useTransition();
  const ladder = startLadder(answers);

  const addPath = () =>
    startTransition(async () => {
      const result = await addMoneyPathAction().catch(() => null);
      setPathNote(result?.ok ? "added" : (result?.error ?? "Could not reach the server. Try again."));
    });

  return (
    <div className="space-y-4">
      <form
        className="space-y-3 rounded-xl border bg-card p-4"
        onSubmit={(event) => {
          event.preventDefault();
          setShown(true);
        }}
      >
        <h2 className="font-semibold">Where do I start?</h2>
        <p className="text-sm text-muted-foreground">Tick what is true today. No amounts, and nothing is saved.</p>
        <ul>
          {QUESTIONS.map((question, index) => (
            <li key={question.text}>
              <label className="flex min-h-11 cursor-pointer items-center gap-3 text-sm">
                <input
                  type="checkbox"
                  className="size-5 shrink-0 accent-primary"
                  checked={answers[index] === true}
                  onChange={(event) => {
                    const next = [...answers];
                    next[index] = event.target.checked;
                    setAnswers(next);
                    setShown(false);
                  }}
                />
                {question.text}
              </label>
            </li>
          ))}
        </ul>
        <Button type="submit" className="min-h-11">Show my first step</Button>
        <div role="status">
          {shown && (
            <p className="text-sm">
              Start with{" "}
              <Link href={`/skills/${ladder.id}`} className="font-semibold underline underline-offset-4">
                {ladder.title}
              </Link>
              . One small step at a time is enough.
            </p>
          )}
        </div>
      </form>

      <section className="space-y-2 rounded-xl border bg-card p-4">
        <h2 className="font-semibold">Make it a goal</h2>
        <p className="text-sm text-muted-foreground">Adds a money path beside your other paths. The one you are working on stays selected.</p>
        {pathNote === "added" ? (
          <p role="status" className="text-sm">
            Your money path is ready.{" "}
            <Link href="/path/map" className="underline underline-offset-4">Open the path map</Link>
          </p>
        ) : (
          <Button type="button" variant="outline" className="min-h-11" disabled={pending} onClick={addPath}>
            {pending ? "Adding" : "Add a money path"}
          </Button>
        )}
        {pathNote && pathNote !== "added" && <p role="alert" className="text-sm text-destructive">{pathNote}</p>}
      </section>
    </div>
  );
}
