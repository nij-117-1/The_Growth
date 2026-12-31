"use client";
/** End of a round: the score, level changes, every question with its concept name, and the working for misses. */
import { Button } from "@/components/ui/button";
import type { Concept } from "../lib/concept";
import type { CoachProgress } from "../lib/progress";
import { missedQuestions, score, type Round } from "../lib/round";
import { Rungs } from "./LibraryPanel";

export type SaveState = "saving" | "saved" | "failed";

export function SummaryPanel({
  round,
  concept,
  before,
  after,
  library,
  save,
  onRetry,
  onAgain,
  onLibrary,
}: {
  round: Round;
  concept: Concept | null;
  before: CoachProgress;
  after: CoachProgress;
  library: Concept[];
  save: SaveState;
  onRetry: () => void;
  onAgain: () => void;
  onLibrary: () => void;
}) {
  const { right, total } = score(round);
  const titleOf = (id: string) => library.find((c) => c.id === id)?.title ?? "Lesson";
  const ids = [...new Set(round.questions.map((q) => q.conceptId))];
  const missed = missedQuestions(round);
  const hinted = round.answers.some((a) => !a.counted);
  const testing = round.mode !== "train";

  return (
    <section aria-labelledby="summary-title" className="space-y-5 rounded-lg border border-border bg-card p-6">
      <header className="space-y-1">
        <h2 id="summary-title" className="text-xl font-semibold">
          {concept ? concept.title : "Smart test"}
        </h2>
        <p className="text-2xl font-bold" role="status">
          You got {right} of {total} right.
        </p>
        {testing && <p className="text-sm text-muted-foreground">{round.mode === "smart" ? "Concept names are shown now." : "No hints were used."}</p>}
      </header>

      <section aria-labelledby="summary-levels" className="space-y-2">
        <h3 id="summary-levels" className="font-medium">
          Levels
        </h3>
        <ul className="space-y-2 text-sm">
          {ids.map((id) => {
            const was = before[id]?.level ?? 1;
            const now = after[id]?.level ?? 1;
            const change = now > was ? "Level up" : now < was ? "Level down" : "Same level";
            return (
              <li key={id} className="flex flex-wrap items-center gap-3">
                <span className="font-medium">{titleOf(id)}</span>
                <Rungs level={now} />
                <span className="text-muted-foreground">
                  {change}
                  {now !== was ? `: ${was} → ${now}` : ` (${now} of 3)`}
                </span>
              </li>
            );
          })}
        </ul>
        {hinted && <p className="text-xs text-muted-foreground">Answers after a hint were practice and did not change a level.</p>}
        <p role={save === "failed" ? "alert" : "status"} className="text-xs text-muted-foreground">
          {save === "saving" && "Saving this round…"}
          {save === "saved" && "Saved. Your levels are up to date."}
          {save === "failed" && "This round could not be saved. Your answers are still here."}
        </p>
        {save === "failed" && (
          <Button variant="outline" className="min-h-11" onClick={onRetry}>
            Try saving again
          </Button>
        )}
      </section>

      <section aria-labelledby="summary-questions" className="space-y-2">
        <h3 id="summary-questions" className="font-medium">
          Every question
        </h3>
        <ol className="space-y-1 text-sm">
          {round.answers.map((a) => (
            <li key={a.index} className="flex flex-wrap gap-2">
              <span aria-hidden="true">{a.correct ? "✓" : "✗"}</span>
              <span className="sr-only">{a.correct ? "Right:" : "Wrong:"}</span>
              <span>{round.questions[a.index].prompt}</span>
              <span className="text-muted-foreground">{titleOf(a.conceptId)}</span>
              {!a.correct && <span className="text-muted-foreground">you typed {a.typed || "nothing"}</span>}
            </li>
          ))}
        </ol>
      </section>

      {missed.length > 0 && (
        <section aria-labelledby="summary-working" className="space-y-3">
          <h3 id="summary-working" className="font-medium">
            The method for each miss
          </h3>
          {missed.map(({ question, typed }, i) => (
            <details key={i} className="rounded-md border border-border p-3" open>
              <summary className="cursor-pointer text-sm font-medium">
                {question.prompt} <span className="font-normal text-muted-foreground">answer {question.answerText}</span>
              </summary>
              <p className="mt-2 text-xs text-muted-foreground">You typed {typed || "nothing"}.</p>
              <ol className="mt-2 list-decimal space-y-1 pl-5 text-sm">
                {question.steps.map((step, i) => (
                  <li key={i}>{step}</li>
                ))}
              </ol>
            </details>
          ))}
        </section>
      )}

      <div className="flex flex-wrap gap-2 border-t border-border pt-4">
        <Button className="min-h-11" onClick={onAgain}>
          {round.mode === "smart" ? "Another smart test" : round.mode === "test" ? "Test again" : "Train again"}
        </Button>
        <Button variant="outline" className="min-h-11" onClick={onLibrary}>
          Back to the library
        </Button>
      </div>
    </section>
  );
}
