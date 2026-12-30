/** One question: typed answer, an optional first step, then the worked steps. */
import { Check, Lightbulb, X } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { formatAnswer, type Round } from "../lib/round";
import { parseAnswer, TOPIC_INFO } from "../lib/topics";
import { DataChart } from "./DataChart";

export const focusOnMount = (node: HTMLElement | null) => node?.focus();

interface Props {
  round: Round;
  onType: (typed: string) => void;
  onHint: () => void;
  onCheck: () => void;
  onNext: () => void;
  onPause: () => void;
  onDiscard: () => void;
}

export function QuestionCard({ round, onType, onHint, onCheck, onNext, onPause, onDiscard }: Props) {
  const [problem, setProblem] = useState("");
  const { question, checked, index, queue } = round;
  const fraction = question.unit.startsWith("fraction");

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    if (checked !== null) return;
    if (parseAnswer(round.typed) === null) return setProblem("Type a number, such as 12, 0.5 or 3/4.");
    setProblem("");
    onCheck();
  };

  return (
    <section className="mx-auto w-full max-w-2xl space-y-3" aria-label="Question">
      <p className="text-sm text-muted-foreground">
        Question {index + 1} of {queue.length} · {TOPIC_INFO[question.topic].title} · level {question.level}
        {queue[index].repeat ? " · a similar one" : ""}
      </p>
      <ol className="flex gap-1" aria-hidden="true">
        {queue.map((_, i) => (
          <li
            key={i}
            className={`h-2 flex-1 rounded-full ${i < round.marks.length ? (round.marks[i] ? "bg-primary" : "bg-destructive") : i === index ? "bg-foreground/50" : "bg-muted"}`}
          />
        ))}
      </ol>

      <div key={index} className="space-y-4 rounded-2xl border bg-card p-4 sm:p-6">
        <h2 id="maths-prompt" className="text-lg leading-snug font-semibold sm:text-xl">
          {question.prompt}
        </h2>
        {question.data && <DataChart lines={question.data} />}
        <form onSubmit={submit} className="flex flex-col gap-2 sm:flex-row" autoComplete="off" noValidate>
          <Input
            ref={focusOnMount}
            aria-label={`Your answer ${question.unit}`}
            aria-describedby="maths-prompt"
            aria-invalid={problem ? true : undefined}
            placeholder={question.unit ? `Answer (${question.unit})` : "Your answer"}
            // Fractions need "/", which number pads do not have.
            inputMode={fraction ? "text" : "decimal"}
            enterKeyHint="done"
            value={round.typed}
            readOnly={checked !== null}
            maxLength={20}
            onChange={(e) => onType(e.target.value)}
            className="h-12 text-lg md:text-lg"
          />
          {checked === null && (
            <Button type="submit" className="h-12 px-8 sm:h-12">
              Check
            </Button>
          )}
        </form>
        {problem && checked === null && (
          <p role="alert" className="text-sm text-destructive">
            {problem}
          </p>
        )}

        {checked === null &&
          round.mode !== "placement" &&
          (round.hinted ? (
            <p role="status" className="rounded-lg bg-muted p-3 text-sm">
              <span className="font-semibold">First step:</span> {question.steps[0]}
              <span className="mt-1 block text-muted-foreground">With a hint, a right answer is practice and does not move your level.</span>
            </p>
          ) : (
            <Button variant="ghost" className="h-11 px-2 sm:h-11" onClick={onHint}>
              <Lightbulb aria-hidden="true" /> Show me the first step
            </Button>
          ))}

        <div role="status">
          {checked !== null && (
            <div className={`space-y-2 rounded-xl border p-4 ${checked ? "border-primary/40 bg-primary/10" : "border-destructive/40 bg-destructive/5"}`}>
              <p className="flex items-center gap-2 text-base font-semibold">
                {checked ? <Check className="size-5 shrink-0" aria-hidden="true" /> : <X className="size-5 shrink-0" aria-hidden="true" />}
                {checked ? "Right." : `Not quite. The answer is ${formatAnswer(question)}.`}
              </p>
              <ol className="list-inside list-decimal space-y-1 text-sm">
                {question.steps.map((step) => (
                  <li key={step}>{step}</li>
                ))}
              </ol>
            </div>
          )}
        </div>
        {checked !== null && (
          <Button ref={focusOnMount} className="h-12 w-full sm:h-11 sm:w-auto sm:px-8" onClick={onNext}>
            {index + 1 < queue.length ? "Next question" : "Finish"}
          </Button>
        )}
      </div>

      <div className="flex flex-wrap justify-between gap-2">
        <Button variant="ghost" className="h-11 sm:h-11" onClick={onPause}>
          Pause, finish later
        </Button>
        <Button variant="ghost" className="h-11 text-muted-foreground sm:h-11" onClick={onDiscard}>
          Stop without saving
        </Button>
      </div>
    </section>
  );
}
